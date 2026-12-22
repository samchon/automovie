import {
  AutoMovieGeometryCounterRandomOperations as CounterRandom,
  AutoMovieGeometryRandom as Random,
} from "@automovie/geometry";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanSelection } from "../human-selection/IHumanSelection";
import type { IStanceMeasure } from "../human-support/IStanceMeasure";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import { rigSite } from "../performance/retainedRigs";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { ITravelPlan } from "./ITravelPlan";
import type { ITravelRequest } from "./ITravelRequest";
import { planTravel } from "./planTravel";
import { readLocomote } from "./readLocomote";
import { resolveTravelScene } from "./resolveTravelScene";

/** A planned walk with the route that it was read as. */
interface IPreparedTravel {
  route: ITravelRequest["part"];
  travel: ITravelPlan;
}

/**
 * Plan the walk of one performer from the scene that it opens in.
 *
 * @param props.start The film second at which the action starts.
 * @param props.window The action's seconds that the walk fills; the walk's own time when absent.
 * @param props.seed What the variation of the steps is drawn from; even steps when absent.
 */
export function prepareTravel(props: {
  part: ITravelRequest["part"] | Extract<IHumanAction.Part, { type: "stepLocomote" }>;
  performer: string;
  entry: IAutoMovieRigidTransform | undefined;
  start: number;
  window?: { readonly from: number; readonly until: number; readonly passes?: number };
  cues: readonly Reader.ICue[];
  mood?: ITravelRequest["mood"];
  seed?: string;
  call?: IPerformanceCall;
  selection?: IHumanSelection;
}): IAutoMovieResult<IPreparedTravel, Registry.IRelative<string>, null> {
  const { part, performer, entry, start, window, cues, mood, seed, call, selection } = props;
  if (!entry) return motionFailure("motion.travel", "reference", performer, "a resolved entry placement", "The route has no placed origin.");
  if (window && window.until <= window.from)
    return motionFailure("motion.travel", "timing", window.until - window.from, "a window longer than 0 seconds",
      "The walk ends " + (window.from - window.until) + " seconds before it starts.");
  const stance: IStanceMeasure | undefined = call?.stance?.(performer, entry);
  if (!stance) return motionFailure("motion.travel", "reference", performer, "two measured legs and soles",
    "The steps need the legs, the soles and the breadth of the foot.");
  const seconds: number | undefined = window && window.until - window.from;
  const read: ReturnType<typeof readLocomote> = part.type === "travel"
    ? { success: true, value: { part, fastest: false } } : readLocomote(part, stance, seconds);
  if (!read.success) return read;
  const { part: route, fastest } = read.value;
  const opening: number = window?.from ?? 0;
  const resolved: ReturnType<typeof resolveTravelScene> = resolveTravelScene({
    part: route, performer, entry, opens: start + opening, cues, call, selection });
  if (!resolved.success) return resolved;

  function measure(name: keyof IAutoMovieBodyMeasure): number | undefined {
    return call?.facts?.measures.find((item): boolean => item.actor === performer && item.name === name)?.value;
  }
  function sternum(): number | undefined {
    const body: ReturnType<NonNullable<IPerformanceCall["bar"]>> = call?.performerBar?.(performer);
    const site: IAutoMovieRigidTransform | undefined = body?.bones && rigSite(body.rig, body.bones, "sternum");
    return site && Math.max(0, site.position.z);
  }
  function stream(name: string): ReturnType<typeof Random.createRandom> | undefined {
    return seed === undefined ? undefined : Random.createRandom(Random.deriveSeed(seed, name));
  }
  const steps = { period: stream("steps"), length: stream("step length"), width: stream("step width") };
  const drift: ReturnType<typeof stream> = stream("drift");
  const planned: ReturnType<typeof planTravel> = planTravel({
    part: route, stance, seconds, opening, fastest, mood, resolved: resolved.value,
    passes: window?.passes === undefined ? undefined : window.passes - window.from,
    lengths: {
      stature: measure("stature"), upperArm: measure("upperArm"), forearm: measure("forearm"),
      shoulderHalfWidth: measure("shoulderHalfWidth"), upperArmRadius: measure("upperArmRadius"),
      chestBreadth: measure("chestBreadth"), chestDepth: measure("chestDepth"),
      sternum: route.props.gap && sternum(),
    },
    draw: seed === undefined ? undefined : (step, part): number =>
      CounterRandom.drawNormal(steps[part]!.float(2 * step), steps[part]!.float(2 * step + 1))[0],
    wander: drift && ((index: number): number => drift.float(index)),
  });
  return planned.success ? { success: true, value: { route, travel: planned.value } } : planned;
}
