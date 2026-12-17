import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanClinch,
} from "@automovie/interface";

/** A partner's region under a hand. */
interface IClinchPlace {
  /** The region. */
  region: AutoMovieHumanoidRegion;

  /** How far toward the partner's left, in half shoulder widths. */
  across: number;
}

/**
 * How far each plum hand lies from the nape's middle, in the partner's half
 * shoulder widths (provisional).
 */
const SPREAD: number = 0.35;

/**
 * Name the partner's region each hand takes.
 *
 * - `plum`: both palms on the back of the neck, either side of its middle
 * - `collarSleeve`: the collar on the far side and the sleeve at the elbow
 * - `headlock`: from behind, the far side of the neck and the back of the head,
 *   the rear naked choke's arms
 */
export function clinchPlaces(
  grip: IAutoMovieMotionHumanClinch.Grip,
  collar: AutoMovieHumanSide,
): Record<AutoMovieHumanSide, IClinchPlace> {
  if (grip === "plum")
    return {
      left: { region: "nape", across: -SPREAD },
      right: { region: "nape", across: SPREAD },
    };
  const right: boolean = collar === "right";
  const neck: IClinchPlace = {
    region: right ? "neckLeft" : "neckRight",
    across: 0,
  };
  const other: IClinchPlace = {
    region:
      grip === "headlock" ? "headBack" : right ? "elbowRight" : "elbowLeft",
    across: 0,
  };
  return right ? { right: neck, left: other } : { left: neck, right: other };
}
