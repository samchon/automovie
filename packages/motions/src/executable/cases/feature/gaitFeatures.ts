import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type { IAutoMovieMotionHumanPlay, IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanPace as Pace } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanPace";
import { AutoMovieMotionHumanProxemics as Proxemics } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanProxemics";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGait as Gait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import { gaitPromises } from "../internal/gaitPromises";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { need } from "./need";

interface IGaitStage {
  tiptoe?: Omit<Parameters<typeof Gait.tiptoe>[0], "to">;
  stroll?: Omit<Parameters<typeof Gait.stroll>[0], "to">;
  hurry?: Omit<Parameters<typeof Gait.hurry>[0], "to">;
  trudge?: Omit<Parameters<typeof Gait.trudge>[0], "to">;
  swagger?: Omit<Parameters<typeof Gait.swagger>[0], "to">;
}

/**
 * Every gait takes the body to the floor point it was given and stands there, at the speed
 * of its pace and with a flight where it is a run. An approach stops short of its target,
 * the chest a named gap from it, and a pursuit keeps up with a person who walks.
 */
export function gaitFeatures(stage: IGaitStage = {}): readonly IMotionFeatureCase[] {
  return [
    gait("tiptoe", () => Gait.tiptoe({
      ...need(stage.tiptoe, "gait-tiptoe needs authored gait step and posture parameters."), to: NEAR,
    }), NEAR, [gaitPromises.keepsFloor()]),
    gait("stroll", () => Gait.stroll({
      ...need(stage.stroll, "gait-stroll needs authored stride parameters."), to: NEAR,
    }), NEAR, walks("slow")),
    gait("hurry", () => Gait.hurry({
      ...need(stage.hurry, "gait-hurry needs authored stride parameters."), to: NEAR,
    }), NEAR, walks("fast")),
    gait("trudge", () => Gait.trudge({
      ...need(stage.trudge, "gait-trudge needs authored stride parameters."), to: NEAR,
    }), NEAR, walks("slow")),
    gait("swagger", () => Gait.swagger({
      ...need(stage.swagger, "gait-swagger needs authored carriage parameters."), to: NEAR,
    }), NEAR, walks("normal")),
    ...([["slow", Pace.SLOW], ["normal", Pace.NORMAL], ["fast", Pace.FAST]] as const).map(([name, pace]) =>
      gait(`walk-${name}`, () => Gait.walk({ to: NEAR, pace }), NEAR, walks(name))),
    gait("walk-path", () => Gait.walk({
      to: BENT, via: [VIA], face: 90, stride: 0.9, armSwing: 1.5, elbows: 10,
    }), BENT, [
      gaitPromises.keepsFloor(),
      // The straight way leaves the bend more than 0.8 m aside.
      passes(VIA),
      // It turns to the stated heading at the end, which is not that of its last length.
      faces({ x: 1, y: 0, z: 0 }),
    ]),
    gait("jog", () => Gait.jog({ to: FAR }), FAR, runs("jog", 0.8)),
    gait("sprint", () => Gait.sprint({ to: FAR }), FAR, sprints()),
    gait("run-jog", () => Gait.run({ to: FAR, pace: Pace.JOG }), FAR, runs("jog", 0.8)),
    gait("run-run", () => Gait.run({ to: FAR, pace: Pace.RUN }), FAR, runs("run", 0.6)),
    gait("run-sprint", () => Gait.run({ to: FAR, pace: Pace.SPRINT }), FAR, sprints()),
    approach("approach", Gait.approach({ target: CHEST, at: GAP }), [stops(GAP)]),
    approach("confront", Gait.confront({ target: CHEST }), [
      // The person faces the walker's start.
      stops(Proxemics.FACE_TO_FACE), lies({ x: 0, y: 0, z: -1 }),
    ]),
    approach("confront-farther", Gait.confront({ target: CHEST, at: GAP }), [stops(GAP), lies({ x: 0, y: 0, z: -1 })]),
    // The person faces the walker's start, so their back is beyond them and their left is at -X.
    approach("follow", Gait.follow({ target: CHEST }), [stops(Proxemics.SOCIAL), lies({ x: 0, y: 0, z: 1 })]),
    approach("escort", Gait.escort({ target: CHEST }), [stops(Proxemics.PERSONAL), lies({ x: -1, y: 0, z: 0 })]),
    pursuit("follow-walker", Gait.follow({ target: CHEST }), Proxemics.SOCIAL, { x: 0, y: 0, z: -1 }),
    pursuit("follow-walker-close", Gait.follow({ target: CHEST, at: GAP }), GAP, { x: 0, y: 0, z: -1 }),
    pursuit("escort-walker", Gait.escort({ target: CHEST }), Proxemics.PERSONAL, { x: 1, y: 0, z: 0 }),
    pursuit("escort-walker-right", Gait.escort({ target: CHEST, side: "right", at: 0.8 }), 0.8, { x: -1, y: 0, z: 0 }),
  ];
}

