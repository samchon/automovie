import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

import { bothArms, bothKnees, hanging, overhead, rangeShare, turned } from "./exerciseShapes";
import type { IExerciseMove } from "./IExerciseMove";
import { weightPlace } from "./weightPlace";
import { BAR_AT_THIGHS, BAR_ON_SHOULDERS, BAR_OVER_FEET } from "./weightPlaces";

type Shape = IAutoMovieMotionHumanPose.IBodyShape;

/**
 * One lift of a weight from the floor to the shoulders or overhead, by the positions at
 * which its taught phases end.
 */
export interface IFloorLift {
  /** Before the lift, the weight on the floor. */
  readonly start: Shape;

  /** The end of the first pull: the knees straight, the trunk as it was. */
  readonly pulled: Shape;

  /** The end of the transition: the knees bent again under the weight. */
  readonly power: Shape;

  /** The end of the second pull: hips, knees and ankles straight, the shoulders shrugged. */
  readonly extended: Shape;

  /** The feet land under the weight. */
  readonly received: Shape;

  /** The lowest position in which it is caught. */
  readonly caught: Shape;

  /** Stood up with the weight. */
  readonly stood: Shape;

  /** Passed on the way down, the weight at the thighs. */
  readonly lowered: Shape;

  /** The weight's places while it hangs from the arms and once it is caught. */
  readonly weight: {
    readonly pulled: IExerciseMove.Place;
    readonly power: IExerciseMove.Place;
    readonly caught: IExerciseMove.Place;
  };
}

/** The palms on the bar face the body while it hangs. */
function long(pitch: number, spread: number): Shape["joints"] {
  return { ...hanging(pitch, spread), ...turned(-0.5, 0) };
}

/** Everything a pull has in common, for the arms' spread on the bar. */
function pull(pitch: number, knee: number, spread: number): Omit<IFloorLift, "received" | "caught" | "stood" | "weight"> {
  return {
    start: { pitch, joints: { ...bothKnees(knee), ...long(pitch, spread) } },
    pulled: { pitch, joints: { ...bothKnees(20), ...long(pitch, spread) } },
    power: { pitch: 20, joints: { ...bothKnees(45), ...long(20, spread) } },
    extended: {
      pitch: -5,
      joints: {
        ...bothKnees(0), ...long(0, spread),
        leftShoulder: { abduction: rangeShare(0.8) }, rightShoulder: { abduction: rangeShare(0.8) },
        leftFoot: { flexion: rangeShare(-0.75) }, rightFoot: { flexion: rangeShare(-0.75) },
      },
    },
    lowered: { pitch: 15, joints: { ...bothKnees(25), ...long(15, spread) } },
  };
}

/** A bar on the front of the shoulders, the upper arms level under it. */
const RACKED = bothArms({ flexion: 85, abduction: 10 }, rangeShare(0.93));

/** The sideways reach of a snatch's wide grip, degrees. */
const WIDE = 35;

/**
 * A bar held as wide as a snatch. The arms slant to it, so it hangs and stands nearer to
 * the shoulders than from a narrow grip: by the cosine of their slant.
 */
const WIDE_SHARE = 0.8;

function wide(share: number, ahead: "thighs" | "feet" | "shoulders"): IExerciseMove.Place {
  const shoulder = { type: "place", name: "shoulder", side: "left" } as const;
  return weightPlace({
    up: { from: shoulder, shares: { upperArm: share, forearm: share, hand: share * 0.4 } },
    ahead: ahead === "shoulders" ? { from: shoulder }
      : ahead === "feet" ? { from: { type: "site", site: "footTopLeft" } }
      : { from: { type: "site", site: "thighFrontLeft" }, shares: { handBreadth: 0.2 } },
    palms: share < 0 ? { x: 0, y: 0, z: -1 } : { x: 0, y: 0.7, z: 0.7 },
  });
}

/**
 * The two lifts of weightlifting, by the phases the National Strength and Conditioning
 * Association teaches: first pull, transition, second pull, catch and recovery, then down
 * over the thighs.
 *
 * The start is the mean one of experienced lifters with the bar over the ball of the foot:
 * a trunk of 69.0 and a knee of 68.63 degrees (Edington et al. 2018, Sports 6(3):90, table
 * 2, far bar). The clean is caught in a quarter squat, as taught. The other degrees are
 * authored form.
 *
 * @see https://www.nsca.com/education/articles/kinetic-select/power-clean/
 * @see https://www.nsca.com/education/articles/kinetic-select/power-snatch/
 */
export const FLOOR_LIFTS = {
  powerClean: {
    ...pull(69, 69, 5),
    received: { pitch: 5, joints: { ...bothKnees(20), ...RACKED } },
    caught: { pitch: 10, joints: { ...bothKnees(50), ...RACKED } },
    stood: { pitch: 0, joints: { ...bothKnees(0), ...RACKED } },
    weight: { pulled: BAR_OVER_FEET, power: BAR_AT_THIGHS, caught: BAR_ON_SHOULDERS },
  },
  /** Received on straight arms and taken down into a full squat. */
  snatch: {
    ...pull(69, 69, WIDE),
    received: { pitch: 10, joints: { ...bothKnees(40), ...overhead(0, WIDE) } },
    caught: { pitch: 25, joints: { ...bothKnees(115), ...overhead(0, WIDE) } },
    stood: { pitch: 0, joints: { ...bothKnees(0), ...overhead(0, WIDE) } },
    weight: {
      pulled: wide(-WIDE_SHARE, "feet"), power: wide(-WIDE_SHARE, "thighs"),
      caught: wide(WIDE_SHARE, "shoulders"),
    },
  },
} as const satisfies Readonly<Record<string, IFloorLift>>;
