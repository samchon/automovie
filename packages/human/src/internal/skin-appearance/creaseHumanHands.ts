import { AutoMovieGeometryUnitStepOperations as U, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanFingerJoint } from "./IHumanFingerJoint";
import type { IHumanHandCreases } from "./IHumanHandCreases";
import { aimHumanPalm } from "./aimHumanPalm";
import { locateHumanFingerJoints } from "./locateHumanFingerJoints";

/**
 * Lay the creases of the hands over their rest surface: a pair of folds over every joint of a
 * finger, on its back and deeper on its other side, one where the finger leaves the palm, and
 * the three long lines of the palm.
 *
 * The lines of the palm are curves between its own joints, so they follow every hand. They run
 * out toward both ends.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the two folds over a joint, their bow, breadth, distance and depth on the back
 *
 * @param bones Joints of the figure at rest.
 */
export function creaseHumanHands(bones: readonly IAutoMovieResolvedBone[]): IHumanHandCreases {
  const joints: readonly IHumanFingerJoint[] = locateHumanFingerJoints(bones)
    .filter(({ place }: IHumanFingerJoint): boolean => place !== "knuckle");
  const palms: readonly IPalm[] = (["left", "right"] as const).flatMap((side: "left" | "right"): IPalm[] => {
    const out: IAutoMovieVector3 | null = aimHumanPalm(bones, side);
    if (out === null) return [];
    const at = (name: string): IAutoMovieVector3 =>
      bones.find(({ bone }: IAutoMovieResolvedBone): boolean => bone === side + name)!.worldPosition;
    const [hand, index, little]: readonly IAutoMovieVector3[] = [at("Hand"), at("IndexProximal"), at("LittleProximal")];
    const middle: IAutoMovieVector3 = V.scale(V.add(index!, little!), 0.5);
    const along: IAutoMovieVector3 = V.normalize(V.subtract(middle, hand!));
    const across: IAutoMovieVector3 = V.normalize(V.cross(along, out));
    const sign: number = Math.sign(V.dot(across, V.subtract(little!, index!)));
    const breadth: number = 1000 * V.distance(index!, little!);
    const length: number = 1000 * V.distance(middle, hand!);
    return [{
      hand: hand!, out, along, across: V.scale(across, sign),
      lines: LINES.map((line: (typeof LINES)[number]): readonly (readonly [number, number])[] =>
        line.map(([x, y]: readonly [number, number]): readonly [number, number] => [(x - 0.5) * breadth, y * length])),
    }];
  });

  /** The nearest joint of a finger with the ways along and across it, millimetres, or null. */
  function meet(point: IAutoMovieVector3): { joint: IHumanFingerJoint; line: number } | null {
    let found: IHumanFingerJoint | null = null;
    let least: number = REACH * REACH;
    for (const joint of joints) {
      const away: number = 1e6 * square(point, joint.at);
      if (away < least) [found, least] = [joint, away];
    }
    if (found === null) return null;
    const way: IAutoMovieVector3 = V.subtract(point, found.at);
    const u: number = 1000 * V.dot(way, found.across);
    // The second fold lies on the side of the middle phalanx.
    const d: number = 1000 * V.dot(way, found.along) * (found.place === "end" ? -1 : 1);
    return { joint: found, line: d + 0.01 * u * u - 0.035 * u };
  }

  /** Least distance to the lines of a palm, millimetres, and the share of the way along that line. */
  function cross(point: IAutoMovieVector3, normal: IAutoMovieVector3): { distance: number; along: number } | null {
    let found: { distance: number; along: number } | null = null;
    for (const { hand, out, along, across, lines } of palms) {
      if (V.dot(normal, out) < PALMAR || square(point, hand) > SPAN * SPAN) continue;
      const way: IAutoMovieVector3 = V.subtract(point, hand);
      const [x, y]: readonly [number, number] = [1000 * V.dot(way, across), 1000 * V.dot(way, along)];
      for (const line of lines)
        for (let i: number = 1; i < line.length; ++i) {
          const [ax, ay]: readonly [number, number] = line[i - 1]!;
          const [bx, by]: readonly [number, number] = [line[i]![0] - ax, line[i]![1] - ay];
          const t: number = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by)));
          const distance: number = Math.hypot(x - ax - t * bx, y - ay - t * by);
          if (found === null || distance < found.distance)
            found = { distance, along: (i - 1 + t) / (line.length - 1) };
        }
    }
    return found;
  }

  return {
    near(point: IAutoMovieVector3, normal: IAutoMovieVector3): boolean {
      const met: ReturnType<typeof meet> = meet(point);
      if (met !== null && Math.abs(met.line) < NEAR) return true;
      const line: ReturnType<typeof cross> = cross(point, normal);
      return line !== null && line.distance < NEAR;
    },
    depth(point: IAutoMovieVector3, normal: IAutoMovieVector3): number {
      const met: ReturnType<typeof meet> = meet(point);
      let finger: number = 0;
      if (met !== null) {
        const { joint, line }: typeof met = met;
        const facing: number = V.dot(normal, joint.back);
        const strength: number = Math.max(
          joint.place === "root" ? 0 : BACK * U.smoothstepBetween(-0.24, 0.54, facing),
          FRONT * U.smoothstepBetween(-0.24, 0.54, -facing),
        );
        const second: number = joint.place === "root" ? 0 : 0.43 * bell((line + 2.65) / 0.46);
        finger = strength * bell(line / 5.2) * (bell(line / 0.59) + second);
      }
      const palm: ReturnType<typeof cross> = cross(point, normal);
      if (palm === null) return finger;
      const end: number = U.smoothstepBetween(0, 0.12, palm.along) * (1 - U.smoothstepBetween(0.8, 1, palm.along));
      return Math.max(finger, FRONT * end * bell(palm.distance / 0.59));
    },
  };
}

