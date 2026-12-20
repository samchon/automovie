import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import type { IHumanAnchorBinding } from "./IHumanAnchorBinding";

/**
 * Carry material datums in their owning segment frame.
 *
 * Derived from preservation of the offset to the joint centre. With base
 * point p and a joint moving from a to b in that frame, p' = p + (b - a).
 * A joint-owned point must not also follow a wall displacement. Keep this
 * reader within one immutable placement generation.
 */
export function prepareHumanDatumTransport(
  binding: IHumanAnchorBinding,
  chain: readonly IAutoMovieHumanSegmentJoint[],
  local: (name: string) => AutoMovieVector3Tuple,
): (name: string) => AutoMovieVector3Tuple {
  const { reference, anchors, wall } = binding;
  let carry: ((point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple) | null | undefined;
  let shifts: Map<string, [string, AutoMovieVector3Tuple | null]> | undefined;
  return (name: string): AutoMovieVector3Tuple => {
    const base: AutoMovieVector3Tuple = local(name);
    const frame: string | undefined = reference.points[name]?.frame;
    if (frame === undefined) throw new Error("placement has no point " + name);
    const anchor: string | undefined = anchors[name];
    if (anchor === undefined) {
      if (wall === undefined || frame !== wall.frame) return base;
      if (carry === undefined) carry = wall.prepare(chain);
      return carry === null ? base : carry(base);
    }
    let shift: [string, AutoMovieVector3Tuple | null] | undefined = shifts?.get(
      anchor,
    );
    if (shift === undefined) {
      const own: IAutoMovieHumanSegmentJoint | undefined = chain.find(
        (joint: IAutoMovieHumanSegmentJoint): boolean => joint.name === anchor,
      );
      const stored: IAutoMovieHumanSegmentJoint | undefined = chain === reference.chain
        ? own
        : reference.chain.find(
            (joint: IAutoMovieHumanSegmentJoint): boolean => joint.name === anchor,
          );
      if (own === undefined || stored === undefined)
        throw new Error("the chain has no joint " + anchor);
      if (own.parent !== frame || stored.parent !== frame)
        throw new Error("the anchor " + anchor + " does not stand in the frame of " + name);
      const delta: AutoMovieVector3Tuple | null =
        own.offset.every((x: number, k: number): boolean =>
          Object.is(x, stored.offset[k]),
        )
          ? null
          : AutoMovieGeometrySolidVector.sub(own.offset, stored.offset);
      shift = [frame, delta];
      (shifts ??= new Map()).set(anchor, shift);
    }
    if (shift[0] !== frame)
      throw new Error("the anchor " + anchor + " does not stand in the frame of " + name);
    return shift[1] === null
      ? base
      : AutoMovieGeometrySolidVector.add(base, shift[1]);
  };
}
