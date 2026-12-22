import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanTravelLoad,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IGaitManner } from "../human-gait/IGaitManner";
import { motionFailure } from "../motion/motionFailure";
import type { ITravelCarriage } from "./ITravelCarriage";
import type { ITravelRequest } from "./ITravelRequest";

// The body's preferred walk (Alexander 1984; PMID 21653821), and the share of a
// step that a walk's foot swings, by the gait's contract.
const FROUDE: number = 0.25;
const SWING: number = 0.8;

// By the contracts of the gait: the shoulder's swing, the least clearance of a
// swinging sole and the step width in hip heights.
const SHOULDER: number = 15;
const CLEARANCE: number = 0.015;
const WIDTH: number = 0.1;

/** A gait with the numbers that its plan and its poses read. */
interface ITravelGait {
  gait: IGaitManner;
  carriage: ITravelCarriage;
  runs: boolean;

  /** Metres that a foot rises, and that the foot of a stiff leg does. */
  lift: number;
  stiff: number;

  /** The sole's pitch as it lands, degrees, the toes up. */
  landing?: number;
}

/**
 * Read the gait of a route, a style field by field over its pace.
 *
 * A mood fills only what the route leaves open: its step frequency where no
 * step, stride or beat is stated, and its step width where no width is.
 */
export function resolveTravelGait(
  { part: { props: route }, stance: { body }, mood }: ITravelRequest,
): IAutoMovieResult<ITravelGait, Registry.IRelative<string>, null> {
  const { steps, pace, gait: style = {}, load, armSwing = 1 } = route;
  function refuse(field: string, reason: string): IAutoMovieResult.IFailure<null, Registry.IRelative<string>> {
    return motionFailure("motion.travel", "parameter", field, "one statement of the step", reason, ["props", field]);
  }
  if (steps) {
    for (const field of ["pace", "stride", "station", "cadence"] as const)
      if (route[field] !== undefined) return refuse(field, "It competes with the explicit steps.");
    if ((["froude", "swing", "lift", "unevenness", "limp", "drift", "scatter"] as const).some((field): boolean => style[field] !== undefined))
      return refuse("gait", "The style competes with the explicit steps.");
  }
  const runs: boolean = pace?.duty !== undefined && pace.duty < 0.5;
  const speed: number = style.froude ?? (pace === undefined ? FROUDE
    : "froude" in pace ? pace.froude : pace.speed ** 2 / (Gravity.STANDARD * pace.hipHeight));
  const width: number | undefined = style.width ?? (mood?.stanceWidth === undefined ? undefined : WIDTH * mood.stanceWidth);
  const open: boolean = !steps && route.stride === undefined && route.cadence === undefined;
  const stride: number | undefined = route.stride ?? (open && mood?.cadence !== undefined ? 1 / mood.cadence : undefined);
  const clearance: number = style.toeClearance ?? CLEARANCE;
  const { arms, bob } = style;
  return { success: true, value: {
    runs, stiff: clearance,
    // The clearance is the least that any swing keeps.
    lift: steps?.lift ?? Math.max(clearance, (style.lift ?? 0) * body.hipHeight),
    ...(style.landing !== undefined && { landing: style.landing }),
    gait: {
      froude: speed * (load ? loadedSpeed(load) ** 2 : 1),
      swing: style.swing ?? (pace?.duty !== undefined ? 2 * (1 - pace.duty) : SWING),
      ...(width !== undefined && { width }), ...(stride !== undefined && { stride }),
      ...(style.turn !== undefined && { turn: style.turn }),
      ...(style.unevenness !== undefined && { unevenness: style.unevenness }),
      ...(style.called !== undefined && { called: style.called }),
      ...(style.toeOut !== undefined && { toeOut: style.toeOut }),
      ...(style.drift && { drift: style.drift }), ...(style.scatter && { scatter: style.scatter }),
      ...(style.limp && { limp: style.limp }),...(route.manner && { manner: route.manner }),
    },
    carriage: {
      shoulder: armSwing * (arms?.shoulder ?? (steps && route.armSwing === undefined ? 0 : SHOULDER)),
      flexion: arms?.flexion ?? 0, abduction: (arms?.abduction ?? 0) + (route.elbows ?? 0),
      elbow: arms?.elbow ?? 0, bend: armSwing * (arms?.swing ?? 0), lean: style.lean ?? 0,
      rise: (bob?.mean ?? 0) * body.hipHeight, bob: (bob?.amplitude ?? 0) * body.hipHeight, heels: style.heels ?? 0,
      ...(style.list && { list: style.list }), ...(style.stiff && { stiff: style.stiff }),
    },
  } };
}

/** The speed under a load over the one without: linear between two measured loads, the last beyond them. */
function loadedSpeed({ share, speeds }: IAutoMovieMotionHumanTravelLoad): number {
  const k: number = Math.max(1, speeds.findIndex((one: IAutoMovieMotionHumanTravelLoad.ISpeed): boolean => one.share >= share));
  const heavier: IAutoMovieMotionHumanTravelLoad.ISpeed | undefined = speeds.at(-1)!.share < share ? undefined : speeds[k];
  if (!heavier) return speeds.at(-1)!.speed / speeds[0]!.speed;
  const lighter: IAutoMovieMotionHumanTravelLoad.ISpeed = speeds[k - 1]!;
  const part: number = Math3.clamp((share - lighter.share) / (heavier.share - lighter.share), 0, 1);
  return (lighter.speed + (heavier.speed - lighter.speed) * part) / speeds[0]!.speed;
}
