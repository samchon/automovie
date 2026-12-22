import { AutoMovieArchetypePhone } from "@automovie/archetypes";
import { AutoMoviePerformanceBuilder } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanExpression,
  AutoMovieMotionHumanFace,
  AutoMovieMotionHumanFacial,
  AutoMovieMotionHumanSecondary,
} from "@automovie/motions";

import { adult } from "./adult";

const location: IAutoMovieCompilerLocation = {
  file: "src/examples/livingBeat.ts",
  line: 42,
  column: 1,
};

/** Where the screen is read: before the right half of the chest, face up to the eyes. */
const READING: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "link", link: "chest" },
  axes: "heading",
  x: { shares: { shoulderHalfWidth: -0.5 } },
  y: { metres: -0.05 },
  z: { shares: { forearm: 0.9 } },
  facing: { y: { x: 0, y: 0, z: -1 }, z: { x: 0, y: 1, z: 0 } },
};

/**
 * A person alone waits, reads a message, starts at it and sighs.
 *
 * Breath, blinks and unrest are layers of the performer and go on through every
 * action.
 */
export function livingBeat(): IAutoMovieMotionPerformance {
  const stage = new AutoMoviePerformanceBuilder({ id: "livingBeat", location });
  const phone = stage.prop(
    "phone",
    AutoMovieArchetypePhone.create({ location, model: "iphone16" }, 1),
    { held: { subject: "ana", side: "right", site: "grip" } },
  );
  stage.actor("ana", adult("ana"), {
    seed: "livingBeat",
    layers: [
      AutoMovieMotionHumanSecondary.breath(),
      { type: "eyes", blinkRate: 15, fixationScan: "environment" },
      {
        type: "idle",
        sway: { rate: 6, forward: 0.02, sideways: 0.015 },
        headDrift: { rate: 12, amplitude: 6 },
        allowGazeDrift: 10,
      },
    ],
    actions: AutoMovieMotionHumanChain.subject("ana", location)
      .play(AutoMovieMotionHumanEveryday.stand({ hold: 2 }))
      .play(
        AutoMovieMotionHumanChain.modify(
          AutoMovieMotionHumanFace.checkPhone({
            approach: 0.45,
            hold: 2,
            recover: 0.45,
            hand: "right",
            prop: phone,
            head: 18,
            target: READING,
          }),
          {
            gaze: {
              target: { type: "site", entity: phone, site: "screen" },
              recruit: "eyes",
              start: "start",
              end: "end",
            },
          },
        ),
      )
      .play(
        AutoMovieMotionHumanFacial.surprise(
          AutoMovieMotionHumanFacial.SURPRISE.mild,
        ),
      )
      .play(
        AutoMovieMotionHumanExpression.sigh(
          AutoMovieMotionHumanExpression.SIGHS.weary,
        ),
      ).actions,
  });
  return stage.build();
}
