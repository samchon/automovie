import { AutoMovieArchetypeFireExtinguisher } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanHeldTool } from "../../../templates/interaction/handling/AutoMovieMotionHumanHeldTool";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A held tool's spring lever is squeezed to its travel by the thumb and let go,
 * the lever's end moving with the joint and coming back.
 */
export function workHeldFeatures(): readonly IMotionFeatureCase[] {
  return [squeezed()];
}

/** An extinguisher taken up by its carrying handle. */
function squeezed(): IMotionFeatureCase {
  const extinguisher = AutoMovieMotionHumanObject.prop(
    "extinguisher",
    AutoMovieArchetypeFireExtinguisher.create(),
    { at: { x: -0.25, y: 0, z: 0.35 }, yaw: 0 },
  );
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "workHeld",
  });
  const lever = {
    type: "site",
    prop: "extinguisher",
    site: "leverTip",
  } as const;
  return {
    name: "handling-work-held-lever",
    performers: [{ subject: "a", body: "m-average" }],
    props: [extinguisher],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "pickUp",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: { prop: "extinguisher", handle: "handle", hand: "right", lift: 0.1 },
      })
      .play({
        name: "workHeld",
        template: AutoMovieMotionHumanHeldTool.workHeld,
        params: {
          tool: "extinguisher",
          side: "right",
          by: { digit: "thumb", site: "leverTip" },
          squeeze: 0.3,
          dwell: 0.5,
          release: 0.3,
        },
      }).node,
    promises: [
      {
        type: "travel",
        point: lever,
        from: at("squeeze"),
        to: at("actuated"),
        measure: "distance",
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      {
        type: "travel",
        point: lever,
        from: at("squeeze"),
        to: { type: "film", bound: "end" },
        measure: "distance",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  };
}
