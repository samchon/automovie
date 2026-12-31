import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidQuaternion,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

import { HUMAN_HEAD_ANATOMY_FACE } from "../head/head-anatomy/HUMAN_HEAD_ANATOMY_FACE";
import { humanCrownReach } from "../head/mouth-construction/humanCrownReach";
import type { IHumanJawLimits } from "./IHumanJawLimits";
import type { IHumanJawRig } from "./IHumanJawRig";
import { humanJawAngles } from "./humanJawAngles";
import { humanJawCircle } from "./humanJawCircle";
import { humanJawCircleDistance } from "./humanJawCircleDistance";
import { humanJawFlexion } from "./humanJawFlexion";

/**
 * Derive a person's jaw from the joint, the teeth and the measures of the head.
 *
 * The jaw opens by a turn about its joint, until the edges of the central incisors
 * stand the measured mouth opening apart. A side shift turns it about the condyle of
 * that side by as much as carries the lower incisors the measured way aside. A
 * protrusion slides it forward and down the front teeth. The motions add up.
 *
 * ESTIMATE: `jawOpen` at full weight is `OPEN` of the widest opening. A condyle
 * lies as far from the median plane as the angle of the jaw: adults measure
 * 100.9 mm between the condyles (computed tomography of 434 adults, University of
 * Maryland thesis d681a052-e3a1-42c7-8f48-ac88e8151213) and 100.8 mm between the
 * angles (Weinberg et al. 2016).
 *
 * @param mouth The teeth, the joint and the place of the lips, millimetres. Without
 *   incisors the contact of the lips stands for their edges.
 * @param limits How far this person's jaw goes. Omitted, the means of adults hold.
 * @param joint The joint of the skeleton, metres. Omitted, the mouth's own.
 * @param notes Takes an entry for each motion that ends short of its measure.
 * @returns The jaw's joint and channels, metres and degrees.
 */
