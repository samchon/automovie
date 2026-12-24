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
 *
 * @returns The model, or the best of it that the compiler could make beside what is wrong
 *   with it. The value is null when nothing of it can be drawn.
 */
export function prepareGalleryModel(
  declaration: IAutoMovieModelDeclaration,
  compiler?: AutoMovieCompiler,
): IAutoMovieResult<prepareGalleryModel.IModel, IAutoMovieError, prepareGalleryModel.IModel | null> {
  const owned = compiler === undefined;
  const session = compiler ?? new AutoMovieCompiler();
  const errors: IAutoMovieError[] = [];
  const warnings: IAutoMovieError[] = [];
  function read<Value, Fallback>(result: IAutoMovieResult<Value, IAutoMovieError, Fallback>): Value | Fallback {
    warnings.push(...(result.warnings ?? []));
    if (!result.success) errors.push(...result.errors);
    return result.value;
  }
  try {
    const publication = read(session.model.compile(declaration));
    if (publication === null) return { success: false, value: null, errors, warnings };
    const { model } = publication;
    const scene = read(session.model.product(publication, { type: "scene" }));
    if (scene === null) return { success: false, value: null, errors, warnings };
    const reader = read(session.model.prepare(publication, { tables: ["pose"], sites: [] }));
    if (reader === null) return { success: false, value: null, errors, warnings };
    const gear = declaration.runningGear === undefined
      ? null
      : read(session.model.product(publication, { type: "runningGear" }));
    const value: prepareGalleryModel.IModel = {
      ...scene,
      declaration,
      reader,
      archetype: model.archetype,
      dimensions: model.dimensions,
      properties: model.properties,
      provenance: model.provenance,
      affordances: model.affordances,
      affordance: lookup(model.affordances, model.archetype),
      ...(gear === null ? {} : { runningGear: gear }),
    };
    return errors.length === 0 ? { success: true, value, warnings } : { success: false, value, errors, warnings };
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
    readonly runningGear?: NonNullable<IAutoMovieModelProducts["runningGear"]>;
    affordances: IAutoMovieAffordance[];
    affordance(id: string): IAutoMovieAffordance;
  }

  /**
   * Read the physical projection only for a scene check that uses colliders. What is wrong
   * with the model is told by the take that places it.
   */
  export function solids(model: IModel, compiler?: AutoMovieCompiler): IAutoMoviePhysicalShape[] {
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      const result = session.model.product(model.declaration, { type: "solids" });
      if (!result.success && result.value === null)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return Object.values(result.value ?? {}).flat();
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
        Pick<IAutoMovieModelPoseSample, "parts" | "affordances"> | null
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
