import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionHumanPlay, IAutoMovieProficiencyLevel } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanGesture as Gesture } from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanGesture";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPace } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanPace";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanThrowing } from "../../../templates/activity/sport/AutoMovieMotionHumanThrowing";
import { AutoMovieMotionHumanStrike as Strike } from "../../../templates/activity/striking/AutoMovieMotionHumanStrike";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import { THROW_CASE_BALL } from "../THROW_CASE_BALL";
import { VARIATION_RATIO } from "../VARIATION_RATIO";
import { THROW_CASE_SPHERE } from "../internal/THROW_CASE_SPHERE";
import { fixedSites } from "../internal/fixedSites";
import { gaitPromises } from "../internal/gaitPromises";
import { strikeStage } from "../stage/strikeStage";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const LOCATION = here();
const LEVELS = ["novice", "elite"] as const;

/**
 * Nobody does a thing twice alike: how far repeats of one declaration differ, and by whose
 * skill and effort.
 *
 * @todo Waits for a law of the engine by which a performer's proficiency changes a walk and a
 *   swim. Then a novice and an elite walk and swim here side by side by one declaration, each
 *   judged by what that law says of them.
 * @todo Waits for the engine to play the Effort factors `flow`, `weight` and `space` of a walk's
 *   manner; it plays `time` alone. Then a free and a bound walk stand here beside the two of
 *   `variation-walk-effort`.
 */
export function variationFeatures(): readonly IMotionFeatureCase[] {
  return [
    repeated("variation-wave", {
      kind: "wave", side: "right", approach: 0.35, hold: 0.35, retract: 0.35, count: 3, cycle: 0.32,
      from: besideCrown(1.4), to: besideCrown(1.9),
    }),
    repeated("variation-stop-palm", {
      kind: "stopPalm", side: "right", approach: 0.35, hold: 0.35, retract: 0.35,
      at: {
        type: "proportional", of: { type: "link", link: "chest" }, axes: "heading",
        x: { shares: { shoulderHalfWidth: -0.9 } }, y: { metres: 0.08 }, z: { shares: { forearm: 1.15 } }, facing: AHEAD,
      },
    }),
    crowd(),
    stood(),
    punched(),
    thrown(),
    hurried(),
  ];
}

/**
 * A novice and an elite make one gesture again and again, and a third performer does so
 * without variation. The novice's hand and beat scatter more than the elite's; the third
 * repeats the gesture exactly.
 */
function repeated(name: string, props: Parameters<typeof Gesture.prepareStroke>[0]): IMotionFeatureCase {
  const id = (i: number) => `gesture-${i}`;
  const track = (subject: string, variation: number, count: number) =>
    chain(subject, count, (i) => ({ id: id(i), play: varied(props, variation) }));
  const hand = (subject: string, count: number) => places(count, (i) => ({
    point: { type: "socket", subject, socket: "palmRight" }, on: { type: "root", subject },
    at: { type: "share", from: event(subject, id(i), "strokeStart"), to: event(subject, id(i), "strokeEnd"), share: 0.5 },
  }));
  const beat = (subject: string, count: number, from = "start", to = "strokeStart") => spans(count, (i) => ({
    from: event(subject, id(i), from), to: event(subject, id(i), to),
  }));
  return {
    name, location: LOCATION, seed: name, drawn: 2,
    performers: [
      ...LEVELS.map((level, i) => ({ subject: level, body: "m-average", at: { x: 1.8 * i, y: 0, z: 0 }, proficiency: skill(level) })),
      { subject: "steady", body: "m-average", at: { x: 3.6, y: 0, z: 0 }, proficiency: skill("novice") },
    ],
    composition: [track("novice", 1, REPEATS), track("elite", 1, REPEATS), track("steady", 0, FEW)],
    promises: [
      scatter("the novice's hand scatters more than the elite's",
        { of: hand("novice", REPEATS), against: hand("elite", REPEATS), minimum: VARIATION_RATIO }),
      scatter("the novice's beat scatters more than the elite's",
        { of: beat("novice", REPEATS), against: beat("elite", REPEATS), minimum: VARIATION_RATIO }),
      scatter("without variation the hand comes to one place",
        { of: hand("steady", FEW), maximum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT }),
      scatter("without variation the beat is one", { of: beat("steady", FEW), maximum: SAME }),
    ],
  };
}

