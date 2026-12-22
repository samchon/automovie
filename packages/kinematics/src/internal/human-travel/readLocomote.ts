import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanStep as Step,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { placeLevel } from "../human-gait/placeLevel";
import type { IStanceMeasure } from "../human-support/IStanceMeasure";
import { motionFailure } from "../motion/motionFailure";
import type { ITravelRequest } from "./ITravelRequest";

type Route = ITravelRequest["part"]["props"];

// The body's preferred walk (Alexander 1984; PMID 21653821), and the run and the
// duty factors of running (Alexander 1984; Novacheck 1998).
const WALK: number = 0.25;
const RUN: number = 1.3;
const SLOWEST_RUN: number = 0.6;

const PLAYED: ReadonlySet<Step.LocomoteMode> = new Set(["walk", "run", "backpedal", "shuffle"]);

/** A locomotion as the route that it walks. */
interface ILocomoteRoute {
  part: ITravelRequest["part"];

  /** Whether the pace is only the fastest that a medium allows. */
  fastest: boolean;
}

/**
 * Read a locomotion as a route, so both share one gait law.
 *
 * @param seconds The window that the locomotion fills; its own time when absent.
 */
export function readLocomote(
  { props }: Extract<IHumanAction.Part, { type: "stepLocomote" }>, { entry: { root }, body: { hipHeight } }: IStanceMeasure,
  seconds?: number,
): IAutoMovieResult<ILocomoteRoute, Registry.IRelative<string>, null> {
  const { mode, straight, medium = [], speed, facing, face } = props;
  function refuse(field: string, reason: string): IAutoMovieResult.IFailure<null, Registry.IRelative<string>> {
    return motionFailure("motion.travel", "service", field, "a walk, a run or side steps between rests", reason, ["props", field]);
  }
  if (!PLAYED.has(mode)) return refuse("mode", "No gait law plays this way of moving.");
  for (const field of ["cycles", "lead", "ground", "load", "profile", "entrain"] as const)
    if (props[field] !== undefined) return refuse(field, "No gait law reads it.");
  if (props.entry === "moving" || props.stop === "moving")
    return refuse(props.entry === "moving" ? "entry" : "stop", "A route starts and ends at rest.");
  if (props.turn !== undefined && props.turn !== "step") return refuse("turn", "A corner is turned in steps.");
  if (straight && straight.distance === undefined) return refuse("straight", "The line has no length.");
  if (medium.some((one: Step.IMedium): boolean => one.type !== "water" && one.type !== "sand"))
    return refuse("medium", "Only water and sand have a measured drag.");

  const places: readonly IAutoMovieVector3[] = straight
    ? [placeLevel(root.position, root.heading + straight.azimuth, { x: 0, y: 0, z: straight.distance! }).position] : props.path ?? [];
  const fixed: Route["facing"] = facing === "path" ? undefined : facing;
  const heading: Route["arrivalFacing"] = typeof fixed === "object" && fixed.type === "yaw" ? fixed : undefined;
  // Who moves backward or sideways keeps the entered heading.
  const across: boolean = mode === "backpedal" || mode === "shuffle";
  if (!places.length && !heading && face === undefined) return refuse("path", "The body has neither a way nor a turn.");

  let pace: Route["pace"] = speed === undefined ? undefined : { speed, hipHeight };
  if (mode === "run") {
    const distance: number = places.reduce((sum: number, to: IAutoMovieVector3, k: number): number =>
      sum + V.horizontalDistance(places[k - 1] ?? root.position, to), 0);
    const mean: number | undefined = speed ?? (seconds === undefined ? undefined : distance / seconds);
    const froude: number = mean === undefined ? RUN : Math.max(SLOWEST_RUN, mean ** 2 / (Gravity.STANDARD * hipHeight));
    pace = { froude, duty: froude >= RUN ? 0.35 : 0.4 };
  } else if (medium.length && speed === undefined) {
    // Wading (Barela et al. 2006, Journal of Biomechanics 39:686) and walking on
    // sand (Lejeune et al. 1998, Journal of Experimental Biology 201:2071) slow the
    // preferred walk with the depth over the leg.
    const slowed: number = medium.reduce((share: number, one: Step.IMedium): number =>
      one.type === "water" ? share / (1 + 2.5 * one.depth / hipHeight)
        : one.type === "sand" ? share / (1 + 2 * one.depth / hipHeight) : share, 1);
    pace = { froude: WALK * slowed ** 2 };
  }
  function at(position: IAutoMovieVector3): Extract<IAutoMovieMotionFrameTarget, { type: "world" }> {
    return { type: "world", transform: { position, rotation: Q.identity() } };
  }
  const { start, end, within, stride, armSwing, elbows } = props;
  return { success: true, value: { fastest: medium.length > 0, part: { type: "travel", props: {
    start, end, target: at(places.at(-1) ?? root.position), via: places.slice(0, -1).map(at),
    arrivalFacing: face !== undefined ? { type: "yaw", yaw: face } : heading ?? (across ? "entry" : "path"),
    facing: fixed ?? (across ? "entry" : undefined), pace, within, stride, armSwing, elbows,
  } } } };
}
