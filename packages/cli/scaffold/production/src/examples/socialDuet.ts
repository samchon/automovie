import { AutoMoviePerformanceBuilder } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanSecondary,
  AutoMovieMotionHumanSocial,
} from "@automovie/motions";

import { adult } from "./adult";

const location: IAutoMovieCompilerLocation = {
  file: "src/examples/socialDuet.ts",
  line: 31,
  column: 1,
};

const UPRIGHT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * A friend arrives, embraces the one who waits, whispers a word, and the two
 * walk on hand in hand.
 *
 * Each shared act is one `duet`. It starts for both once both have finished
 * what they did before, and names the partner's action for both.
 */
export function socialDuet(): IAutoMovieMotionPerformance {
  const arrived = AutoMovieMotionHumanChain.subject("ana", location).play(
    AutoMovieMotionHumanGait.walk({ to: { x: 0, y: 0, z: 1.85 } }),
  );
  const waiting = AutoMovieMotionHumanChain.subject("ben", location);

  const embraced = AutoMovieMotionHumanChain.duet(
    "hug",
    [arrived, waiting],
    (first, second) =>
      AutoMovieMotionHumanSocial.hug({
        ...AutoMovieMotionHumanSocial.HUGS.warm,
        approach: 0.7,
        withdraw: 0.6,
        first,
        second,
      }),
  );

  const murmur = { approach: 0.8, hold: 1.4, withdraw: 0.6 } as const;
  const [ana, ben] = AutoMovieMotionHumanChain.duet("whisper", embraced, () => [
    AutoMovieMotionHumanSocial.whisper({
      ...murmur,
      partner: "ben",
      ear: "left",
      offset: { position: { x: 0, y: 0.03, z: 0 }, rotation: UPRIGHT },
    }),
    AutoMovieMotionHumanSocial.whisperListen({
      ...murmur,
      toward: { type: "site", entity: "ana", site: "face" },
      angle: 8,
      tilt: { toward: "right", degrees: 8 },
    }),
  ]);

  const together = AutoMovieMotionHumanChain.duet(
    "handInHand",
    [
      ana,
      ben.play(
        AutoMovieMotionHumanGait.walk({
          to: { x: -0.45, y: 0, z: 1.85 },
          face: 0,
        }),
      ),
    ],
    (lead, follow) =>
      AutoMovieMotionHumanSocial.handHoldWalk({
        approach: 0.7,
        hold: 3,
        withdraw: 0.5,
        lead,
        follow,
        route: {
          target: {
            type: "world",
            transform: {
              position: { x: 0, y: 0, z: 4.6 },
              rotation: UPRIGHT,
            },
          },
        },
        side: "right",
        fingers: AutoMovieMotionHumanSocial.HAND_HOLDS.palmToPalm,
      }),
  );

  const stage = new AutoMoviePerformanceBuilder({ id: "socialDuet", location });
  stage.actor("ana", adult("ana"), {
    seed: "socialDuet-ana",
    layers: [AutoMovieMotionHumanSecondary.breath()],
    actions: together[0].actions,
  });
  stage.actor("ben", adult("ben"), {
    at: { x: 0, y: 0, z: 2.4 },
    facing: "ana",
    seed: "socialDuet-ben",
    layers: [AutoMovieMotionHumanSecondary.breath()],
    actions: together[1].actions,
  });
  return stage.build();
}