/** Eight people wave by one declaration, and no two raise the hand in the same time. */
function crowd(): IMotionFeatureCase {
  const people = Array.from({ length: 8 }, (_, i) => `waver-${i}`);
  const approach = 0.35;
  return {
    name: "variation-crowd", location: LOCATION, seed: "variation-crowd",
    performers: people.map((subject, i) => ({ subject, body: "m-average", at: { x: 1.4 * i, y: 0, z: 0 }, proficiency: skill("elite") })),
    composition: people.map((subject) => chain(subject, 1, () => ({
      id: "wave",
      play: varied({
        kind: "wave", side: "right", approach, hold: 0.35, retract: 0.35, count: 3, cycle: 0.32,
        from: besideCrown(1.4), to: besideCrown(1.9),
      }, 1),
    }))),
    promises: [
      // An elite's interval varies by 2.5 percent and 10 ms (IAutoMovieProficiency). Of eight
      // draws, 99.5 in 100 sets spread at least 0.35 of that: sqrt(0.989 / 8), by chi-square.
      scatter("the wavers do not move as one", {
        of: spans(people.length, (i) => ({ from: event(people[i]!, "wave", "start"), to: event(people[i]!, "wave", "strokeStart") })),
        minimum: 0.35 * (0.025 * approach + 0.01),
      }),
    ],
  };
}

/**
 * A novice sways more than an elite while both stand for a minute: 4.8 against 3 mm by the
 * stance's contract (Perrin et al. 2002, Prieto et al. 1996), which is 1.6 times. The bound is
 * the middle, by ratio, between that and no difference.
 */
