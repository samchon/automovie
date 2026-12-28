import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieGeometry,
  IAutoMovieModelElement,
  IAutoMovieModelShape,
} from "@automovie/interface";

import type { IModelInput } from "./IModelInput";
import type { IModelPartBinding } from "./IModelPartBinding";

/** Placeholder shape used only when a part supplies non-shape geometry via `partBindings`. */
const DIRECT_GEOMETRY_PLACEHOLDER: IAutoMovieModelShape = {
  type: "sphere",
  radius: 1,
};

/**
 * Lower a generic generated-model assembly payload into the shared `IModelInput`
 * representation consumed by `assembleModel` and the session's `model.assembly` query.
 */
export function assembledModelInput(
  input: IAutoMovieCompilerModelProvider.IAssembly,
): IModelInput {
  const parts: IAutoMovieModelElement[] = [];
  const partBindings: Record<number, IModelPartBinding> = {};

  for (let index: number = 0; index < input.parts.length; ++index) {
    const part = input.parts[index]!;
    let shape: IAutoMovieModelShape;
    let directGeometry: IAutoMovieGeometry | undefined;
    if (part.geometry.type === "mesh") {
      shape = { type: "mesh", mesh: part.geometry.mesh };
    } else if (
      part.geometry.type === "primitive" &&
      part.geometry.shape.type !== "plane"
    ) {
      shape = part.geometry.shape;
    } else {
      shape = DIRECT_GEOMETRY_PLACEHOLDER;
      directGeometry = part.geometry;
    }
    parts.push({
      id: part.id,
      shape,
      drawn: true,
      ...(part.material !== null && { material: part.material }),
    });
    partBindings[index] = {
      name: part.name,
      attachedBone: part.attachedBone,
      transform: part.transform,
      ...(part.material === null && { unmaterialized: true as const }),
      ...(directGeometry !== undefined && { geometry: directGeometry }),
    };
  }

  return {
    id: input.id,
    name: input.name ?? input.id,
    sceneName: input.name === undefined ? input.id : input.name,
    family: "model",
    dimensions: {},
    provenance: { bands: {}, models: {}, figures: {}, units: {} },
    parts,
    partBindings,
    connections: [],
    joints: [],
    sites: [],
    lines: [],
    fragments: [],
    materials: [...input.materials],
    images: [...(input.images ?? [])],
    physics: null,
    stands: false,
    ...(input.rig && { skinRig: input.rig }),
    ...(input.outputs?.length ? { outputs: input.outputs } : {}),
    ...(input.fits?.length ? { fits: input.fits } : {}),
    ...(input.body ? { suppliedBody: input.body } : {}),
    ...(input.affordances !== undefined && {
      suppliedAffordances: input.affordances,
    }),
    ...(input.lights?.length ? { suppliedLights: input.lights } : {}),
    ...(input.stems && Object.keys(input.stems).length > 0
      ? { suppliedStems: input.stems }
      : {}),
    ...(input.acoustic !== undefined && { acoustic: input.acoustic }),
  };
}
