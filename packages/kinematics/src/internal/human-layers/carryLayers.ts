import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IHumanLayer } from "./IHumanLayer";

/**
 * The joint that bends for one a skeleton may leave out. The ribcage of such a
 * skeleton is one piece, and its whole bend lies in the joints that are left.
 */
const CARRIERS: Partial<Readonly<Record<Bone, Bone>>> = {
  upperChest: "chest",
  chest: "spine",
};

/**
 * Move the angles of layers onto the bones a performer has.
 *
 * @param performer The performer.
 * @param layers Their layers.
 * @param bones The bones of their skeleton.
 */
export function carryLayers(
  performer: string,
  layers: readonly IHumanLayer[],
  bones: ReadonlySet<Bone>,
): IAutoMovieResult<readonly IHumanLayer[], Registry.IRelative<string>, null> {
  const carried: Map<Bone, Bone> = new Map();
  for (
    const { bone } of
    layers.flatMap((layer) => layer.at(layer.start).joints)
  ) {
    let carrier: Bone | undefined = bone;
    while (carrier !== undefined && !bones.has(carrier))
      carrier = CARRIERS[carrier];
    if (carrier === undefined)
      return motionFailure("motion.layer", "reference", bone, "a bone the performer has",
        `A layer of ${performer} moves "${bone}", which their skeleton does not have.`, ["performers", performer, "layers"]);
    if (carrier !== bone) carried.set(bone, carrier);
  }
  if (!carried.size) return { success: true, value: layers };
  return {
    success: true,
    value: layers.map((layer) => ({
      ...layer,
      at: (second) => {
        const { joints, ...rest }: IHumanLayer.IAddition = layer.at(second);
        return {
          ...rest,
          joints: joints.map((joint) => ({
            ...joint,
            bone: carried.get(joint.bone) ?? joint.bone,
          })),
        };
      },
    })),
  };
}
