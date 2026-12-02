import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieVector3,
} from "@automovie/interface";
import { WALK_TICK } from "./WALK_TICK";
import { prepareWalkFootSwing } from "./walkFoot";
import type { IWalkFootEnd } from "./walkFoot";
import type { IWalkLocomoteSwingsSwing } from "./walkLocomoteSwings";
import { prepareWalkLocomoteSwingPlace } from "./walkLocomoteSwings";
import { WALK_STEPS_WIDTH } from "./walkSteps";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { WALK_LIFT } from "./WALK_LIFT";

/*
 * Prepare every swing of a plan from the stance reader that owns its endpoints:
 * for each swing the departure, its two predecessors a `WALK_TICK` apart, the
 * arrival and the other foot's stance at mid-swing are read once as the plan is
 * made, and the returned lookup hands back the swing's prepared reader, which
 * evaluates it at any ratio.
 * Parameter body: The plan's fixed body.
 * Parameter gait: The gait's lift, straight leg and landing rule.
 * Parameter at: The stance endpoint reader, in action seconds.
 * Parameter swings: Every swing of the plan, from its step schedule.
 * Parameter closing: Whether a foot's swing landing at a second lands in its
 * closing stance, which it sets down into at rest whatever the gait; none
 * when absent.
 * Parameter stepped: Whether a foot's swing landing at a second is a flight
 * gait's step in place (`walkStepsFootprints`' `walked`), which lifts the
 * foot as a walk does (`walk.LIFT`) and sets it down at rest; none when
 * absent.
 * Returns: The lookup of a scheduled swing's prepared ratio reader.
 */
export function walkSwing(
  body: IAutoMovieMotionHumanBody,
  gait: Pick<
    IAutoMovieMotionHumanWalkGait,
    "lift" | "stiff" | "swing" | "toeClearance" | "width"
  >,
  at: (side: AutoMovieHumanSide, t: number) => IWalkFootEnd,
  swings: readonly IWalkLocomoteSwingsSwing[],
  closing: (side: AutoMovieHumanSide, on: number) => boolean = (): boolean =>
    false,
  stepped: (side: AutoMovieHumanSide, on: number) => boolean = (): boolean =>
    false,
): (side: AutoMovieHumanSide, swing: Swing) => ReadSwing {
  const left: (swing: Swing) => ReadSwing = prepareSide(
    body,
    gait,
    at,
    closing,
    stepped,
    "left",
  );
  const right: (swing: Swing) => ReadSwing = prepareSide(
    body,
    gait,
    at,
    closing,
    stepped,
    "right",
  );
  const scheduled: readonly IScheduled[] = swings.map(
    (swing: IWalkLocomoteSwingsSwing): IScheduled => ({
      on: swing.on,
      read: (swing.side === "left" ? left : right)(swing),
    }),
  );
  const placeLeft: (off: number) => number = prepareWalkLocomoteSwingPlace(
    swings,
    "left",
  );
  const placeRight: (off: number) => number = prepareWalkLocomoteSwingPlace(
    swings,
    "right",
  );
  return (side: AutoMovieHumanSide, swing: Swing): ReadSwing => {
    const found: IScheduled | undefined =
      scheduled[(side === "left" ? placeLeft : placeRight)(swing.off)];
    if (found === undefined || found.on !== swing.on)
      throw new Error(
        `walkSwing: the ${side} swing from ${swing.off} s to ${swing.on} s is not one of the plan's scheduled swings.`,
      );
    return found.read;
  };
}

/*
 * A scheduled swing: its heel strike, action seconds, and its reader.
 */
interface IScheduled {
  on: number;
  read: ReadSwing;
}

/*
 * Swing endpoints in action seconds.
 */
type Swing = Pick<
  NonNullable<IAutoMovieMotionHumanWalkFoot.IScheduled["swing"]>,
  "off" | "on"
>;

/*
 * A swing evaluated at its normalized time from toe-off to heel strike.
 */
type ReadSwing = (ratio: number) => IAutoMovieMotionHumanWalkFoot.IFoot;

/*
 * Prepare a foot's swings from their endpoints.
 * Parameter body: The plan's fixed body.
 * Parameter gait: The gait's lift, straight leg and landing rule.
 * Parameter at: The stance endpoint reader, in action seconds.
 * Parameter closing: Whether a swing landing at a second lands in its foot's
 * closing stance.
 * Parameter stepped: Whether a swing landing at a second is a flight gait's step
 * in place.
 * Parameter side: The swinging foot.
 * Returns: The stage of a swing's toe-off and heel strike, which returns its
 * ratio reader.
 */
