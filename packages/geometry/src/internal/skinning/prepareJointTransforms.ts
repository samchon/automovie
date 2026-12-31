import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import type { IJointTransform } from "./IJointTransform";
import { takeSkinSide } from "./takeSkinSide";

/**
 * Prepare a skin joint-transform evaluator over links of any names, writing into
 * a reused scratch array so warm pose updates allocate nothing per joint.
 *
 * A joint names a link of `rest`, whose place there is its number here.
 *
 * A quaternion and its negative are the same rotation, but a blend goes the
 * short or the long way round by their signs. Algorithm 1 of Kavan et al. 2008
 * ("Geometric skinning with approximate dual quaternion blending") picks
 * the sign at each vertex by one of its influences, so a joint past a half turn
 * changes side between two vertices and tears the skin. Here each joint takes
 * the side of the one it hangs on, once for the pose.
 */
export function prepareJointTransforms(
  joints: readonly string[],
  rest: readonly IAutoMovieResolvedBone[],
  rotationsOnly: boolean = false,
): (posed: readonly IAutoMovieResolvedBone[]) => readonly IJointTransform[] {
  const numbers: Map<string, number> = new Map(
    rest.map(({ bone }, index): [string, number] => [bone, index]),
  );
  const numberOf = (name: string): number => numbers.get(name) ?? -1;
  const above: readonly number[] = rest.map(({ parent }): number =>
    typeof parent === "string" ? numberOf(parent) : -1,
  );
  const bound: readonly number[] = joints.map(numberOf);
  // The links the joints hang on, parents first, as they are resolved.
  const carrying: Set<number> = new Set();
  for (const joint of bound)
    for (let link: number = joint; link >= 0 && !carrying.has(link); link = above[link]!)
      carrying.add(link);
  const carriers: ICarrier[] = [...carrying]
    .sort((a: number, b: number): number => a - b)
    .map((link: number): ICarrier => ({
      link,
      inverse: inverse(rest[link]!.worldRotation),
    }));
  const turns: (IAutoMovieQuaternion | undefined)[] = [];
  // A prepared rest order is parent first. Only referenced links and
  // their ancestors need a lookup for an ordinary aligned pose.
  const placed: (IAutoMovieResolvedBone | undefined)[] = [];
  const output: IJointTransform[] = bound.map(
    (): IJointTransform => ({
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      translation: { x: 0, y: 0, z: 0 },
      dual: { x: 0, y: 0, z: 0, w: 0 },
    }),
  );
  return (
    posed: readonly IAutoMovieResolvedBone[],
  ): readonly IJointTransform[] => {
    let aligned = true;
    for (const { link } of carriers) {
      const at = posed[link];
      if (at?.bone !== rest[link]!.bone) {
        aligned = false;
        break;
      }
      placed[link] = at;
    }
    if (!aligned) {
      placed.length = 0;
      for (const link of posed) {
        const number = numberOf(link.bone);
        if (number >= 0) placed[number] = link;
      }
    }
    turns.length = 0;
    for (const { link, inverse: back } of carriers) {
      const at: IAutoMovieResolvedBone | undefined = placed[link];
      if (at === undefined) continue;
      let carrier: number = above[link]!;
      while (carrier >= 0 && turns[carrier] === undefined)
        carrier = above[carrier]!;
      turns[link] = takeSkinSide(
        multiply(at.worldRotation, back),
        turns[carrier],
      );
    }
    for (let i: number = 0; i < bound.length; ++i) {
      const link: number = bound[i]!;
      const from: IAutoMovieResolvedBone | undefined = rest[link];
      const at: IAutoMovieResolvedBone | undefined = placed[link];
      if (from === undefined || at === undefined)
        throw new Error(
          `skin joint "${joints[i]!}" is missing from the ${from === undefined ? "rest" : "posed"} bones`,
        );
      const { x: rx, y: ry, z: rz, w: rw }: IAutoMovieQuaternion = turns[link]!;
      const slot: IJointTransform = output[i]!;
      slot.rotation.x = rx;
      slot.rotation.y = ry;
      slot.rotation.z = rz;
      slot.rotation.w = rw;
      if (rotationsOnly) continue;
      const turned: IAutoMovieVector3 = rotateVector(
        slot.rotation,
        from.worldPosition,
      );
      const tx: number = at.worldPosition.x - turned.x;
      const ty: number = at.worldPosition.y - turned.y;
      const tz: number = at.worldPosition.z - turned.z;
      slot.translation.x = tx;
      slot.translation.y = ty;
      slot.translation.z = tz;
      // dual = 0.5 * (t, 0) * r
      slot.dual.x = 0.5 * (tx * rw + ty * rz - tz * ry);
      slot.dual.y = 0.5 * (ty * rw + tz * rx - tx * rz);
      slot.dual.z = 0.5 * (tz * rw + tx * ry - ty * rx);
      slot.dual.w = 0.5 * (-tx * rx - ty * ry - tz * rz);
    }
    return output;
  };
}

/** A link some joint hangs on, with the inverse of its rotation at rest. */
interface ICarrier {
  link: number;
  inverse: IAutoMovieQuaternion;
}
