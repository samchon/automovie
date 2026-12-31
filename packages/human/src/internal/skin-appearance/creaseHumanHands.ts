import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFingerBox } from "./IHumanFingerBox";
import type { IHumanFingerJoint } from "./IHumanFingerJoint";
import type { IHumanHandCreases } from "./IHumanHandCreases";
import { aimHumanPalm } from "./aimHumanPalm";
import { boxHumanFingers } from "./boxHumanFingers";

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
 * @param joints Those of its fingers (`locateHumanFingerJoints`).
 */
export function creaseHumanHands(
  bones: readonly IAutoMovieResolvedBone[],
  joints: readonly IHumanFingerJoint[],
): IHumanHandCreases {
  const hands: readonly IHumanFingerBox[] = boxHumanFingers(
    joints.filter(
      ({ place }: IHumanFingerJoint): boolean => place !== "knuckle",
    ),
    REACH,
  );
  const palms: readonly IPalm[] = (["left", "right"] as const).flatMap((
    side: "left" | "right",
  ): IPalm[] => {
    const out: IAutoMovieVector3 | null = aimHumanPalm(bones, side);
    if (out === null) return [];
    const at = (name: string): IAutoMovieVector3 =>
      bones.find(({ bone }: IAutoMovieResolvedBone): boolean => bone === side + name)!.worldPosition;
    const [hand, index, little]: readonly IAutoMovieVector3[] = [at("Hand"), at("IndexProximal"), at("LittleProximal")];
    const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(index!, little!), 0.5);
    const along: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(middle, hand!));
    const across: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(along, out));
    const sign: number = Math.sign(AutoMovieGeometryVector3.dot(across, AutoMovieGeometryVector3.subtract(little!, index!)));
    const breadth: number = 1000 * AutoMovieGeometryVector3.distance(index!, little!);
    const length: number = 1000 * AutoMovieGeometryVector3.distance(middle, hand!);
    return [{
      hand: hand!, out, along, across: AutoMovieGeometryVector3.scale(across, sign),
      lines: LINES.map((
        line: (typeof LINES)[number],
      ): IPalmLine => {
        const points: readonly (readonly [number, number])[] = line.map((
          [x, y]: readonly [number, number],
        ): readonly [number, number] => [(x - 0.5) * breadth, y * length]);
        let [minX, maxX, minY, maxY]: [number, number, number, number] = [Infinity, -Infinity, Infinity, -Infinity];
        const segments: IPalmSegment[] = [];
        for (let i: number = 0; i < points.length; ++i) {
          const [px, py]: readonly [number, number] = points[i]!;
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
          if (i > 0) {
            const [ax, ay]: readonly [number, number] = points[i - 1]!;
            const bx: number = px - ax;
            const by: number = py - ay;
            segments.push({ ax, ay, bx, by, invLenSq: 1 / (bx * bx + by * by) });
          }
        }
        return { minX, maxX, minY, maxY, invSegments: 1 / segments.length, segments };
      }),
    }];
  });

  /** The nearest joint of a finger within its reach. */
  function meet(point: IAutoMovieVector3): IHumanFingerJoint | null {
    let found: IHumanFingerJoint | null = null;
    let least: number = REACH * REACH;
    for (const hand of hands) {
      if (!hand.holds(point.x, point.y, point.z)) continue;
      for (const joint of hand.joints) {
        const away: number = 1e6 * square(point, joint.at);
        if (away < least) [found, least] = [joint, away];
      }
    }
    return found;
  }

  /** The nearest line of a palm: the square of its distance, millimetres, and the share of the way along it. */
  const nearest: { square: number; along: number } = { square: 0, along: 0 };
  function cross(
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    limitSquare: number = Infinity,
    stopAtLimit: boolean = false,
  ): number {
    nearest.square = limitSquare;
    for (const { hand, out, along, across, lines } of palms) {
      if (square(point, hand) > SPAN * SPAN || AutoMovieGeometryVector3.dot(normal, out) < PALMAR)
        continue;
      const x: number = wayTo(hand, point, across);
      const y: number = wayTo(hand, point, along);
      for (const { minX, maxX, minY, maxY, invSegments, segments } of lines) {
        const ox: number = x < minX ? minX - x : x > maxX ? x - maxX : 0;
        const oy: number = y < minY ? minY - y : y > maxY ? y - maxY : 0;
        if (ox * ox + oy * oy >= nearest.square) continue;
        for (let i: number = 0; i < segments.length; ++i) {
          const { ax, ay, bx, by, invLenSq }: IPalmSegment = segments[i]!;
          const t: number = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) * invLenSq));
          const dx: number = x - ax - t * bx;
          const dy: number = y - ay - t * by;
          const away: number = dx * dx + dy * dy;
          if (away >= nearest.square) continue;
          nearest.square = away;
          nearest.along = (i + t) * invSegments;
          if (stopAtLimit) return away;
        }
      }
    }
    return nearest.square;
  }

  return {
    near(point: IAutoMovieVector3, normal: IAutoMovieVector3): boolean {
      const joint: IHumanFingerJoint | null = meet(point);
      return joint !== null && Math.abs(lineOf(joint, point)) < NEAR || cross(point, normal, NEAR * NEAR, true) < NEAR * NEAR;
    },
    depth(point: IAutoMovieVector3, normal: IAutoMovieVector3): number {
      const joint: IHumanFingerJoint | null = meet(point);
      let finger: number = 0;
      if (joint !== null) {
        const line: number = lineOf(joint, point);
        const facing: number = AutoMovieGeometryVector3.dot(normal, joint.back);
        const strength: number = Math.max(
          joint.place === "root"
            ? 0
            : BACK * AutoMovieGeometryUnitStepOperations.smoothstepBetween(-0.24, 0.54, facing),
          FRONT * AutoMovieGeometryUnitStepOperations.smoothstepBetween(-0.24, 0.54, -facing),
        );
        const second: number = joint.place === "root"
          ? 0
          : 0.43 * bell((line + 2.65) / 0.46);
        finger = strength * bell(line / 5.2) * (bell(line / 0.59) + second);
      }
      const away: number = cross(point, normal);
      if (away === Infinity) return finger;
      const end: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 0.12, nearest.along) * (1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.8, 1, nearest.along));
      return Math.max(
        finger,
        FRONT * end * AutoMovieGeometryMath.exp(-away / (0.59 * 0.59)),
      );
    },
  };
}