/** One palm with the corners of its lines, millimetres across it from its middle and along it from the wrist. */
interface IPalm {
  readonly hand: IAutoMovieVector3;
  readonly out: IAutoMovieVector3;
  readonly along: IAutoMovieVector3;
  readonly across: IAutoMovieVector3;
  readonly lines: readonly (readonly (readonly [number, number])[])[];
}

function square(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;
}

function bell(x: number): number {
  return Math.exp(-x * x);
}

/** Derived: strength of a fold on the back of a finger, the source's own setting. */
const BACK: number = 0.18;

/** ESTIMATE: strength of a fold on the side of the palm, where the skin is thick and folds at every grip. */
const FRONT: number = 0.4;

/** Reach of a joint over the skin around it, millimetres. */
const REACH: number = 16;

/** Reach about a crease in which a triangle of the hand may still hold a part of it, millimetres. */
const NEAR: number = 7;

/** Length within which a palm lies from its wrist, metres. */
const SPAN: number = 0.13;

/** Least component of a normal toward the palm on the skin that bears its lines. */
const PALMAR: number = 0.2;

/**
 * ESTIMATE: the three lines of a palm, from the knuckle of the index finger to that of the
 * little one and from the wrist to the row of the knuckles: the line below the fingers, the
 * one across the middle, and the one around the ball of the thumb.
 */
const LINES: readonly (readonly (readonly [number, number])[])[] = [
  [[1.25, 0.8], [1, 0.84], [0.75, 0.87], [0.5, 0.91], [0.3, 0.97], [0.15, 1.06]],
  [[-0.2, 0.8], [0, 0.78], [0.25, 0.74], [0.5, 0.68], [0.75, 0.6], [1, 0.5]],
  [[-0.2, 0.78], [0, 0.73], [0.17, 0.63], [0.29, 0.5], [0.35, 0.35], [0.35, 0.2], [0.3, 0.06]],
];