export function deriveHumanJawRig(
  mouth: Pick<IAutoMovieHumanOralAnatomy, "teeth" | "jaw" | "front" | "stomion">,
  limits: IHumanJawLimits = MEAN,
  joint: AutoMovieVector3Tuple = [mouth.jaw[0] / 1000, mouth.jaw[1] / 1000, 0],
  notes: IAutoMovieConstructionDiagnostic[] = [],
): IHumanJawRig {
  const pivot: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(joint, 1000);
  /** Middle of the present central edges of one jaw. */
  function edge(jaw: "upper" | "lower"): AutoMovieVector3Tuple {
    const edges: AutoMovieVector3Tuple[] = mouth.teeth
      .filter(({ name, crown }) =>
        !crown.missing
        && (name === `${jaw}.left.centralIncisor` || name === `${jaw}.right.centralIncisor`))
      .map(({ neck, axis, crown }) => AutoMovieGeometrySolidVector.add(neck, AutoMovieGeometrySolidVector.scale(axis, humanCrownReach(crown))));
    return edges.length === 0
      ? [mouth.front, mouth.stomion, 0]
      : AutoMovieGeometrySolidVector.scale(
          edges.reduce((sum, point) => AutoMovieGeometrySolidVector.add(sum, point)),
          1 / edges.length,
        );
  }
  const upper: AutoMovieVector3Tuple = edge("upper");
  const lower: AutoMovieVector3Tuple = edge("lower");
  const lever: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(lower, pivot);
  const circle: ReturnType<typeof humanJawCircle> = humanJawCircle(
    lever,
    AutoMovieGeometrySolidVector.sub(upper, pivot),
  );
  const neutral: number = AutoMovieGeometrySolidVector.distance(upper, lower);

  const asked: number = limits.mouthOpening;
  const widest: number = humanJawCircleDistance(circle, QUARTER);
  const reached: number = Math.min(asked, widest);
  if (asked > widest) notes.push({
    node: "jaw", contract: "the opening of the mouth",
    detail: `A quarter turn of the jaw opens the incisors by ${widest.toFixed(1)} mm, less than the ${asked.toFixed(1)} mm asked for. The jaw opens so far.`,
  });
  // An opening no wider than the overlap at rest is taken as the way of the lower edges.
  if (asked <= neutral) notes.push({
    node: "jaw", contract: "the opening of the mouth",
    detail: `The incisors stand ${neutral.toFixed(1)} mm apart at rest, no less than the opening of ${asked.toFixed(1)} mm. The lower ones go so far from rest.`,
  });
  const angle: number = reached > neutral
    ? humanJawFlexion(circle, reached)
    : 2 * AutoMovieGeometryMath.asin(Math.min(Math.SQRT1_2, reached / (2 * circle.reach)));

  /** The incisors' way for a turn about the joint and a slide after it. */
  function channel(
    name: IHumanJawRig.IChannel["channel"], rotation: AutoMovieQuaternionTuple, slide: AutoMovieVector3Tuple,
  ): IHumanJawRig.IChannel {
    const [flexion, abduction, twist]: ReturnType<typeof humanJawAngles> = humanJawAngles(
      rotation,
    );
    return {
      channel: name,
      flexion,
      abduction,
      twist,
      rotation,
      residual: AutoMovieGeometrySolidVector.scale(slide, 0.001),
      incisorShift: AutoMovieGeometrySolidVector.scale(
        AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidQuaternion.rotate(rotation, lever), lever), slide),
        0.001,
      ),
    };
  }
  // From each condyle the remaining incisors have their own lateral arm.
  // A yaw t carries them forwardArm sin t + lateralArm (1 - cos t).
  const half: number = limits.mandibularWidth / 2;
  const shorter: number = half - Math.abs(lever[2]);
  const maximum: number = AutoMovieGeometryMath.hypot(lever[0], shorter) +
    shorter;
  const lateral: number = Math.min(limits.mandibularLaterotrusion, maximum);
  if (lateral < limits.mandibularLaterotrusion) notes.push({
    node: "jaw", contract: "the lateral travel of the incisors",
    detail: `The two condyles allow ${lateral} mm to both sides of the requested ${limits.mandibularLaterotrusion} mm.`,
  });
  function aside(
    name: "jawLeft" | "jawRight",
    side: 1 | -1,
  ): IHumanJawRig.IChannel {
    const arm: number = half - side * lever[2];
    const radius: number = AutoMovieGeometryMath.hypot(lever[0], arm);
    const yaw: number = AutoMovieGeometryMath.atan2(arm, lever[0])
      + AutoMovieGeometryMath.asin(Math.min(1, (lateral - arm) / radius));
    const rotation: AutoMovieQuaternionTuple = AutoMovieGeometrySolidQuaternion.fromAxisAngle(
      [0, 1, 0],
      -side * yaw * DEGREES,
    );
    const condyle: AutoMovieVector3Tuple = [0, 0, side * half];
    return channel(name, rotation, AutoMovieGeometrySolidVector.sub(condyle, AutoMovieGeometrySolidQuaternion.rotate(rotation, condyle)));
  }
  const protrusion: number = limits.mandibularProtrusion ??
    MEAN.mandibularProtrusion;
  const flexionLimit: number = angle * DEGREES;
  const metric: IAutoMovieHumanPreparedSkinJaw = {
    ...circle,
    lateral,
    protrusion,
    neutral,
    maximum: humanJawCircleDistance(circle, angle),
    travel: 2 * circle.reach * AutoMovieGeometryMath.sin(angle / 2),
    flexionLimit,
  };
  return {
    bone: "jaw",
    pivot: [...joint],
    flexionLimit,
    metric,
    channels: [
      channel(
        "jawOpen",
        AutoMovieGeometrySolidQuaternion.fromAxisAngle([0, 0, -1], OPEN * flexionLimit),
        [0, 0, 0],
      ),
      aside("jawLeft", -1),
      aside("jawRight", 1),
      channel(
        "jawForward",
        [0, 0, 0, 1],
        [
          protrusion,
          -AutoMovieGeometryMath.tan(GUIDE / DEGREES) * protrusion,
          0,
        ],
      ),
    ],
  };
}

const DEGREES: number = 180 / Math.PI;

/** The widest opening that a mouth is drawn with, radians. */
const QUARTER: number = Math.PI / 2;

/** ESTIMATE: share of the widest opening at the full weight of `jawOpen`. */
const OPEN: number = 2 / 3;

/** ESTIMATE: fall of the lower incisors along the upper ones as the jaw comes forward, degrees. */
const GUIDE: number = 10;

/** Means of adults of both sexes. */
const MEAN: Required<IHumanJawLimits> = ((): Required<IHumanJawLimits> => {
  const of = (key: keyof IHumanJawLimits): number => {
    const [women, men] = HUMAN_HEAD_ANATOMY_FACE[key].mean;
    return (women + men) / 2;
  };
  return {
    mouthOpening: of("mouthOpening"),
    mandibularLaterotrusion: of("mandibularLaterotrusion"),
    mandibularProtrusion: of("mandibularProtrusion"),
    mandibularWidth: of("mandibularWidth"),
  };
})();
