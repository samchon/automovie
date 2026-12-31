import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieErrorBase,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartModel,
  IAutoMoviePartUse,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { IPartProducts } from "./IPartProducts";
import { listPublicNames } from "./listPublicNames";
import { listStatedLimits } from "./listStatedLimits";
import { standSolid } from "./standSolid";

/** One name for every thing, so that no id tells two of them apart. */
const ID: string = "thing";

/**
 * Read all that a production sees of one thing, with its findings instead of an exception.
 *
 * A part takes the place of the one that the session held, so each reading costs one
 * compilation. A finding that several products tell counts once, as often as one of them tells it.
 *
 * @param state Values of the public controls at which its ports are read; at rest when absent.
 * @param dependencies Registered part-models installed beside the root, in the same forest.
 */
export function readPartProducts(
  compiler: AutoMovieCompiler,
  thing: IAutoMoviePart | IAutoMoviePartUse | IAutoMovieModelDeclaration,
  state: Readonly<Record<string, number>> = {},
  dependencies: readonly IAutoMoviePartModel[] = [],
): IPartProducts {
  const errors: IPartProducts.IFinding[] = [];
  const warnings: IPartProducts.IFinding[] = [];
  const told: Set<string> = new Set();
  const tell = (found: readonly IAutoMovieErrorBase[], list: IPartProducts.IFinding[]): void => {
    const fresh = found
      .map(({ kind, path, value, reason, severity }) => ({
        finding: { kind, path, value, reason },
        key: JSON.stringify([severity, kind, path, value, reason]),
      }))
      .filter(({ key }) => !told.has(key));
    for (const { finding, key } of fresh) {
      told.add(key);
      list.push(finding);
    }
  };
  const take = <Value, Fallback>(
    result: IAutoMovieResult<Value, IAutoMovieErrorBase, Fallback>,
  ): Value | Fallback => {
    if (!result.success) tell(result.errors, errors);
    tell(result.warnings ?? [], warnings);
    return result.value;
  };

  const model: IAutoMovieModelDeclaration | null =
    "part" in thing || thing.type !== "model" ? null : thing;
  const use: IAutoMoviePartUse | null = "part" in thing
    ? thing
    : thing.type === "model" ? null : AutoMovieArchetypePart.use(thing);
  if (use !== null) {
    const root: IAutoMoviePartModel = AutoMovieArchetypePart.model(ID, use);
    take(compiler.parts.replace([...dependencies, root]));
  }
  const source = model ?? ({ type: "reference", target: "part-model", id: ID } as const);
  const partSource = { target: "part-model", id: ID } as const;

  const solids = take(compiler.model.product(source, { type: "solids" }));
  const joints = take(compiler.model.product(source, { type: "joints" }));
  const places = take(compiler.model.product(source, { type: "affordances" }));
  const extent = take(compiler.model.product(source, { type: "restExtent" }));
  const statedRig = take(compiler.model.product(source, { type: "statedRig" }));
  const { couplings, symmetries, relations, ...rig } = statedRig ?? {};
  const fits = model === null ? take(compiler.model.product(partSource, { type: "fits" })) : null;
  const boundRelations = model === null
    ? take(compiler.model.product(partSource, { type: "relations" }))
    : null;
  const contacts = take(compiler.model.product(source, { type: "contacts" }));
  const scene = take(compiler.model.product(source, { type: "scene" }));
  const materials = new Map(scene?.materials.map((material) => [material.id, material]));

  /** The public frames and values, without the names that the part does not have as it stands. */
  const pose = (): Pick<IPartProducts, "ports" | "controls"> => {
    if (use === null || use.part.type === "reference")
      return {
        ports: {},
        controls: Object.fromEntries(
          (joints ?? []).map(({ id, axes }) => [id, axes[0]?.home ?? 0]),
        ),
      };
    let ports = [...new Set([
      ...listPublicNames(use.part, "ports"),
      ...(places ?? []).map(({ id }) => id),
    ])];
    let controls = [...listPublicNames(use.part, "controls")];
    for (let pass = 0; pass < 2; ++pass) {
      const prepared = compiler.parts.prepare(ID, { ports, controls });
      const missing = { ports: new Set<unknown>(), controls: new Set<unknown>() };
      if (!prepared.success)
        for (const error of prepared.errors)
          if (error.domain === "compiler" && error.kind === "reference") {
            const [list, index] = error.segments.slice(-2);
            if ((list === "ports" || list === "controls") && typeof index === "number")
              missing[list].add((list === "ports" ? ports : controls)[index]);
          }
      if (missing.ports.size + missing.controls.size > 0) {
        prepared.value?.close();
        ports = ports.filter((name) => !missing.ports.has(name));
        controls = controls.filter((name) => !missing.controls.has(name));
        continue;
      }
      const reader = take(prepared);
      if (reader === null) break;
      try {
        const posed = take(reader.pose(state));
        return { ports: posed?.ports ?? null, controls: posed?.values ?? null };
      } finally {
        reader.close();
      }
    }
    return { ports: null, controls: null };
  };

  return {
    bounds: extent && {
      ...extent,
      size: {
        x: extent.max.x - extent.min.x,
        y: extent.max.y - extent.min.y,
        z: extent.max.z - extent.min.z,
      },
    },
    solids: solids && Object.fromEntries(
      Object.entries(solids).map(([id, shapes]) => [id, shapes.map(standSolid)]),
    ),
    ...pose(),
    sites: places && places.filter((place) => place.kind === undefined),
    joints,
    couplings: couplings ?? null,
    symmetries: symmetries ?? null,
    relations: relations ?? model?.relations ?? null,
    fits,
    boundRelations,
    contacts,
    rig: Object.keys(rig).length ? rig : null,
    weight: take(compiler.model.product(source, { type: "properties" })),
    masses: take(compiler.model.product(source, { type: "masses" })),
    looks: scene && Object.fromEntries(
      scene.parts.map(({ id, material }) => {
        const look = material === null ? undefined : materials.get(material);
        return [id, {
          color: look?.baseColor.hex ?? null,
          roughness: look?.roughness ?? null,
          opacity: look?.opacity ?? null,
        }];
      }),
    ),
    yields: take(compiler.model.product(source, { type: "yields" })),
    lines: take(compiler.model.product(source, { type: "lines" })),
    drag: take(compiler.model.product(source, { type: "drag" })),
    restitution: take(compiler.model.product(source, { type: "restitution" })),
    outcome: take(compiler.model.product(source, { type: "outcome" })),
    fractures: take(compiler.model.product(source, { type: "fractures" })),
    limits: use !== null
      ? listStatedLimits(use)
      : listStatedLimits({ part: AutoMovieArchetypePart.frame({}), draw: model!.draw }),
    dimensions: take(compiler.model.product(source, { type: "dimensions" })),
    errors,
    warnings,
  };
}