function prepareSide(
  body: IAutoMovieMotionHumanBody,
  gait: Pick<
    IAutoMovieMotionHumanWalkGait,
    "lift" | "stiff" | "swing" | "toeClearance" | "width"
  >,
  at: (side: AutoMovieHumanSide, t: number) => IWalkFootEnd,
  closing: (side: AutoMovieHumanSide, on: number) => boolean,
  stepped: (side: AutoMovieHumanSide, on: number) => boolean,
  side: AutoMovieHumanSide,
): (swing: Swing) => ReadSwing {
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const passing: Passing = preparePassing(
    side,
    (gait.width ?? WALK_STEPS_WIDTH) * body.measure.hipHeight,
  );
  const stiff: boolean = gait.stiff === side;
  const impact: boolean = gait.swing <= 1;
  const lower: number = Math.min(gait.lift, WALK_LIFT);
  // The swing departs from the stance's own end, its left limit at the
  // toe-off: the stance's last two readings, a tick and two ticks before,
  // give its rates by a backward difference and its end one tick on. Read
  // at the toe-off itself the foot is already the swing's, which the
  // stance's rule no longer holds (a sprint's settled foot there stood
  // 4.8 degrees and 12.6 mm off its stance a tick before), and the rates
  // read across that seam carried the swing's foot past upright and its
  // ankle away behind the running hip.
  return (swing: Swing): ReadSwing => {
    const before: IWalkFootEnd = at(side, swing.off - WALK_TICK);
    const earlier: IWalkFootEnd = at(side, swing.off - 2 * WALK_TICK);
    const moved: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      before.ankle,
      earlier.ankle,
    );
    const from: IWalkFootEnd = {
      ankle: AutoMovieEngineVector3.add(before.ankle, moved),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(
            before.rotation,
            AutoMovieEngineQuaternion.inverse(earlier.rotation),
          ),
          before.rotation,
        ),
      ),
      toes: 2 * before.toes - earlier.toes,
    };
    const to: IWalkFootEnd = at(side, swing.on);
    // A flight gait's step in place is a walk's step (`walkStepsFootprints`).
    const walking: boolean = stepped(side, swing.on);
    const bow: IAutoMovieVector3 | undefined = passing(
      from.ankle,
      to.ankle,
      at(other, (swing.off + swing.on) / 2),
    );
    return prepareWalkFootSwing(body, side, {
      from,
      velocity: AutoMovieEngineVector3.scale(moved, 1 / WALK_TICK),
      rates: {
        pitch:
          (humanFootPitch(before.rotation) - humanFootPitch(earlier.rotation)) /
          WALK_TICK,
        toes: (before.toes - earlier.toes) / WALK_TICK,
      },
      to,
      ...(bow === undefined ? {} : { bow }),
      end: swing.on - swing.off,
      lift: walking ? lower : gait.lift,
      ...(gait.toeClearance === undefined
        ? {}
        : { clearance: gait.toeClearance }),
      stiff,
      // A walking foot sets down at rest; a running one strikes moving,
      // except into a closing stance, which lands flat to bear a body coming
      // to stand (`walkFootStance`), at rest from its high lift.
      settles: impact || walking || closing(side, swing.on),
      impact,
    });
  };
}

/* A swing's bow, from its ankles and the stance foot it passes. */
type Passing = (
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  stance: IWalkFootEnd,
) => IAutoMovieVector3 | undefined;

/*
 * Prepare how far a swing bows out from the stance foot it passes: on a curve
 * the straight chord between a foot's footprints cuts in toward the other foot, so
 * where it passes the stance foot it is brought out to the nearer of the two
 * widths the footprints themselves stood beside it at, and to no less than the
 * gait's step width, which a tight curve's footprints may close below. A
 * straight walk's chord keeps its width and does not bow.
 * Parameter side: The swinging foot.
 * Parameter width: The gait's step width, metres.
 * Returns: The reader, from its departing and landing ankles, world metres, and
 * the other foot's stance as the swing passes it, of the bow's amplitude on the
 * swing's raised-cosine profile, horizontal world metres, or undefined when the
 * chord keeps its width or never passes the stance foot.
 */
function preparePassing(side: AutoMovieHumanSide, width: number): Passing {
  // The swinging foot's own side of the stance foot.
  const sign: number = side === "left" ? 1 : -1;
  return (
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    stance: IWalkFootEnd,
  ): IAutoMovieVector3 | undefined => {
    const r: number = (humanFootHeading(stance.rotation) * Math.PI) / 180;
    const sine: number = Math.sin(r);
    const cosine: number = Math.cos(r);
    const out: IAutoMovieVector3 = {
      x: sign * cosine,
      y: 0,
      z: -sign * sine,
    };
    const { ankle } = stance;
    const a0: number = (from.x - ankle.x) * sine + (from.z - ankle.z) * cosine;
    const a1: number = (to.x - ankle.x) * sine + (to.z - ankle.z) * cosine;
    if (a0 >= 0 || a1 <= 0) return undefined;
    const u: number = -a0 / (a1 - a0);
    const d0: number = (from.x - ankle.x) * out.x + (from.z - ankle.z) * out.z;
    const d1: number = (to.x - ankle.x) * out.x + (to.z - ankle.z) * out.z;
    const short: number =
      Math.max(Math.min(d0, d1), width) - (d0 + (d1 - d0) * u);
    if (short <= 0) return undefined;
    // The swing lays the bow on its lift's raised-cosine profile over the
    // chord's progress (`walkFoot.prepareSwing`), so it is scaled to reach the
    // shortfall at the passing point, kept off the chord's ends.
    const at: number = Math.min(0.75, Math.max(0.25, u));
    return AutoMovieEngineVector3.scale(
      out,
      short / Math.sin(Math.PI * at) ** 2,
    );
  };
}
