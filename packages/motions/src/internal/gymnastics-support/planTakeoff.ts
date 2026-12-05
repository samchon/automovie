import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanGymnasticsTakeoff,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3,
} from "@automovie/interface";

import { planJump } from "../jump/planJump";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareGymnasticsLaunch } from "./prepareGymnasticsLaunch";
import { model as gymnasticsFlightModel } from "../airborne-motion/gymnastics-flight/model";
import { PASSES as GYMNASTICS_TAKEOFF_DATA_PASSES } from "./gymnastics-takeoff-data/PASSES";

/**
 * Plan a take-off at the velocity a law asks for.
 * Parameter context: The action's context.
 * Parameter aim: The launch velocity asked, m/s, given the take-off centre, world
 * metres; its vertical part positive.
 * Parameter foot: The optional authored support foot for the push-off.
 * Returns: The take-off.
 * When the velocity asked does not rise, or the jump
 * refuses its push-off.
 */
export function planTakeoff(
  context: IAutoMovieMotionHumanActionContext<object>,
  aim: (centre: IAutoMovieVector3) => IAutoMovieVector3,
  foot?: AutoMovieHumanSide,
): IAutoMovieMotionHumanGymnasticsTakeoff.ITakeoff {
  const model: IAutoMovieResolveCenterOfMass.IModel = gymnasticsFlightModel(
    context.body,
  );
  const launch: ReturnType<typeof prepareGymnasticsLaunch> =
    prepareGymnasticsLaunch(context.body, model);
  const root: IAutoMovieVector3 = context.entry.posture.root;

  // The first aim reads a centre over the root at the share of the stature
  // a standing centre of mass is at (about 0.55, a first guess the passes
  // replace with the plan's own centre).
  const first: IAutoMovieVector3 = aim({
    x: root.x,
    y: root.y + 0.55 * context.body.measure.stature,
    z: root.z,
  });
  function apexOf(velocity: IAutoMovieVector3): number {
    if (velocity.y <= 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "launch",
        value: velocity.y,
        reason: `a take-off rises, and the launch asked climbs at ${velocity.y.toFixed(2)} m/s`,
        fix: "aim the flight higher",
      });
    return (velocity.y * velocity.y) / (2 * AutoMovieEngineGravity.STANDARD);
  }
  let apex: number = apexOf(first);
  const guess: number = (2 * first.y) / AutoMovieEngineGravity.STANDARD;
  let to: IAutoMovieVector3 = {
    x: root.x + first.x * guess,
    y: 0,
    z: root.z + first.z * guess,
  };
  function at(plan: IAutoMovieMotionHumanActionPlan, event: string): number {
    return (
      (plan.events.find((e: IAutoMovieMotionEvent): boolean => e.name === event)
        ?.time ?? 0)
    );
  }

  let taken: IAutoMovieMotionHumanGymnasticsTakeoff.ITakeoff | undefined;
  for (let pass: number = 0; pass <= GYMNASTICS_TAKEOFF_DATA_PASSES; pass++) {
    const plan: IAutoMovieMotionHumanActionPlan = planJump(
      {
        ...context,
        params: { to, apex },
      },
      foot,
    );
    const time: number = at(plan, "takeoff");
    const read: IOfRead = launch(plan, time);
    taken = { plan, end: time, ...read };
    if (pass === GYMNASTICS_TAKEOFF_DATA_PASSES) break;

    // Correct the landing place by what the horizontal launch still
    // misses, over the jump's own flight time.
    const asked: IAutoMovieVector3 = aim(read.centre);
    const flight: number = at(plan, "touchdown") - time;
    to = {
      x: to.x + (asked.x - read.velocity.x) * flight,
      y: 0,
      z: to.z + (asked.z - read.velocity.z) * flight,
    };
    apex = apexOf(asked);
  }
  return taken!;
}

/**
 * The record of `IOfRead`'s site.
 */
type IOfRead = { centre: IAutoMovieVector3; velocity: IAutoMovieVector3 };