/** Way of a place along the finger from the bowed fold over its joint, millimetres. */
function lineOf(
  { place, at, along, across }: IHumanFingerJoint,
  point: IAutoMovieVector3,
): number {
  const u: number = wayTo(at, point, across);
  // The second fold lies on the side of the middle phalanx.
  return wayTo(at, point, along) * (place === "end" ? -1 : 1) + 0.01 * u * u -
    0.035 * u;
}

/** How far one place lies from another along a direction, millimetres. */
function wayTo(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  { x, y, z }: IAutoMovieVector3,
): number {
  return 1000 *
    ((to.x -
    from.x) * x +
    (to.y -
    from.y) * y +
    (to.z -
    from.z) * z);
}

/** One precomputed segment of a palm line, millimetres. */
interface IPalmSegment {
  readonly ax: number;
  readonly ay: number;
  readonly bx: number;
  readonly by: number;
  readonly invLenSq: number;
}

/** One palm line with its 2D bounding box and precomputed segments, millimetres. */
interface IPalmLine {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly invSegments: number;
  readonly segments: readonly IPalmSegment[];
}

/** One palm with the corners of its lines, millimetres across it from its middle and along it from the wrist. */
interface IPalm {
  readonly hand: IAutoMovieVector3;
  readonly out: IAutoMovieVector3;
  readonly along: IAutoMovieVector3;
  readonly across: IAutoMovieVector3;
  readonly lines: readonly IPalmLine[];
}

function square(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  const [x, y, z]: readonly [number, number, number] = [
    a.x - b.x,
    a.y - b.y,
    a.z - b.z,
  ];
  return x * x + y * y + z * z;
}

function bell(x: number): number {
  return AutoMovieGeometryMath.exp(-x * x);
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
  [
    [1.25, 0.8],
    [1, 0.84],
    [0.75, 0.87],
    [0.5, 0.91],
    [0.3, 0.97],
    [0.15, 1.06],
  ],
  [
    [-0.2, 0.8],
    [0, 0.78],
    [0.25, 0.74],
    [0.5, 0.68],
    [0.75, 0.6],
    [1, 0.5],
  ],
  [
    [-0.2, 0.78],
    [0, 0.73],
    [0.17, 0.63],
    [0.29, 0.5],
    [0.35, 0.35],
    [0.35, 0.2],
    [0.3, 0.06],
  ],
];
