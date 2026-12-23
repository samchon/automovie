import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieFacialControlChannel,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanFaceAct } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Each oral habit passes through its stages in order: a bite tucks the lip and
 * releases it, a lick sweeps the tongue in its authored direction, a clench
 * pulses twice, a gulp dips the head and a puff holds the cheeks.
 */
export function oralHabitFeatures(): readonly IMotionFeatureCase[] {
  return [
    lipBiteCase(),
    lipPurseCase(),
    lipLickCase("leftToRight"),
    lipLickCase("rightToLeft"),
    jawClenchCase(),
    gulpCase(),
    cheekPuffCase(),
  ];
}


const START: IMotionFeatureCase.IEvent = {
  type: "event", subject: "a", action: "oralHabit", event: "start",
};
const END: IMotionFeatureCase.IEvent = {
  type: "event", subject: "a", action: "oralHabit", event: "end",
};

function share(part: number): IMotionFeatureCase.IShare {
  return { type: "share", from: START, to: END, share: part };
}

function show(
  channel: AutoMovieFacialControlChannel,
  instant: IMotionFeatureCase.Instant,
  bounds: { minimum?: number; maximum?: number },
): IMotionFeaturePromise {
  return {
    type: "show",
    channel,
    ...bounds,
    during: { type: "at", instants: [instant] },
  };
}

function play(
  times: readonly string[],
  operations: readonly IAutoMovieMotionHumanOperand[],
): AutoMovieMotionHumanChainCore {
  const declaration: IAutoMovieMotionHumanPlay = {
    name: "oralHabit",
    law: {
      type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
      parts: [{ type: "inputs", name: "operations", over: ["base"] }], policy: {},
    },
    binding: {
      timing: { phases: times.map((name) => ({ name, length: 0.3, fixed: true })) },
      groups: { operations },
    },
  };
  return AutoMovieMotionHumanChain.subject("a").play({
    id: "oralHabit",
    location: here(),
    ...declaration,
  });
}

function habitCase(
  name: string,
  times: readonly string[],
  operations: readonly IAutoMovieMotionHumanOperand[],
  promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    composition: play(times, operations),
    promises,
  };
}

/** A lip bite drops the jaw, tucks the lip, presses the lips on one side and releases them. */
function lipBiteCase(): IMotionFeatureCase {
  const times = ["bite0", "bite1", "bite2", "bite3", "bite4", "bite5"] as const;
  const parts = AutoMovieMotionHumanFaceAct.oralHabit({
    kind: "lipBite", times, intensity: 1, side: "left",
  });
  return habitCase("oral-habit-lip-bite", times, parts, [
    show("lipBiteLower", share(3 / 6), { minimum: 0.5 }),
    show("mouthPressLeft", share(3 / 6), { minimum: 0.2 }),
    show("mouthPressRight", share(3 / 6), { maximum: 0 }),
    show("lipBiteLower", START, { maximum: 0 }),
    show("lipBiteLower", END, { maximum: 0 }),
  ]);
}

/** A lip purse rises, holds and releases. */
function lipPurseCase(): IMotionFeatureCase {
  const times = ["purse0", "purse1", "purse2", "purse3"] as const;
  const parts = AutoMovieMotionHumanFaceAct.oralHabit({
    kind: "lipPurse", times, intensity: 1,
  });
  return habitCase("oral-habit-lip-purse", times, parts, [
    show("mouthPucker", share(2 / 4), { minimum: 0.5 }),
    show("mouthPucker", START, { maximum: 0 }),
    show("mouthPucker", END, { maximum: 0 }),
  ]);
}

/** The tongue sweeps across the lips in the authored direction. */
function lipLickCase(direction: "leftToRight" | "rightToLeft"): IMotionFeatureCase {
  const times = [
    "lick0", "lick1", "lick2", "lick3", "lick4", "lick5", "lick6",
  ] as const;
  const parts = AutoMovieMotionHumanFaceAct.oralHabit({
    kind: "lipLick", times, intensity: 1, direction,
  });
  const first = share(2 / 7);
  const second = share(3 / 7);
  const firstTip: AutoMovieFacialControlChannel =
    direction === "rightToLeft" ? "tongueTipRight" : "tongueTipLeft";
  const secondTip: AutoMovieFacialControlChannel =
    direction === "rightToLeft" ? "tongueTipLeft" : "tongueTipRight";
  return habitCase(`oral-habit-lip-lick-${direction === "rightToLeft" ? "right-to-left" : "left-to-right"}`, times, parts, [
    { type: "order", instants: [first, second] },
    show(firstTip, first, { minimum: 0.5 }),
    show(secondTip, second, { minimum: 0.5 }),
    {
      type: "show", channel: "tongueOut", minimum: 0.35,
      during: { type: "at", instants: [first, second] },
    },
    {
      type: "show", channel: "jawOpen", minimum: 0.1,
      during: { type: "at", instants: [first, second] },
    },
    show("tongueOut", END, { maximum: 0 }),
  ]);
}

/** A jaw clench pulses twice with a lower share between. */
function jawClenchCase(): IMotionFeatureCase {
  const times = ["clench0", "clench1", "clench2", "clench3", "clench4"] as const;
  const parts = AutoMovieMotionHumanFaceAct.oralHabit({
    kind: "jawClench", times, intensity: 1,
  });
  return habitCase("oral-habit-jaw-clench", times, parts, [
    {
      type: "show", channel: "mouthPressLeft", minimum: 0.55,
      during: { type: "at", instants: [share(1 / 5), share(3 / 5)] },
    },
    show("mouthPressLeft", share(2 / 5), { maximum: 0.4 }),
    show("mouthPressLeft", START, { maximum: 0 }),
    show("mouthPressLeft", END, { maximum: 0 }),
  ]);
}

/** A gulp presses the lips, waves the throat and dips the head. */
function gulpCase(): IMotionFeatureCase {
  const times = ["gulp0", "gulp1", "gulp2", "gulp3", "gulp4"] as const;
  const parts = AutoMovieMotionHumanFaceAct.oralHabit({
    kind: "gulp", times, intensity: 1,
  });
  const tolerance = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
  return habitCase("oral-habit-gulp", times, parts, [
    show("neckTensionLeft", share(2 / 5), { minimum: 0.4 }),
    // A gulp dips the chin two to four degrees.
    {
      type: "bend", bone: "head", axis: "flexion",
      since: { type: "film", bound: "start" },
      during: { type: "at", instants: [share(2 / 5)] },
      minimum: 2,
      maximum: 4,
    },
    {
      type: "bend", bone: "head", axis: "flexion",
      since: { type: "film", bound: "start" },
      during: { type: "at", instants: [END] },
      minimum: -tolerance,
      maximum: tolerance,
    },
  ]);
}

/** The cheeks puff, hold and release. */
function cheekPuffCase(): IMotionFeatureCase {
  const times = ["puff0", "puff1", "puff2", "puff3", "puff4"] as const;
  const parts = AutoMovieMotionHumanFaceAct.oralHabit({
    kind: "cheekPuff", times, intensity: 1,
  });
  return habitCase("oral-habit-cheek-puff", times, parts, [
    show("cheekPuff", share(2 / 5), { minimum: 0.7 }),
    show("cheekPuff", START, { maximum: 0 }),
    show("cheekPuff", END, { maximum: 0 }),
  ]);
}
