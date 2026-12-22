import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { LEG_MOTION } from "./LEG_MOTION";
import { TIME_UNIT } from "./TIME_UNIT";

type Part = IAutoMovieMotionHumanSupport.Part;

/** How low the legs carry the body. */
type Level = "standing" | "oneKnee" | "bothKnees" | "seated";

/** What bears the body, and whether a hand reaches below the knee. */
interface IBearingState {
  parts: ReadonlySet<Part>;
  low: boolean;
}

// Maynard, Stegemerten and Schwab 1948, Methods-Time Measurement: body motions
// and case E of the reach.
const DOWN: Readonly<Record<Level, number>> = { standing: 0, oneKnee: 29, bothKnees: 69.4, seated: 34.7 };
const UP: Readonly<Record<Level, number>> = { standing: 0, oneKnee: 31.9, bothKnees: 76.7, seated: 43.4 };
const BEND: number = 29;
const ARISE: number = 31.9;
const QUARTER: number = 18.6;
const INCH: number = 0.0254;

/**
 * Measure how long a body takes from one set of bearings to the next.
 *
 * The legs, the trunk, each hand and each foot have a measured time of their own.
 * Parts that move together take the longest of them, the principle of the
 * limiting motion.
 *
 * @param props.travels How far each hand and foot moves, metres.
 * @param props.turn Degrees the body turns.
 * @returns Seconds until the last part arrives, or `null` where the body lies
 *   down or gets up from lying, which no body motion of the table measures.
 */
export function measureTransfer(props: {
  from: IBearingState;
  to: IBearingState;
  travels: ReadonlyMap<Part, number>;
  turn: number;
}): number | null {
  const { from, to, travels, turn } = props;
  if (lies(from) !== lies(to)) return null;
  const units: number[] = [lower(level(from), level(to)), QUARTER * Math.abs(turn) / 90];
  if (from.low !== to.low) units.push(to.low ? BEND : ARISE);
  for (const [part, metres] of travels) {
    const inches: number = metres / INCH;
    // The motion of a leg is one time up to 6 inches. Knees and the trunk ride on
    // the body's own motion.
    if (part === "leftHand" || part === "rightHand") units.push(8 + (16.7 - 8) / (20 - 6) * (inches - 6));
    else if (part === "leftFoot" || part === "rightFoot") units.push(LEG_MOTION + 1.2 * Math.max(0, inches - 6));
  }
  return TIME_UNIT * Math.max(...units);
}

function lies({ parts }: IBearingState): boolean {
  return parts.has("back") || parts.has("front");
}

function level({ parts }: IBearingState): Level {
  if (parts.has("seat")) return "seated";
  if (parts.has("leftKnee") && parts.has("rightKnee")) return "bothKnees";
  return parts.has("leftKnee") || parts.has("rightKnee") ? "oneKnee" : "standing";
}

/** Units from one level to another: along the kneel, or through standing. */
function lower(from: Level, to: Level): number {
  if (from === to) return 0;
  if (from === "seated" || to === "seated") return UP[from] + DOWN[to];
  return DOWN[to] > DOWN[from] ? DOWN[to] - DOWN[from] : UP[from] - UP[to];
}
