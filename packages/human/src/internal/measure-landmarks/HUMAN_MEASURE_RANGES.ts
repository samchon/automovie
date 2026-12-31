import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { readHumanJoint } from "../profile-loft/readHumanJoint";
import type { IHumanMeasurePlane } from "./IHumanMeasurePlane";
import type { IHumanMeasureRange } from "./IHumanMeasureRange";
import type { IHumanMeasureStance } from "./IHumanMeasureStance";

/** Shares of a bone between which a measure lies. */
type Shares = readonly [from: number, to: number];

/** Planes on a bone, level or across it. */
function between(
  { joints, side = "left" }: IHumanMeasureStance,
  names: readonly [string, string],
  shares: Shares,
  level: boolean,
): IHumanMeasureRange["between"] {
  const [from, to]: readonly AutoMovieVector3Tuple[] = names.map((name) =>
    readHumanJoint(joints, side + name),
  );
  const normal: AutoMovieVector3Tuple = level
    ? [0, 1, 0]
    : AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(to!, from!))!;
  const planeAt = (share: number): IHumanMeasurePlane => ({
    point: AutoMovieGeometrySolidVector.combine([
      [1 - share, from!],
      [share, to!],
    ]),
    normal,
  });
  return [planeAt(shares[0]), planeAt(shares[1])];
}

/**
 * Where the measures lie that are taken at a greatest or a least section. `seekHumanMeasure` finds the section there on a laid skin and on a
 * finished mesh alike. `HUMAN_MEASURE_PLANES` has those that are taken at a landmark.
 */
export const HUMAN_MEASURE_RANGES = {
  /** The greatest girth of the shank lies under the narrow place below the kneecap (ANSUR II #22). */
  calfCircumference: (stance: IHumanMeasureStance): IHumanMeasureRange =>
    ({ between: between(stance, ["LowerLeg", "Foot"], [0.12, 0.7], true), read: "girth", at: "greatest" }),
  /**
   * The greatest girth under the elbow is taken on a straight arm (Heinz et al. 2003). On a bent one it is looked for from where a plane across
   * the forearm has left the flesh of the bend.
   *
   * @param reach How far the skin of the elbow lies from its joint, in millimetres.
   */
  forearmCircumference: (
    stance: IHumanMeasureStance,
    reach: number,
  ): IHumanMeasureRange => {
    const [shoulder, elbow, wrist]: readonly AutoMovieVector3Tuple[] = ["UpperArm", "LowerArm", "Hand"].map((
      name,
    ) => readHumanJoint(stance.joints, (stance.side ?? "left") + name));
    const [upper, lower]: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [AutoMovieGeometrySolidVector.sub(elbow!, shoulder!), AutoMovieGeometrySolidVector.sub(wrist!, elbow!)];
    const bend: number = reach * AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.unit(upper)!, AutoMovieGeometrySolidVector.unit(lower)!)) / AutoMovieGeometrySolidVector.norm(lower);
    return { between: between(stance, ["LowerArm", "Hand"], [Math.max(0.05, bend), 0.5], false), read: "girth", at: "greatest" };
  },
  /** The greatest level breadth of the heel behind and under the ankle bones (ANSUR II #60). */
  heelBreadth: (stance: IHumanMeasureStance): IHumanMeasureRange => {
    const ankle: AutoMovieVector3Tuple = readHumanJoint(stance.joints, `${stance.side ?? "left"}Foot`);
    const floor: number = stance.floor ?? 0;
    const [low, high]: readonly IHumanMeasurePlane[] = [0.2, 0.5].map((share) => ({ point: [ankle[0], floor + share * (ankle[1] - floor), ankle[2]], normal: [0, 1, 0] }));
    return { between: [low!, high!], read: "breadth", at: "greatest" };
  },
  /** The least girth of the shank lies over the ankle bones. */
  ankleCircumference: (stance: IHumanMeasureStance): IHumanMeasureRange =>
    ({ between: between(stance, ["LowerLeg", "Foot"], [0.5, 1], true), read: "girth", at: "least" }),
} as const;
