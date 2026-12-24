import type {
  IAutoMovieBone,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { AutoMovieGeometryMatrix4 } from "../../math/algebra/AutoMovieGeometryMatrix4";
import { linkPlace } from "../rig-pose/linkPlace";
import { linkTurn } from "../rig-pose/linkTurn";
import { prepareRigPoser } from "../rig-pose/prepareRigPoser";

/** The place of each part at rest: its own transform, carried by the link that it hangs on. */
export function modelPartMatrices(
  model: IAutoMovieModel,
): Map<IAutoMovieModelPart, number[] | null> {
  const result: Map<IAutoMovieModelPart, number[] | null> = new Map();
  const world: Map<string, number[]> = new Map();
  const visiting: Set<string> = new Set();
  let links: Map<string, number[]> | undefined;
  let bones: Map<string, IAutoMovieBone> | undefined;
  for (const part of model.parts) {
    const local = part.transform;
    const frame: number[] | null = local === null
      ? null
      : AutoMovieGeometryMatrix4.compose(
          local.translation,
          local.rotation,
          local.scale,
        );
    const carrier: number[] | null = part.attachedBone === null
      ? null
      : model.rig
        ? link(part.attachedBone)
        : model.skeleton && rest(part.attachedBone);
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

  function link(name: string): number[] | null {
    if (!links) {
      const { rig, rest: { frames } } = prepareRigPoser(model.rig!);
      links = new Map(rig.links.map(({ id }, index) => [
        id,
        AutoMovieGeometryMatrix4.compose(
          linkPlace(frames, index),
          linkTurn(frames, index),
          { x: 1, y: 1, z: 1 },
        ),
      ]));
    }
    return links.get(name) ?? null;
  }

  function rest(name: string): number[] | null {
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
