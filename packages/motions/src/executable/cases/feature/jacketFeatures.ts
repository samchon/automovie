import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";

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
    location: { file: "packages/motions/src/executable/cases/feature/jacketFeatures.ts", line: 41, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props: [
      AutoMovieMotionHumanObject.prop({
        id: "jacket",
        location: { file: "packages/motions/src/executable/cases/feature/jacketFeatures.ts", line: 46, column: 9 },
        subject: jacket,
        frame: { position: { x: 0, y: 1.06, z: 0.24 }, rotation: AutoMovieGeometryQuaternion.identity() },
      }),
    ],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "stand",
        location: { file: "packages/motions/src/executable/cases/feature/jacketFeatures.ts", line: 54, column: 9 },
        ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
      })
      .play({
        id: "pickUp",
        location: { file: "packages/motions/src/executable/cases/feature/jacketFeatures.ts", line: 59, column: 9 },
        ...AutoMovieMotionHumanHandling.pickUp({ prop: "jacket", handle: "hold", hand: "left", lift: 0.02 }),
      })
      .play({
        id: "jacketOn",
        location: { file: "packages/motions/src/executable/cases/feature/jacketFeatures.ts", line: 64, column: 9 },
        ...AutoMovieMotionHumanWardrobe.jacketOn({ prop: "jacket", hand: "left" }),
      })
      .play({
        id: "right",
        location: { file: "packages/motions/src/executable/cases/feature/jacketFeatures.ts", line: 69, column: 9 },
        ...AutoMovieMotionHumanWardrobe.thread({ kind: "sleeveIn", prop: "jacket", side: "right" }),
      })
      .play({
        id: "left",
        location: { file: "packages/motions/src/executable/cases/feature/jacketFeatures.ts", line: 74, column: 9 },
        ...AutoMovieMotionHumanWardrobe.thread({ kind: "sleeveIn", prop: "jacket", side: "left" }),
      }),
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
