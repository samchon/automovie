import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { AutoMovieGeometryMatrix4 } from "../../math/algebra/AutoMovieGeometryMatrix4";

/** Compose each requested attachment's rest chain once, ignoring bone scales as defined by the rig. */
export function modelPartMatrices(
  model: IAutoMovieModel,
): Map<IAutoMovieModelPart, number[] | null> {
  const result: Map<IAutoMovieModelPart, number[] | null> = new Map();
  const world: Map<AutoMovieHumanoidBone, number[]> = new Map();
  const visiting: Set<AutoMovieHumanoidBone> = new Set();
  let bones: Map<AutoMovieHumanoidBone, IAutoMovieBone> | undefined;
  for (const part of model.parts) {
    const local = part.transform;
    const frame: number[] | null = local === null
      ? null
      : AutoMovieGeometryMatrix4.compose(
          local.translation,
          local.rotation,
          local.scale,
        );
    const carrier: number[] | null = part.attachedBone === null || model.skeleton === null
      ? null
      : rest(part.attachedBone);
    result.set(
      part,
      !carrier
        ? frame
        : frame
          ? AutoMovieGeometryMatrix4.multiply(carrier, frame)
          : carrier.slice(),
    );
  }
  return result;

  function rest(name: AutoMovieHumanoidBone): number[] | null {
    const known: number[] | undefined = world.get(name);
    if (known) return known;
    bones ??= new Map(model.skeleton!.bones.map((bone) => [bone.bone, bone]));
    const bone: IAutoMovieBone | undefined = bones.get(name);
    if (!bone) return null;
    if (visiting.has(name))
      throw new RangeError(`Cyclic attachment at ${name}`);
    visiting.add(name);
    const parent: number[] | null = bone.parent === null
      ? null
      : rest(bone.parent);
    if (bone.parent !== null && !parent)
      throw new RangeError(`Missing parent of ${name}`);
    const local: number[] = AutoMovieGeometryMatrix4.compose(
      bone.rest.translation,
      bone.rest.rotation,
      { x: 1, y: 1, z: 1 },
    );
    const value: number[] = parent
      ? AutoMovieGeometryMatrix4.multiply(parent, local)
      : local;
    visiting.delete(name);
    world.set(name, value);
    return value;
  }
}