/** The walker's hips stand on the point they were sent to, at `arrive`. */
function gait(
  label: string,
  play: () => IAutoMovieMotionHumanPlay,
  to: IAutoMovieVector3,
  promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name: `gait-${label}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({ id: "gait", location: here(), ...play() });
    },
    promises: [
      { type: "order", instants: ["lastFootfall", "arrive"] },
      {
        type: "meet",
        a: { type: "joint", bone: "hips" },
        b: { type: "world", point: to },
        during: { type: "at", instants: ["arrive"] },
        on: "floor",
        within: 0.02,
      },
      ...promises,
      { type: "end", base: "standing" },
    ],
  };
}

/** One foot stays down, and the body goes at the speed of the named pace. */
function walks(pace: "slow" | "normal" | "fast"): readonly IMotionFeaturePromise[] {
  return [gaitPromises.keepsFloor(), gaitPromises.cruises({ along: AHEAD }, gaitPromises.SPEED[pace], 1)];
}

/** Both feet leave the floor, and the body goes at the speed of the named pace. */
function runs(pace: "jog" | "run", seconds: number): readonly IMotionFeaturePromise[] {
  return [gaitPromises.leavesFloor(), gaitPromises.cruises({ along: AHEAD }, gaitPromises.SPEED[pace], seconds)];
}

/** Ten metres are too short for the whole speed of a sprint, but it goes faster in them than a run may. */
function sprints(): readonly IMotionFeaturePromise[] {
  return [gaitPromises.leavesFloor(), gaitPromises.outruns({ along: AHEAD }, gaitPromises.SPEED.run * 16 / 15, 0.3)];
}

/** Once on the way the hips come within half a metre of the hip's height over a point of the floor. */
function passes(point: IAutoMovieVector3): IMotionFeaturePromise {
  return {
    type: "touches", a: { type: "joint", bone: "hips" }, b: { type: "world", point: { ...point, y: 0.93 } }, count: 1, within: 0.5,
    during: { type: "between", from: { type: "film", bound: "start" }, to: "arrive" },
  };
}

/** The chest faces a direction of the floor on arrival. */
function faces(along: IAutoMovieVector3): IMotionFeaturePromise {
  return {
    type: "aim", bone: "chest", at: { type: "world", point: { x: along.x * 1_000_000, y: 0, z: along.z * 1_000_000 } },
    during: { type: "at", instants: [{ type: "film", bound: "end" }] }, maximum: 20,
  };
}

/** The walker comes up to a standing person and ends standing there. */
function approach(
  label: string,
  play: IAutoMovieMotionHumanPlay,
  gap: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return beside(label, play, { at: PERSON, yaw: 180, play: AutoMovieMotionHumanEveryday.stand({ hold: 0.5 }) }, gap);
}

/**
 * The walker keeps up with a person who walks away along +Z, and begins the gap away from
 * them on the side their act names. In the middle of that walk they go as fast as the person
 * and fall behind by no more than a quarter of the gap, and they end the gap away on the same side.
 *
 * @param side The direction from the person to the walker.
 */
function pursuit(
  label: string,
  play: IAutoMovieMotionHumanPlay,
  gap: number,
  side: IAutoMovieVector3,
): IMotionFeatureCase {
  const led = (event: string): IMotionFeatureCase.IEvent => ({ type: "event", subject: "b", action: "person", event });
  const from: IAutoMovieVector3 = { x: -side.x * gap, y: 0, z: -side.z * gap };
  return beside(label, play, {
    at: from, yaw: 0, play: Gait.walk({ to: { ...from, z: from.z + 5 }, pace: Pace.SLOW }),
  }, [
    ...["a", "b"].map((subject) => gaitPromises.cruises(
      { at: led, start: led("start"), subject, along: AHEAD }, gaitPromises.SPEED.slow, 1,
    )),
    {
      type: "apart", ...CHESTS, on: "floor", minimum: gap * 0.75, maximum: gap * 1.25,
      during: {
        type: "between",
        from: { type: "share", from: led("start"), to: led("arrive"), share: 0.35 },
        to: { type: "share", from: led("start"), to: led("arrive"), share: 0.65 },
      },
    },
    stops(gap), lies(side),
  ]);
}

function beside(
  label: string,
  play: IAutoMovieMotionHumanPlay,
  person: { at: IAutoMovieVector3; yaw: number; play: IAutoMovieMotionHumanPlay },
  promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name: `gait-${label}`,
    location: here(),
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: person.at, yaw: person.yaw },
    ],
    composition: AutoMovieMotionHumanChain.together([
      { chain: AutoMovieMotionHumanChain.subject("b"), playing: { id: "person", location: here(), ...person.play } },
      { chain: AutoMovieMotionHumanChain.subject("a"), playing: { id: "gait", location: here(), ...play } },
    ] as const),
    promises: [
      { type: "order", instants: ["lastFootfall", "arrive"] },
      ...promises,
      { type: "end", base: "standing" },
    ],
  };
}

const CHESTS = {
  a: { type: "region", region: "sternum" }, b: { type: "region", subject: "b", region: "sternum" },
} as const;

/** The two chests end this far apart across the floor. */
function stops(gap: number): IMotionFeaturePromise {
  return {
    type: "apart", ...CHESTS, during: { type: "at", instants: ["arrive"] }, on: "floor", minimum: gap - 0.02, maximum: gap + 0.02,
  };
}

/** The walker ends on this side of the person: the line to them points there within 45 degrees. */
function lies(along: IAutoMovieVector3): IMotionFeaturePromise {
  return {
    type: "past", point: CHESTS.a, of: CHESTS.b, along, as: "share", during: { type: "at", instants: ["arrive"] },
    minimum: Math.SQRT1_2 - Tolerance.FILM_REFINEMENT,
  };
}

const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** The floor points the walks go to, in world metres. */
const NEAR: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
const FAR: IAutoMovieVector3 = { x: 0, y: 0, z: 10 };
const VIA: IAutoMovieVector3 = { x: 1.5, y: 0, z: 1.5 };
const BENT: IAutoMovieVector3 = { x: 1.5, y: 0, z: 4 };

/** The person approached, 3 m ahead and turned to face the walker. */
const PERSON: IAutoMovieVector3 = { x: 0, y: 0, z: 3 };

/** What the walker approaches: the person's chest. */
const CHEST = { kind: "person", subject: "b", region: "sternum" } as const;

/** The metres an approach is asked to stop short of the person where the act names none. */
const GAP: number = 1;
