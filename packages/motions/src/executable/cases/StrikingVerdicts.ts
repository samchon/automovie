import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCompilerMotion,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { requireValue } from "./requireValue";

/**
 * What a strike met at its impact, measured on the displayed bodies' own
 * colliders, and whether a strike at nobody is thrown out in full.
 */
export namespace StrikingVerdicts {
  /** The part of a body a strike met. The arms are the guard. */
  export type Class = "head" | "trunk" | "guard" | "thigh" | "shin";

  export interface IPlayback {
    readonly motion: IAutoMovieCompilerMotion;
    readonly reader: IAutoMoviePerformanceReader;
  }

  /** The class of a bone that carries a collider. */
  export function classify(bone: AutoMovieHumanoidBone): Class {
    if (/^(head|neck|jaw)$|Eye$/.test(bone)) return "head";
    if (/^(hips|spine|chest|upperChest)$/.test(bone)) return "trunk";
    if (/UpperLeg$/.test(bone)) return "thigh";
    if (/(LowerLeg|Foot|Toes)$/.test(bone)) return "shin";
    return "guard";
  }

  /** Extents of one body part along the shared directions, metres. */
  export type Extents = readonly IAutoMovieCompilerMotion.IProjection[];

  /**
   * The widest gap between two convex parts along the shared directions,
   * metres. It never exceeds the distance between them, so parts it separates
   * do not touch, and it is negative while they overlap along every direction.
   */
  export function separation(a: Extents, b: Extents): number {
    let widest: number = -Infinity;
    for (let i: number = 0; i < a.length; ++i)
      widest = Math.max(widest, b[i]!.min - a[i]!.max, a[i]!.min - b[i]!.max);
    return widest;
  }

  export interface IContact {
    /** The verdict's name. */
    name: string;

    /** Whose limb strikes and the bone whose shape lands. */
    striker: string;
    bone: AutoMovieHumanoidBone;

    /** Who is struck. */
    other: string;

    /** The strike's impact, film seconds. */
    impact: number;

    /** The parts it may meet. */
    meets: readonly Class[];
  }

  /**
   * The part of the other body nearest to the striking bone at the impact is
   * one the scenario names, and it is touched.
   */
  export function contact({ motion, reader }: IPlayback, props: IContact): IMotionCaptureCase.IVerdict {
    function extents(subject: string, bone: AutoMovieHumanoidBone): Extents {
      return DIRECTIONS.map((along) => requireValue(motion.audit.boneExtent(reader, {
        subject, bones: [bone], at: { filmSecond: props.impact }, along,
      })));
    }
    const limb: Extents = extents(props.striker, props.bone);
    let nearest: AutoMovieHumanoidBone = TARGETS[0]!;
    let gap: number = Infinity;
    for (const bone of TARGETS) {
      const apart: number = separation(limb, extents(props.other, bone));
      if (apart < gap) {
        gap = apart;
        nearest = bone;
      }
    }
    const met: Class = classify(nearest);
    return {
      name: props.name,
      passed: gap <= Tolerance.FILM_SITE && props.meets.includes(met),
      detail: `${nearest} (${met}) at ${(gap * 1000).toFixed(1)} mm at ${props.impact.toFixed(3)} s; meets ${props.meets.join(" or ")} within ${(Tolerance.FILM_SITE * 1000).toFixed(1)} mm`,
    };
  }

  /** The most an arm may stay bent at the end of a straight, degrees. */
  const STRAIGHT: number = 25;

  /** A straight thrown at nobody opens the elbow as far as one that lands. */
  export function extended(
    { reader }: IPlayback, name: string, subject: string, side: AutoMovieHumanSide, impact: number,
  ): IMotionCaptureCase.IVerdict {
    return FamilyCaseKit.band(name,
      FamilyCaseKit.angle(reader, subject, impact, `${side}LowerArm`), 0, STRAIGHT, "deg");
  }

  /** A high kick thrown at nobody carries the whole foot above the hips. */
  export function raised(
    { motion, reader }: IPlayback, name: string, subject: string, side: AutoMovieHumanSide, impact: number,
  ): IMotionCaptureCase.IVerdict {
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const at = { filmSecond: impact };
    const foot = requireValue(motion.audit.boneExtent(reader, { subject, bones: [`${side}Foot`], at, along: up }));
    const hips = requireValue(motion.audit.boneExtent(reader, { subject, bones: ["hips"], at, along: up }));
    return {
      name,
      passed: foot.min > hips.max,
      detail: `foot from ${foot.min.toFixed(3)} m, hips to ${hips.max.toFixed(3)} m`,
    };
  }

  /** The whole cast stays clear of itself and of each other over a strike. */
  export function clear(
    { motion, reader }: IPlayback, name: string, action: IAutoMoviePerformanceReader.IAction,
  ): IMotionCaptureCase.IVerdict {
    const audit = motion.audit.humanVerdicts(reader, { numerator: 24, denominator: 1 }, action.interval);
    return {
      name,
      passed: audit.success && audit.value.clean,
      detail: JSON.stringify(audit.success ? audit.value : audit.errors),
    };
  }
}

/** The bones of a struck body that every skeleton carries with a collider. */
const TARGETS: readonly AutoMovieHumanoidBone[] = [
  "head", "chest", "spine", "hips",
  "leftUpperArm", "leftLowerArm", "leftHand", "rightUpperArm", "rightLowerArm", "rightHand",
  "leftUpperLeg", "leftLowerLeg", "leftFoot", "rightUpperLeg", "rightLowerLeg", "rightFoot",
];

/**
 * The axes, edges and corners of a cube as unit directions, one of each
 * opposite pair, since an extent reads both ends.
 */
const DIRECTIONS: readonly IAutoMovieVector3[] = [
  [1, 0, 0], [0, 1, 0], [0, 0, 1],
  [1, 1, 0], [1, -1, 0], [1, 0, 1], [1, 0, -1], [0, 1, 1], [0, 1, -1],
  [1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1],
].map(([x, y, z]) => {
  const length: number = Math.hypot(x!, y!, z!);
  return { x: x! / length, y: y! / length, z: z! / length };
});
