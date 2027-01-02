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
import { portSites } from "../parts/portSites";
import { showExact } from "./exactValue";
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
  const unavailable: IPartProducts.Unavailable[] = [];
  const told: Set<string> = new Set();
  const tell = (found: readonly IAutoMovieErrorBase[], list: IPartProducts.IFinding[]): void => {
    const fresh = found
      .map(({ kind, path, value, reason, severity }) => ({
        finding: { kind, path, value, reason },
        key: showExact([severity, kind, path, value, reason]),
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
  const fits = model === null
    ? take(compiler.model.product(partSource, { type: "fits" }))
    : (unavailable.push("fits"), null);
  const boundRelations = model === null
    ? take(compiler.model.product(partSource, { type: "relations" }))
    : (unavailable.push("boundRelations"), null);
  const contacts = take(compiler.model.product(source, { type: "contacts" }));
  const scene = take(compiler.model.product(source, { type: "scene" }));
  const materials = new Map(scene?.materials.map((material) => [material.id, material]));

  /**
   * Read the published frames and control values once, with every name the declaration
   * publishes. A declaration kind without public ports/controls leaves them unavailable;
   * a failed preparation is reported as such and never retried with names removed.
   */
  const pose = (): Pick<IPartProducts, "ports" | "controls"> => {
    if (use === null || use.part.type === "reference") {
      unavailable.push("ports", "controls");
      return { ports: null, controls: null };
    }
    const sites = places?.filter((place) => place.kind === undefined).map(({ id }) => id);
    let ports = [...new Set(listPublicNames(use.part, "ports", sites))];
    let controls = [...listPublicNames(use.part, "controls")];
    let prepared = compiler.parts.prepare(ID, { ports, controls });
    if (!prepared.success && prepared.errors.length > 0 && prepared.errors.every(
      (error) => error.kind === "reference" && /^Unknown public (?:port|control) "[^"]+" on model "thing"\.$/.test(error.reason),
    )) {
      const missingPorts = new Set(
        prepared.errors
          .filter((error) => error.reason.startsWith("Unknown public port "))
          .map((error) => String(error.value)),
      );
      const missingControls = new Set(
        prepared.errors
          .filter((error) => error.reason.startsWith("Unknown public control "))
          .map((error) => String(error.value)),
      );
      ports = ports.filter((name) => !missingPorts.has(name));
      controls = controls.filter((name) => !missingControls.has(name));
      prepared = compiler.parts.prepare(ID, { ports, controls });
    }
    const reader = take(prepared);
    if (reader === null) {
      unavailable.push("ports", "controls");
      return { ports: null, controls: null };
    }
    try {
      const posed = take(reader.pose(state));
      if (posed === null) {
        unavailable.push("ports", "controls");
        return { ports: null, controls: null };
      }
      return { ports: posed.ports ?? null, controls: posed.values ?? null };
    } finally {
      reader.close();
    }
  };

  const posed = pose();
  const posedSites = (): IPartProducts["sites"] => {
    const restSites = places && places.filter((place) => place.kind === undefined);
    if (
      restSites === null ||
      Object.keys(state).length === 0 ||
      errors.length > 0 ||
      use === null ||
      use.part.type !== "assembly"
    ) {
      return restSites;
    }
    const probed = portSites(use.part);
    const sitePortNames = restSites
      .map(({ id }) => `site:${id}`)
      .filter((name) => name in (probed.ports ?? {}));
    if (sitePortNames.length === 0) return restSites;
    const probeId = `${ID}:sites`;
    const probeRoot: IAutoMoviePartModel = AutoMovieArchetypePart.model(
      probeId,
      { ...use, part: probed },
    );
    const replaced = compiler.parts.replace([
      ...dependencies,
      AutoMovieArchetypePart.model(ID, use),
      probeRoot,
    ]);
    if (!replaced.success) return restSites;
    const controls = [...listPublicNames(use.part, "controls")];
    const reader = compiler.parts.prepare(probeId, { ports: sitePortNames, controls });
    if (!reader.success || reader.value === null) return restSites;
    try {
      const read = reader.value.pose(state);
      if (!read.success || read.value === null || read.value.ports === undefined) return restSites;
      const frames = read.value.ports;
      return restSites.map((place) => {
        const frame = frames[`site:${place.id}`];
        if (frame === undefined) return place;
        const [x, y, z] = frame.xyz;
        const [rx, ry, rz, rw] = frame.xyzw;
        return {
          ...place,
          frame: {
            translation: { x, y, z },
            rotation: { x: rx, y: ry, z: rz, w: rw },
            scale: place.frame.scale,
          },
        };
      });
    } finally {
      reader.value.close();
    }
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
    ...posed,
    sites: posedSites(),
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
    unavailable: [...new Set(unavailable)],
  };
}
