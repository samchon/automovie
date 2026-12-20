import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanPlay } from "../../../templates/performance/play/AutoMovieMotionHumanPlay";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { need } from "./need";

interface IPlayStage {
  rps?: Pick<AutoMovieMotionHumanPlay.IRockPaperScissors, "fist" | "signs" | "rise" | "recover">;
}

/**
 * Two players who share a beat reveal their signs together, keep their feet
 * planted and bring the hand back where it was.
 */
export function playFeatures(stage: IPlayStage = {}): readonly IMotionFeatureCase[] {
  const rps = need(stage.rps, "playFeatures needs authored rockPaperScissors fist, signs, rise and recover.");
  return ROUNDS.map(([mine, theirs]): IMotionFeatureCase => ({
    name: `play-rock-paper-scissors-${mine}-${theirs}`,
    location: { file: "packages/motions/src/executable/cases/feature/playFeatures.ts", line: 16, column: 5 },
    performers: [
      { subject: "a", body: "m-average" },
      {
        subject: "b",
        body: "m-average",
        at: { x: 0, y: 0, z: 1.2 },
        yaw: 180,
      },
    ],
    composition: [play("a", mine, rps), play("b", theirs, rps)],
    promises: [
      { type: "order", instants: [at("a", "reveal"), at("a", "relax")] },
      {
        type: "last",
        from: at("a", "reveal"),
        to: at("b", "reveal"),
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
      },
      ...["a", "b"].flatMap((subject) => planted(subject)),
      {
        type: "travel",
        point: { type: "joint", bone: "rightHand" },
        from: { type: "film", bound: "start" },
        to: { type: "film", bound: "end" },
        measure: "distance",
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  }));
}

/** One player's round. */
function play(
  subject: string,
  sign: AutoMovieMotionHumanPlay.Sign,
  rps: Pick<AutoMovieMotionHumanPlay.IRockPaperScissors, "fist" | "signs" | "rise" | "recover">,
): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject(subject).play({
    id: "round",
    location: { file: "packages/motions/src/executable/cases/feature/playFeatures.ts", line: 55, column: 5 },
    ...AutoMovieMotionHumanPlay.rockPaperScissors({
      ...rps,
      side: "right",
      sign,
      beat: 0.4,
      hold: 1,
      flexion: 60,
      pump: 25,
    }),
  });
}

/** A player's two feet stay planted when the sign is shown. */
function planted(subject: string): IMotionFeaturePromise[] {
  return (["leftFoot", "rightFoot"] as const).map((part) => ({
    type: "contact",
    subject,
    part,
    kind: "plant",
    open: true,
    during: { type: "at", instants: [at(subject, "reveal")] },
  }));
}

/** An event of a player's round. */
function at(subject: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject, event, action: "round" };
}

/** Each sign against another. */
const ROUNDS: readonly (readonly [
  AutoMovieMotionHumanPlay.Sign,
  AutoMovieMotionHumanPlay.Sign,
])[] = [
  ["rock", "paper"],
  ["paper", "scissors"],
  ["scissors", "rock"],
];
