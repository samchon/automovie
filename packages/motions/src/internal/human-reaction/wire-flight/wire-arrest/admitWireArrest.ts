import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieMotionHumanWireFlight } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import type { IWireArrestAdmission } from "./IWireArrestAdmission";

/**
 * Admit an arrested fall: the body drops freely `drop` metres, then the wire
 * stops it by `stop` above the floor within the room left, no harder than its
 * deceleration bound (twice gravity by default).
 * Parameter params: The drop and the stop, metres.
 * Parameter top: The body's root height at the start, metres.
 * Parameter bound: The wire's deceleration bound, m/s².
 * Parameter lower: The lowering's seconds.
 * Returns: The speed, the room and the needed deceleration.
 * When a value is not positive, no room is left, or
 * the stop needs more than the bound.
 */
export function admitWireArrest(
  params: Pick<IAutoMovieMotionHumanWireFlight.IArrest, "drop" | "stop">,
  top: number,
  bound: number,
  lower: number,
): IWireArrestAdmission {
  const g: number = AutoMovieEngineGravity.STANDARD;
  const checks: readonly (readonly [string, number, boolean])[] = [
    ["drop", params.drop, params.drop > 0],
    ["stop", params.stop, params.stop >= 0],
    ["duration", lower, lower > 0],
    ["deceleration", bound, bound > 0],
  ];
  for (const [axis, value, ok] of checks)
    if (!ok)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis,
        value,
        reason: `an arrested fall's ${axis} is a positive value`,
        fix: `give a positive ${axis}`,
      });
  const room: number = top - params.drop - params.stop;
  if (room <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stop",
      value: params.stop,
      feasible: {
        kind: "range",
        unit: "m",
        minimum: 0,
        maximum: Math.max(0, top - params.drop),
      },
      reason: `the body hangs ${top.toFixed(2)} m up; after the ${params.drop.toFixed(2)} m drop no room is left above the stop`,
      fix: "drop less, stop lower, or raise the body first",
    });
  const speed: number = Math.sqrt(2 * g * params.drop);
  const needed: number = (speed * speed) / (2 * room);
  if (needed > bound)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "deceleration",
      value: needed,
      feasible: { kind: "range", unit: "m/s²", minimum: 0, maximum: bound },
      reason: `stopping at ${params.stop.toFixed(2)} m needs ${needed.toFixed(1)} m/s², beyond the wire's ${bound.toFixed(1)}`,
      fix: "drop less, stop lower, or allow a harder stop",
    });
  return { speed, room, needed };
}
