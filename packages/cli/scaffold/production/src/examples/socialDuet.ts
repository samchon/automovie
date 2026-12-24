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

import { adult, MAN, WOMAN } from "./adult";

/**
 * @todo The compiler has no build step that writes the position of a
 *   declaration. Once it has one, no example states a position.
 */
const location: IAutoMovieCompilerLocation = {
  file: "src/examples/socialDuet.ts",
  line: 55,
  column: 1,
};

const UPRIGHT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Metres along the walk: where Ben waits, where Ana stops, where both go. */
const WAIT: number = 2.4;
const MEET: number = WAIT - 0.55;
const LEAVE: number = 4.6;

/** Metres a second of two people who stroll and talk. */
const STROLL: number = 0.9;

/**
 * Seconds in which two people come together and let go.
 *
 * @todo The acts of two people cannot ask the compiler to time a reach by its
 *   distance. Once they can, this table goes.
 */
const TOUCH = {
  hug: { approach: 0.7, withdraw: 0.6 },
  whisper: { approach: 0.8, withdraw: 0.6 },
  hands: { approach: 0.7, withdraw: 0.5 },
} as const;

/**
 * A friend arrives, embraces the one who waits, whispers a word, and the two
 * walk on hand in hand.
 *
 * Each shared act is one `duet`. It starts for both once both have finished
 * what they did before, and names the partner's action for both.
 */
export function socialDuet(): IAutoMovieMotionPerformance {
  const arrived = AutoMovieMotionHumanChain.subject("ana", location).play(
    AutoMovieMotionHumanGait.walk({ to: { x: 0, y: 0, z: MEET } }),
  );
  const waiting = AutoMovieMotionHumanChain.subject("ben", location);

  const embraced = AutoMovieMotionHumanChain.duet(
    "hug",
    [arrived, waiting],
    AutoMovieMotionHumanSocial.hug({
      // @todo The compiler has no law for `chestGapMetres`, the gap that two
      // bodies close, so it refuses this act. Once it has one, the act plays
      // as it stands.
      ...AutoMovieMotionHumanSocial.HUGS.warm,
      ...TOUCH.hug,
      first: AutoMovieMotionHumanChain.key("ana", "hug"),
      second: AutoMovieMotionHumanChain.key("ben", "hug"),
    }),
  );

  // One whispered sentence.
  // @todo The compiler has no law that brings the head of one person to a site
  // of another, nor one for a lean beside another movement of the trunk, so it
  // refuses this act. Once it has both, the act plays as it stands.
  const murmur = { ...TOUCH.whisper, hold: 1.4 } as const;
  const [ana, ben] = AutoMovieMotionHumanChain.duet("whisper", embraced, [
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
      // Ben turns round and stands at Ana's right hand.
      ben.play(
        AutoMovieMotionHumanGait.walk({
          to: { x: -0.45, y: 0, z: MEET },
          face: 0,
        }),
      ),
    ],
    AutoMovieMotionHumanSocial.handHoldWalk({
      ...TOUCH.hands,
      hold: (LEAVE - MEET) / STROLL,
      lead: AutoMovieMotionHumanChain.key("ana", "handInHand"),
      follow: AutoMovieMotionHumanChain.key("ben", "handInHand"),
      route: {
        target: {
          type: "world",
          transform: {
            position: { x: 0, y: 0, z: LEAVE },
            rotation: UPRIGHT,
          },
        },
      },
      side: "right",
      fingers: AutoMovieMotionHumanSocial.HAND_HOLDS.palmToPalm,
    }),
  );

  const stage = new AutoMoviePerformanceBuilder({ id: "socialDuet", location });
  stage.actor("ana", adult("ana", WOMAN), {
    seed: "socialDuet-ana",
    layers: [AutoMovieMotionHumanSecondary.breath()],
    actions: together[0].actions,
  });
  stage.actor("ben", adult("ben", MAN), {
    at: { x: 0, y: 0, z: WAIT },
    facing: "ana",
    seed: "socialDuet-ben",
    layers: [AutoMovieMotionHumanSecondary.breath()],
    actions: together[1].actions,
  });
  return stage.build();
}
