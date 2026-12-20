import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanWardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A jacket laid on the collar is worn, and each arm then passes its sleeve's
 * opening and comes through.
 */
export function jacketFeatures(): readonly IMotionFeatureCase[] {
  return [sleevesIn()];
}

/** The first half of the gallery's wardrobe change. */
function sleevesIn(): IMotionFeatureCase {
  const jacket = requireArchetypeFixture(
    AutoMovieArchetypeStageJacket.create({
      id: "jacket",
      width: 0.39,
      depth: 0.3,
      sleeveWidth: 0.19,
      sleeveLength: 0.04,
      length: 0.48,
      zipTravel: 0.15,
    }),
  );
  const at = (action: string, event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action,
  });
  return {
    name: "handling-jacket-sleeves-in",
    performers: [{ subject: "a", body: "m-average" }],
    props: [
      AutoMovieMotionHumanObject.prop("jacket", jacket, {
        at: { x: 0, y: 1.06, z: 0.24 },
        yaw: 0,
      }),
    ],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold: 0.3 },
      })
      .play({
        name: "pickUp",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: { prop: "jacket", handle: "hold", hand: "left", lift: 0.02 },
      })
      .play({
        name: "jacketOn",
        template: AutoMovieMotionHumanWardrobe.jacketOn,
        params: { prop: "jacket", hand: "left" },
      })
      .play({
        name: "right",
        template: AutoMovieMotionHumanWardrobe.thread,
        params: { kind: "sleeveIn", prop: "jacket", side: "right" },
      })
      .play({
        name: "left",
        template: AutoMovieMotionHumanWardrobe.thread,
        params: { kind: "sleeveIn", prop: "jacket", side: "left" },
      }).node,
    promises: [
      {
        type: "order",
        instants: [
          at("jacketOn", "jacketWorn"),
          at("right", "sleeveOpening"),
          at("right", "sleeveClear"),
          at("left", "sleeveOpening"),
          at("left", "sleeveClear"),
        ],
      },
      ...(["right", "left"] as const).map((side) => ({
        type: "travel" as const,
        point: {
          type: "joint" as const,
          subject: "a",
          bone: `${side}Hand` as const,
        },
        from: at(side, "sleeveOpening"),
        to: at(side, "sleeveClear"),
        measure: "distance" as const,
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      })),
    ],
  };
}
