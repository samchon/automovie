import type {
  AutoMovieHumanoidBone,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { HumanBodySegmentName } from "./HumanBodySegmentName";
import type { IHumanBodySegment } from "./IHumanBodySegment";

/**
 * Derive one side's body segments from the bones' rest joints, as MetaHuman's
 * body rig data defines them: each runs from its bone's joint to the next one
 * down the chain, its anterior direction is forward made square to it (up
 * when it points within 25.8 degrees of forward, `acos 0.9`) and its outward
 * direction is square to both, toward the side. Both central trunk segments
 * use anatomically invariant bilateral girdle frames so they remain invariant
 * to spine-bone count and pelvic/thoracic tilt differences between skeletons:
 * `upperChest` stands at the midpoint of the two upper-arm joints with the
 * inter-shoulder separation as its reference length, and `hips` stands at the
 * midpoint of the two thigh joints with the inter-hip separation as its
 * reference length; each points outward toward the given side's limb joint,
 * anterior forward square to outward, and along superior (`+Y`) square to
 * both. The hand's stations are measured in the forearm's length: MetaHuman
 * measures them from the wrist to the middle metacarpal's base, a joint a
 * Human's hand does not have.
 *
 * @param joint The rest joint of a bone, metres.
 * @param side The side.
 */
export function deriveHumanBodySegments(
  joint: (bone: AutoMovieHumanoidBone) => AutoMovieVector3Tuple,
  side: "left" | "right",
): Record<HumanBodySegmentName, IHumanBodySegment> {
  const lateral: number = side === "left" ? -1 : 1;
  const segment = (
    bone: AutoMovieHumanoidBone,
    next: AutoMovieHumanoidBone,
    reference?: number,
  ): IHumanBodySegment => {
    const origin: AutoMovieVector3Tuple = joint(bone);
    const tip: AutoMovieVector3Tuple = joint(next);
    const axis: AutoMovieVector3Tuple = [
      tip[0] - origin[0],
      tip[1] - origin[1],
      tip[2] - origin[2],
    ];
    const length: number = Math.hypot(...axis);
    if (!(length > 0 && Number.isFinite(length)))
      throw new Error(`Undefined body segment from ${bone} to ${next}.`);
    const along: AutoMovieVector3Tuple = [
      axis[0] / length,
      axis[1] / length,
      axis[2] / length,
    ];
    const forward: AutoMovieVector3Tuple =
      Math.abs(along[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0];
    const f: number = dot(forward, along);
    const anterior: AutoMovieVector3Tuple = unit([
      forward[0] - along[0] * f,
      forward[1] - along[1] * f,
      forward[2] - along[2] * f,
    ]);
    let outward: AutoMovieVector3Tuple = cross(along, anterior);
    if (outward[2] * lateral < 0)
      outward = [-outward[0], -outward[1], -outward[2]];
    return {
      bone,
      origin,
      along,
      anterior,
      outward,
      length,
      reference: reference ?? length,
    };
  };
  const bilateralSegment = (
    bone: AutoMovieHumanoidBone,
    leftBone: AutoMovieHumanoidBone,
    rightBone: AutoMovieHumanoidBone,
  ): IHumanBodySegment => {
    const left: AutoMovieVector3Tuple = joint(leftBone);
    const right: AutoMovieVector3Tuple = joint(rightBone);
    const origin: AutoMovieVector3Tuple = [
      0.5 * (left[0] + right[0]),
      0.5 * (left[1] + right[1]),
      0.5 * (left[2] + right[2]),
    ];
    const span: number = Math.hypot(
      left[0] - right[0],
      left[1] - right[1],
      left[2] - right[2],
    );
    if (!(span > 0 && Number.isFinite(span)))
      throw new Error(`Undefined girdle from ${leftBone} to ${rightBone}.`);
    const target: AutoMovieVector3Tuple = side === "left" ? left : right;
    const outward: AutoMovieVector3Tuple = unit([
      target[0] - origin[0],
      target[1] - origin[1],
      target[2] - origin[2],
    ]);
    const fwdDot: number = dot([1, 0, 0], outward);
    const anterior: AutoMovieVector3Tuple = unit([
      1 - outward[0] * fwdDot,
      -outward[1] * fwdDot,
      -outward[2] * fwdDot,
    ]);
    let along: AutoMovieVector3Tuple = cross(anterior, outward);
    if (along[1] < 0) along = [-along[0], -along[1], -along[2]];
    return {
      bone,
      origin,
      along,
      anterior,
      outward,
      length: span,
      reference: span,
    };
  };
  const b = (name: string): AutoMovieHumanoidBone =>
    `${side}${name}` as AutoMovieHumanoidBone;
  const lowerArm: IHumanBodySegment = segment(b("LowerArm"), b("Hand"));
  return {
    shoulder: segment(b("Shoulder"), b("UpperArm")),
    upperArm: segment(b("UpperArm"), b("LowerArm")),
    lowerArm,
    hand: segment(b("Hand"), b("MiddleProximal"), lowerArm.length),
    upperChest: bilateralSegment("upperChest", "leftUpperArm", "rightUpperArm"),
    hips: bilateralSegment("hips", "leftUpperLeg", "rightUpperLeg"),
    upperLeg: segment(b("UpperLeg"), b("LowerLeg")),
    lowerLeg: segment(b("LowerLeg"), b("Foot")),
    foot: segment(b("Foot"), b("Toes")),
  };
}

function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const n: number = Math.hypot(...a);
  if (!(n > 0 && Number.isFinite(n)))
    throw new Error("The body segment requires independent finite axes.");
  return [a[0] / n, a[1] / n, a[2] / n];
}
