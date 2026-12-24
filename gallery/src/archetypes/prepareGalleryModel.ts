import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieCompiledModel,
  IAutoMovieCompilerFinding,
  IAutoMovieError,
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoseRequest,
  IAutoMovieModelPoseSample,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
} from "@automovie/interface";

/**
 * Keep the authored model for staging and the compiler's detached scene for
 * display. Motion must receive the declaration, including its dimensions and
 * running gear, even when a posed frame is already available for display.
 */
export function prepareGalleryModel(
  declaration: IAutoMovieModelDeclaration,
  compiler?: AutoMovieCompiler,
): IAutoMovieResult<prepareGalleryModel.IModel, IAutoMovieError, null> {
  const owned = compiler === undefined;
  const session = compiler ?? new AutoMovieCompiler();
  try {
    const publication = session.model.compile(declaration);
    if (!publication.success) return publication;
    const warnings: IAutoMovieError[] = [...(publication.warnings ?? [])];
    const scene = session.model.product(publication.value, { type: "scene" });
    warnings.push(...(scene.warnings ?? []));
    if (!scene.success) return { ...scene, warnings };
    const model = publication.value.model;
    const pose = session.model.prepare(publication.value, { tables: ["pose"], sites: [] });
    warnings.push(...(pose.warnings ?? []));
    if (!pose.success) return { ...pose, warnings };
    const gear = declaration.runningGear === undefined
      ? undefined
      : session.model.product(publication.value, { type: "runningGear" });
    if (gear !== undefined) {
      warnings.push(...(gear.warnings ?? []));
      if (!gear.success) return { ...gear, warnings };
    }
    const value: prepareGalleryModel.IModel = {
      ...scene.value,
      declaration,
      reader: pose.value,
      archetype: model.archetype,
      dimensions: model.dimensions,
      properties: model.properties,
      provenance: model.provenance,
      affordances: model.affordances,
      affordance: lookup(model.affordances, model.archetype),
      ...(gear === undefined ? {} : { runningGear: gear.value }),
    };
    return { success: true, value, warnings };
  } finally {
    if (owned) session.close();
  }
}

export namespace prepareGalleryModel {
  export interface IModel extends IAutoMovieModel {
    readonly declaration: IAutoMovieModelDeclaration;
    readonly reader: IAutoMovieModelReader;
    readonly archetype: string;
    readonly dimensions: IAutoMovieCompiledModel["dimensions"];
    readonly properties: IAutoMovieCompiledModel["properties"];
    readonly provenance: IAutoMovieCompiledModel["provenance"];
    readonly runningGear?: IAutoMovieModelProducts["runningGear"];
    affordances: IAutoMovieAffordance[];
    affordance(id: string): IAutoMovieAffordance;
  }

  /** Read the physical projection only for a scene check that uses colliders. */
  export function solids(model: IModel, compiler?: AutoMovieCompiler): IAutoMoviePhysicalShape[] {
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      const result = session.model.product(model.declaration, { type: "solids" });
      if (!result.success) throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return Object.values(result.value).flat();
    } finally {
      if (owned) session.close();
    }
  }

  /** Narrow poseable model contract sufficient for `prepareGalleryModel.pose`. */
  export interface IPoseable {
    readonly archetype: string;
    readonly parts: IAutoMovieModel["parts"];
    readonly affordances: IAutoMovieAffordance[];
    readonly reader: {
      read(
        request: IAutoMovieModelPoseRequest,
      ): IAutoMovieResult<
        Pick<IAutoMovieModelPoseSample, "parts" | "affordances">,
        IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
        null
      >;
      readonly joints?: readonly Pick<IAutoMovieModelProducts.IJoint, "id" | "axes">[];
    };
    affordance(id: string): IAutoMovieAffordance;
  }

  /**
   * Pose named joints in their authored units: one number for a joint with one
   * axis, or every coordinate in the order of the joint's axes.
   *
   * @returns The posed model. A failure still shows it: a coordinate past the
   *   range of its joint stands at the nearest end of it, and a joint that the
   *   reader does not accept beside the ones before it rests.
   */
  export function pose<Model extends IPoseable>(
    model: Model,
    state: Readonly<Partial<Record<string, number | readonly number[]>>>,
  ): IAutoMovieResult<Model, IAutoMovieError> {
    const coordinates: Record<string, readonly number[]> = Object.create(null);
    for (const [name, value] of Object.entries(state))
      if (value !== undefined) coordinates[name] = typeof value === "number" ? [value] : value;
    type Pose = Record<string, readonly number[]>;
    const read = (joints: Pose): ReturnType<IPoseable["reader"]["read"]> =>
      model.reader.read({ type: "pose", state: joints });
    const framed = ({ parts, affordances }: Pick<IAutoMovieModelPoseSample, "parts" | "affordances">): Model =>
      frame(model, [...parts], [...affordances]);
    const result = read(coordinates);
    if (result.success) return { ...result, value: framed(result.value) };
    const accepted: Pose = Object.create(null);
    for (const [name, value] of Object.entries(coordinates)) {
      const axes = model.reader.joints?.find(({ id }) => id === name)?.axes;
      const nearest: readonly number[] = value.map((coordinate, index) => {
        const range = axes?.[index]?.range;
        return range ? Math.min(range[1], Math.max(range[0], coordinate)) : coordinate;
      });
      if (read({ ...accepted, [name]: nearest }).success) accepted[name] = nearest;
    }
    const shown = read(accepted);
    return { ...result, value: shown.success ? framed(shown.value) : model };
  }

  /** Keep the parts and contacts of an articulated frame together. */
  export function frame<Model extends Pick<IPoseable, "archetype" | "parts" | "affordances" | "affordance">>(
    model: Model,
    parts: IAutoMovieModel["parts"],
    affordances: IAutoMovieAffordance[],
  ): Model {
    return { ...model, parts, affordances, affordance: lookup(affordances, model.archetype) };
  }
}

function lookup(
  affordances: readonly IAutoMovieAffordance[],
  archetype: string,
): (id: string) => IAutoMovieAffordance {
  const sites: Map<string, IAutoMovieAffordance> = new Map(affordances.map((site) => [site.id, site]));
  return (id: string): IAutoMovieAffordance => {
    const found = sites.get(id);
    if (found) return found;
    throw {
      domain: "archetype", kind: "affordance", severity: "error", archetype,
      path: "affordances", axis: "affordances", value: id,
      expected: "a named model affordance", feasible: { kind: "alternatives", values: [...sites.keys()] },
      reason: `Unknown ${archetype} affordance ${id}.`, fix: "Select a published affordance.",
    } satisfies IAutoMovieArchetypeError;
  };
}
