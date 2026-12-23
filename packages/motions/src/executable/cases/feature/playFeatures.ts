import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanPlay } from "../../../templates/performance/play/AutoMovieMotionHumanPlay";
import { AutoMovieMotionHumanSocial as Social } from "../../../templates/interaction/social/AutoMovieMotionHumanSocial";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface IPlayStage {
  /** The players' own fingers; the usual signs when absent. */
  rps?: Pick<AutoMovieMotionHumanPlay.IRockPaperScissors, "fist" | "signs">;
}

/**
 * Two players who share a beat pump together, reveal their signs at one instant, keep
 * their feet planted and bring the hand back where it was.
 */
export function playFeatures(stage: IPlayStage = {}): readonly IMotionFeatureCase[] {
  return [...soloRounds(stage.rps ?? {}), duet("open", "scissors", "paper"), duet("onPalm", "rock", "scissors")];
}

/** Two players of one shared round: the signs open together, the winner grins at the other and the loser winces. */
function duet(
  round: keyof typeof Social.ROUNDS, winning: AutoMovieMotionHumanPlay.Sign, losing: AutoMovieMotionHumanPlay.Sign,
): IMotionFeatureCase {
  const [first, second] = Social.rockPaperScissors({
    ...Social.ROUNDS[round],
    first: { performer: "a", action: "round", side: "right", sign: winning },
    second: { performer: "b", action: "round", side: "right", sign: losing },
  });
  const location = here();
  const shown = { type: "at", instants: [at("a", "reveal"), at("a", "seen")] } as const;
  const reacted = { type: "at", instants: [at("a", "reacted")] } as const;
  const palm = { type: "region", subject: "a", region: "palmRight" } as const;
  return {
    name: `social-rock-paper-scissors-${round}`,
    location,
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "f-average", at: { x: 0, y: 0, z: 1.2 }, yaw: 180 },
    ],
    composition: [
      AutoMovieMotionHumanChain.subject("a").play({ id: "round", location, ...first }),
      AutoMovieMotionHumanChain.subject("b").play({ id: "round", location, ...second }),
    ],
    promises: [
      { type: "order", instants: [at("a", "pump1"), at("a", "pump2"), at("a", "pump3"), at("a", "reveal"), at("a", "seen"), at("a", "reacted")] },
      {
        type: "last", from: at("a", "reveal"), to: at("b", "reveal"),
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
      },
      { type: "travel", point: palm, from: at("a", "shake"), to: at("a", "pump1"), measure: "height", maximum: -0.08 },
      { type: "bend", bone: "rightRingProximal", axis: "flexion", during: { type: "at", instants: [at("a", "pump2"), at("a", "reveal")] }, minimum: 70 },
      { type: "bend", bone: "rightIndexProximal", axis: "flexion", during: { type: "at", instants: [at("a", "pump2")] }, minimum: 70 },
      { type: "bend", bone: "rightIndexProximal", axis: "flexion", during: shown, ...(winning === "rock" ? { minimum: 70 } : { maximum: 10 }) },
      { type: "bend", subject: "b", bone: "rightMiddleProximal", axis: "flexion", during: { type: "at", instants: [at("b", "reveal")] }, maximum: 10 },
      { type: "show", channel: "mouthSmileLeft", during: reacted, minimum: 0.5 },
      { type: "show", subject: "b", channel: "eyeSquintLeft", during: reacted, minimum: 0.5 },
      ...(round === "open" ? [] : [{
        type: "apart" as const, a: palm, b: { type: "region" as const, subject: "a", region: "palmLeft" as const },
        during: { type: "at" as const, instants: [at("a", "pump1"), at("a", "pump3")] }, maximum: 0.07,
      }]),
      ...["a", "b"].flatMap((subject) => planted(subject)),
    ],
  };
}

function soloRounds(rps: NonNullable<IPlayStage["rps"]>): readonly IMotionFeatureCase[] {
  return ROUNDS.map(([mine, theirs]): IMotionFeatureCase => ({
    name: `play-rock-paper-scissors-${mine}-${theirs}`,
    location: here(),
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 1.2 }, yaw: 180 },
    ],
    composition: [play("a", mine, rps), play("b", theirs, rps)],
    promises: [
      { type: "order", instants: ["shake", "pump1", "pump1Up", "pump3Up", "reveal", "revealLeave"].map((event) => at("a", event)) },
      {
        type: "last", from: at("a", "reveal"), to: at("b", "reveal"),
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
      },
      ...([["a", mine], ["b", theirs]] as const).flatMap(([subject, sign]) => [...pumped(subject), ...shows(subject, sign), ...planted(subject)]),
      {
        type: "travel", point: { type: "joint", bone: "rightHand" }, from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" },
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
    ],
  }));
}

/** One player's round. */
function play(subject: string, sign: AutoMovieMotionHumanPlay.Sign, rps: NonNullable<IPlayStage["rps"]>): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject(subject).play({
    id: "round", location: here(), ...AutoMovieMotionHumanPlay.rockPaperScissors({ ...AutoMovieMotionHumanPlay.SIGN_ROUND, ...rps, side: "right", sign }),
  });
}

/** The fist goes down each time and comes up again. */
function pumped(subject: string): IMotionFeaturePromise[] {
  const palm = { type: "region", subject, region: "palmRight" } as const;
  return [1, 2, 3].flatMap((i): IMotionFeaturePromise[] => [
    { type: "travel", point: palm, from: at(subject, i === 1 ? "shake" : `pump${i - 1}Up`), to: at(subject, `pump${i}`), measure: "height", maximum: -0.08 },
    { type: "travel", point: palm, from: at(subject, `pump${i}`), to: at(subject, `pump${i}Up`), measure: "height", minimum: 0.08 },
  ]);
}

/** Every finger is curled in the fist, and the sign opens the ones that belong to it. */
function shows(subject: string, sign: AutoMovieMotionHumanPlay.Sign): IMotionFeaturePromise[] {
  const open: readonly string[] = sign === "rock" ? [] : sign === "scissors" ? ["Index", "Middle"] : ["Index", "Middle", "Ring", "Little"];
  return (["Index", "Middle", "Ring", "Little"] as const).flatMap((finger): IMotionFeaturePromise[] => {
    const joint = { type: "bend", subject, bone: `right${finger}Proximal`, axis: "flexion" } as const;
    return [
      { ...joint, during: { type: "at", instants: [at(subject, "pump2")] }, minimum: 60 },
      {
        ...joint, during: { type: "at", instants: [at(subject, "reveal"), at(subject, "revealLeave")] },
        ...(open.includes(finger) ? { maximum: 15 } : { minimum: 60 }),
      },
    ];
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
