import type { IAutoMovieEnginePerformShotGateContext } from "@automovie/interface";
import { IAutoMovieActionCall } from "@automovie/interface";
import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";
import { describeInvalidValue } from "../../validation/internal/describeInvalidValue";

/*
 * Check an action's actor field and that every actor is staged.
 */
export function gateActors(
  context: IAutoMovieEnginePerformShotGateContext,
  action: IAutoMovieActionCall,
  actors: readonly string[],
  path: string,
): void {
  if (typeof action.actor !== "string") {
    if (action.actor.length === 0)
      context.out.push(
        "type",
        `${path}.actor`,
        "an action actor list must name at least one staged scene node or camera",
        action.actor,
      );
    const seen: Set<string> = new Set();
    action.actor.forEach((actor: string, slot: number): void => {
      if (seen.has(actor))
        context.out.push(
          "type",
          `${path}.actor[${slot}]`,
          `actor "${describeInvalidValue(actor)}" is duplicated in this action's actor list`,
          actor,
        );
      seen.add(actor);
    });
  }
  for (const actor of actors) {
    const isNode: boolean = context.nodeIds.has(actor);
    const isCamera: boolean = context.cameraIds.has(actor);
    if (!isNode && !isCamera)
      context.out.push(
        "type",
        `${path}.actor`,
        `actor "${describeInvalidValue(actor)}" must be a staged scene node or camera`,
        actor,
      );
    else if (action.verb !== "frame" && isCamera)
      context.out.push(
        "type",
        `${path}.actor`,
        `${AutoMovieEngineText.withArticle(action.verb)} action's actor must be a staged scene node, but "${describeInvalidValue(actor)}" is a camera`,
        actor,
      );
  }
}
