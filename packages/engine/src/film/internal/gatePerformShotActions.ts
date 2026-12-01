import type {
  IAutoMovieEnginePerformShotActionPlan,
  IAutoMovieEnginePerformShotGateContext,
} from "@automovie/interface";
import { IAutoMovieActionCall, IAutoMovieVector3 } from "@automovie/interface";
import { describeInvalidValue } from "../../validation/internal/describeInvalidValue";
import { AutoMovieEngineGate } from "../AutoMovieEngineGate";
import { AutoMovieEngineShot } from "../AutoMovieEngineShot";
import { gateActors } from "./gateActors";
import { gateTiming } from "./gateTiming";
import { performShotActors } from "./performShotActors";
import { validatePerformShotFraming } from "./validatePerformShotFraming";

/**
 * Gate every action of a beat's performance against the staged world and sort
 * the list into the plan the later stages of `performShot` read.
 *
 * Each action, at `<base>[i]`, is checked for:
 *
 * - Its actor: an id or a non-empty list of distinct ids, each a staged node or
 *   camera, and a camera only for a `frame` action;
 * - Its timing: a start inside `[0, duration]`, a positive duration or
 *   `"auto"`, a span inside the shot, an `"auto"` span that is not empty
 *   because it starts at the shot's end, and a positive integer `repeat`.
 *
 * A `frame` action must also state a usable framing and move, name exactly
 * one staged camera, and frame a subject that resolves. Only a follow move
 * admits nonnegative aim lookahead seconds. Ordinary focus and focal length
 * are gated as lens intents. Timed focus pulls resolve after object motion is
 * available. The first camera a `frame` action names becomes the live camera,
 * and a second camera is refused, because a take has one live camera. Every
 * other action joins the stage list and is gated by
 * {@link gatePerformShotStageAction}. Violations go into the context's
 * collector; the plan can still contain actions with violations. performShot
 * consumes it only after the collector is clean.
 *
 * @param context The shot's staged tables and collector.
 * @param actions The performing action list, the revise pass's when present.
 * @returns The plan: live camera, stage list and its paths, and the jobs.
 */
export function gatePerformShotActions(
  context: IAutoMovieEnginePerformShotGateContext,
  actions: readonly IAutoMovieActionCall[],
): IAutoMovieEnginePerformShotActionPlan {
  const plan: IAutoMovieEnginePerformShotActionPlan = {
    liveCamera: null,
    stageActions: [],
    stageActionPaths: [],
    frames: [],
    launches: [],
    attachments: [],
  };
  actions.forEach((action: IAutoMovieActionCall, index: number): void => {
    const path: string = `${context.base}[${index}]`;
    const actors: string[] = performShotActors(action);
    gateActors(context, action, actors, path);
    gateTiming(context, action, path);
    if (action.verb !== "frame") {
      plan.stageActions.push(action);
      plan.stageActionPaths.push(`${path}.region`);
      AutoMovieEngineGate.gatePerformShotStageAction(context, plan, action, actors, index);
      return;
    }
    validatePerformShotFraming(context.out, path, action.framing, action.move);
    if (action.lookahead !== undefined) {
      if (action.move !== "follow")
        context.out.push(
          "type",
          `${path}.lookahead`,
          'camera aim lookahead requires a "follow" move',
          action.lookahead,
        );
      else if (action.lookahead < 0)
        context.out.push(
          "range",
          `${path}.lookahead`,
          `camera aim lookahead must be nonnegative seconds, but was ${describeInvalidValue(action.lookahead)}`,
          action.lookahead,
        );
    }
    const subject: IAutoMovieVector3 | null = AutoMovieEngineShot.resolvePerformShotTarget(
      context,
      {
        target: action.on,
        path: `${path}.on`,
        label: "frame target",
        subject: "a frame subject",
        seconds: 0,
        formationsFramed: true,
      },
    );
    // A timed pull resolves its lens subjects after motion is compiled.
    if (action.focus !== undefined && action.focusPull === undefined)
      AutoMovieEngineShot.resolvePerformShotTarget(context, {
        target: action.focus,
        path: `${path}.focus`,
        label: "focus target",
        subject: "a focus subject",
        seconds: 0,
        formationsFramed: true,
      });
    if (action.focalLength !== undefined && action.focalLength <= 0)
      context.out.push(
        "range",
        `${path}.focalLength`,
        `a focal length must be > 0 mm, but was ${describeInvalidValue(action.focalLength)}`,
        action.focalLength,
      );
    if (action.fNumber !== undefined && action.fNumber <= 0)
      context.out.push(
        "range",
        `${path}.fNumber`,
        `a lens stop must be an f-number > 0, but was ${describeInvalidValue(action.fNumber)}`,
        action.fNumber,
      );
    if (typeof action.actor !== "string")
      context.out.push(
        "type",
        `${path}.actor`,
        `a frame action must name exactly one staged camera, not an actor list`,
        action.actor,
      );
    else if (!context.cameraIds.has(action.actor))
      context.out.push(
        "type",
        `${path}.actor`,
        `a frame action's actor must be a staged camera, but "${action.actor}" is not`,
        action.actor,
      );
    else if (plan.liveCamera === null) plan.liveCamera = action.actor;
    else if (plan.liveCamera !== action.actor)
      context.out.push(
        "type",
        `${path}.actor`,
        `one live camera per shot, "${plan.liveCamera}" already frames it`,
        action.actor,
      );
    if (subject !== null) plan.frames.push({ action, index });
  });
  return plan;
}