function stood(): IMotionFeatureCase {
  const seconds = 60;
  const sway = (subject: string) => places(seconds + 1, (i) => ({
    point: { type: "mass", subject }, at: { type: "share", from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" }, share: i / seconds },
  }));
  return {
    name: "variation-stand", location: LOCATION, seed: "variation-stand", drawn: 5,
    performers: LEVELS.map((level, i) => ({ subject: level, body: "m-average", at: { x: i, y: 0, z: 0 }, proficiency: skill(level) })),
    composition: LEVELS.map((level) => chain(level, 1, () => ({ id: "stand", play: AutoMovieMotionHumanEveryday.stand({ hold: seconds }) }))),
    promises: [
      scatter("the novice sways more than the elite", { of: sway("novice"), against: sway("elite"), minimum: Math.sqrt(4.8 / 3) }),
    ],
  };
}

/** Straights of a novice and of an elite at one breastbone: the novice's land farther apart, and all of them land on the trunk. */
function punched(): IMotionFeatureCase {
  const id = (i: number) => `jab-${i}`;
  const landed = (level: string) => places(REPEATS, (i) => ({
    point: { type: "socket", subject: level, socket: "fistLeft" },
    on: { type: "region", subject: `${level}-target`, region: "sternum" }, at: event(level, id(i), "impact"),
  }));
  return {
    name: "variation-punch", location: LOCATION, seed: "variation-punch", drawn: 1,
    performers: LEVELS.flatMap((level, i) => [
      { subject: level, body: "m-average", at: { x: 2 * i, y: 0, z: 0 }, proficiency: skill(level) },
      { subject: `${level}-target`, body: "m-average", at: { x: 2 * i, y: 0, z: 0 }, spaced: { z: { shares: { upperArm: 1, forearm: 1 } } }, yaw: 180 },
    ]),
    composition: LEVELS.flatMap((level) => [
      AutoMovieMotionHumanChain.subject(level)
        .play({ id: "guard", location: LOCATION, ...Strike.guard({ ...strikeStage.guard("left"), hold: 0.3 }) })
        .play({ id: id(0), location: LOCATION, ...jab(level) }),
      AutoMovieMotionHumanChain.subject(`${level}-target`)
        .play({ id: "stand", location: LOCATION, ...AutoMovieMotionHumanEveryday.stand({ hold: REPEATS }) }),
    ]).map((track, i) => i % 2 === 1 ? track : Array.from({ length: REPEATS - 1 }).reduce<AutoMovieMotionHumanChainCore>(
      (rest, _, k) => rest.play({ id: id(k + 1), location: LOCATION, ...jab(LEVELS[i / 2]!) }), track)),
    promises: [
      scatter("the novice's fist lands more widely than the elite's",
        { of: landed("novice"), against: landed("elite"), minimum: VARIATION_RATIO }),
      ...LEVELS.map((level): IMotionFeaturePromise => ({
        type: "apart", a: { type: "socket", subject: level, socket: "fistLeft" },
        b: { type: "region", subject: `${level}-target`, region: "sternum" },
        maximum: 1, per: { measures: ["shoulderHalfWidth"], subject: `${level}-target` },
        during: { type: "at", instants: Array.from({ length: REPEATS }, (_, i) => event(level, id(i), "impact")) },
      })),
    ],
  };
}

/**
 * A row of novices and a row of elites each throw one ball at a mark before them. The
 * novices let go at more scattered seconds and places than the elites do, and every ball
 * still passes its mark, because a variation changes how a throw is made and not where it goes.
 */
function thrown(): IMotionFeatureCase {
  const distance = 6;
  const throwers = LEVELS.flatMap((level, row) => Array.from({ length: REPEATS }, (_, i) => ({
    subject: `${level}-${i}`, level, ball: `ball-${level}-${i}`, at: { x: 2 * i, y: 0, z: 2 * distance * row },
  })));
  const of = (level: string) => throwers.filter((thrower) => thrower.level === level);
  const released = (level: string) => spans(REPEATS, (i) => {
    const { subject } = of(level)[i]!;
    return { from: event(subject, "throw", "start"), to: event(subject, "throw", "release") };
  });
  const hands = (level: string) => places(REPEATS, (i) => {
    const { subject } = of(level)[i]!;
    return {
      point: { type: "socket", subject, socket: "palmRight" }, on: { type: "root", subject }, at: event(subject, "throw", "release"),
    };
  });
  return {
    name: "variation-throw", location: LOCATION, seed: "variation-throw",
    performers: throwers.map(({ subject, level, at }) => ({ subject, body: "m-average", at, proficiency: skill(level) })),
    solids: Object.fromEntries(throwers.map(({ ball }) => [ball, [THROW_CASE_SPHERE]])),
    fitted: (body) => ({
      props: throwers.flatMap(({ subject, ball, at }) => [
        { ...THROW_CASE_BALL, id: ball, held: { subject, side: "right", site: "grip" } as const },
        fixedSites.mark(`mark-${ball}`, { x: at.x, y: body.chestHeight, z: at.z + distance }),
      ]),
      composition: throwers.map(({ subject, ball, at }) => {
        const { binding, ...play } = AutoMovieMotionHumanThrowing.throwBall({
          style: "overarm", side: "right", ball, tolerance: 0,
          target: {
            type: "world",
            transform: {
              position: { x: at.x, y: body.chestHeight, z: at.z + distance }, rotation: AutoMovieGeometryQuaternion.identity(),
            },
          },
        });
        const timing = binding?.timing;
        if (timing === undefined || !("phases" in timing)) throw new Error("A throw brings the phases of its swing.");
        return chain(subject, 1, () => ({ id: "throw", play: { ...play, binding: { ...binding, timing: { ...timing, manner: { variation: 1 } } } } }))
          .play({ id: "stand", location: LOCATION, ...AutoMovieMotionHumanEveryday.stand({ hold: 1.5 }) });
      }),
    }),
    promises: [
      scatter("the novices let go at more scattered seconds than the elites",
        { of: released("novice"), against: released("elite"), minimum: VARIATION_RATIO }),
      scatter("the novices let go at more scattered places than the elites",
        { of: hands("novice"), against: hands("elite"), minimum: VARIATION_RATIO }),
      ...throwers.map(({ subject, ball }): IMotionFeaturePromise => ({
        type: "meet", once: true, within: 0.01,
        a: { type: "root", subject: ball }, b: { type: "site", prop: `mark-${ball}`, site: "at" },
        during: { type: "between", from: event(subject, "throw", "release"), to: { type: "film", bound: "end" } },
      })),
    ],
  };
}

/**
 * Two people walk one way at one pace, the first with a sudden and the second with a sustained
 * effort. By the contract of a walk's manner the effort's time makes its speed 1 / (1 - 0.3 time)
 * times that of the pace.
 */
function hurried(): IMotionFeatureCase {
  const walkers = { sudden: 1, sustained: -1 };
  const ahead = { x: 0, y: 0, z: 1 };
  return {
    name: "variation-walk-effort", location: LOCATION, seed: "variation-walk-effort",
    performers: Object.keys(walkers).map((subject, i) => ({ subject, body: "m-average", at: { x: 1.5 * i, y: 0, z: 0 } })),
    composition: Object.entries(walkers).map(([subject, time], i) => chain(subject, 1, () => ({
      id: "walk",
      play: AutoMovieMotionHumanGait.walk({ to: { x: 1.5 * i, y: 0, z: 10 }, pace: AutoMovieMotionHumanPace.NORMAL, manner: { effort: { time } } }),
    }))),
    promises: Object.entries(walkers).map(([subject, time]) => gaitPromises.cruises(
      { subject, along: ahead, at: (name) => event(subject, "walk", name) }, gaitPromises.SPEED.normal / (1 - 0.3 * time), 1,
    )),
  };
}

/** A lead straight from planted feet that stops on what it meets, aimed anew each time. */
function jab(level: (typeof LEVELS)[number]): IAutoMovieMotionHumanPlay {
  const { transfer: _transfer, ...straight } = strikeStage.straight("left");
  return Strike.punch({
    ...straight, technique: "straight", hand: "lead", lead: "left",
    target: { type: "site", entity: `${level}-target`, site: "sternum" }, outcome: { type: "stop" },
    aim: { x: 0, z: 0, variation: 1 },
    body: AutoMovieMotionHumanBase.support({
      balance: "free", ends: "standing",
      contacts: (["left", "right"] as const).map((side) => ({ effector: { type: "foot", side, point: "sole" } as const, start: "start", end: "end" })),
    }),
  });
}

/** One gesture whose clock and place each repeat draws anew by its share of the bound. */
function varied(props: Parameters<typeof Gesture.prepareStroke>[0], variation: number): IAutoMovieMotionHumanPlay {
  const stroke = Gesture.prepareStroke(props);
  return AutoMovieMotionHumanEveryday.gesture({
    ...stroke, clock: { ...stroke.clock, manner: { ...stroke.clock.manner, variation } },
  });
}

function chain(
  subject: string, count: number, at: (i: number) => { id: string; play: IAutoMovieMotionHumanPlay },
): AutoMovieMotionHumanChainCore {
  let track: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject(subject);
  for (let i = 0; i < count; ++i) {
    const { id, play } = at(i);
    track = track.play({ id, location: LOCATION, ...play });
  }
  return track;
}

function event(subject: string, action: string, name: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject, action, event: name };
}

function skill(level: IAutoMovieProficiencyLevel["level"]): IAutoMovieProficiencyLevel {
  return { type: "level", level };
}

function scatter(what: string, promise: Omit<IMotionFeaturePromise.IScatter, "type" | "what">): IMotionFeaturePromise.IScatter {
  return { type: "scatter", what, ...promise };
}

function places(
  count: number, at: (i: number) => { point: IMotionFeaturePoint; on?: IMotionFeaturePoint; at: IMotionFeatureCase.Instant },
): IMotionFeaturePromise.IRepeats {
  return { type: "places", places: Array.from({ length: count }, (_, i) => at(i)) };
}

function spans(
  count: number, at: (i: number) => { from: IMotionFeatureCase.Instant; to: IMotionFeatureCase.Instant },
): IMotionFeaturePromise.IRepeats {
  return { type: "spans", spans: Array.from({ length: count }, (_, i) => at(i)) };
}

/** A palm turned ahead beside the crown, shoulder half-widths out to the right. */
function besideCrown(out: number) {
  return {
    type: "proportional", of: { type: "site", site: "crown" }, axes: "heading",
    x: { shares: { shoulderHalfWidth: -out } }, y: { metres: -0.05 }, z: { metres: 0.12 }, facing: AHEAD,
  } as const;
}

/** The palm faces ahead with the fingers up. */
const AHEAD = { y: { x: 0, y: 0, z: 1 }, z: { x: 0, y: 1, z: 0 } } as const;

/**
 * Repeats of a compared scatter. The contract's least ratio of a novice's to an elite's
 * deviation is 2.5. Of 64 normal draws each, 95 in 100 samples show at least
 * 2.5 / sqrt(1.52) = 2.03 of it (F distribution, 63 and 63 degrees of freedom).
 */
const REPEATS = 64;

/** Repeats that must all be the same. */
const FEW = 8;

/** Seconds within which two spans of the film clock are one. */
const SAME = 1e-6;
