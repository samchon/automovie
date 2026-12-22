import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanPace as Pace } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanPace";
import { AutoMovieMotionHumanProxemics as Proxemics } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanProxemics";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { need } from "./need";

interface IGaitStage {
  tiptoe?: Omit<Parameters<typeof AutoMovieMotionHumanGait.tiptoe>[0], "to">;
  stroll?: Omit<Parameters<typeof AutoMovieMotionHumanGait.stroll>[0], "to">;
  hurry?: Omit<Parameters<typeof AutoMovieMotionHumanGait.hurry>[0], "to">;
  trudge?: Omit<Parameters<typeof AutoMovieMotionHumanGait.trudge>[0], "to">;
  swagger?: Omit<Parameters<typeof AutoMovieMotionHumanGait.swagger>[0], "to">;
}

/**
 * Every gait takes the body to the floor point it was given and stands there,
 * and an approach stops short of its target, the chest a named gap from it.
 */
export function gaitFeatures(stage: IGaitStage = {}): readonly IMotionFeatureCase[] {
  return [
    gait(
      "tiptoe",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "tiptoe",
        location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 20, column: 9 },
        ...AutoMovieMotionHumanGait.tiptoe({
          ...need(stage.tiptoe, "gait-tiptoe needs authored gait step and posture parameters."),
          to: NEAR,
        }),
      }),
      NEAR,
    ),
    gait(
      "stroll",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "stroll",
        location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 29, column: 9 },
        ...AutoMovieMotionHumanGait.stroll({
          ...need(stage.stroll, "gait-stroll needs authored stride parameters."),
          to: NEAR,
        }),
      }),
      NEAR,
    ),
    gait(
      "hurry",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "hurry",
        location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 38, column: 9 },
        ...AutoMovieMotionHumanGait.hurry({
          ...need(stage.hurry, "gait-hurry needs authored stride parameters."),
          to: NEAR,
        }),
      }),
      NEAR,
    ),
    gait(
      "trudge",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "trudge",
        location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 47, column: 9 },
        ...AutoMovieMotionHumanGait.trudge({
          ...need(stage.trudge, "gait-trudge needs authored stride parameters."),
          to: NEAR,
        }),
      }),
      NEAR,
    ),
    gait(
      "swagger",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "swagger",
        location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 56, column: 9 },
        ...AutoMovieMotionHumanGait.swagger({
          ...need(stage.swagger, "gait-swagger needs authored carriage parameters."),
          to: NEAR,
        }),
      }),
      NEAR,
    ),
    ...([["slow", Pace.SLOW], ["normal", Pace.NORMAL], ["fast", Pace.FAST]] as const).map(([name, pace]) =>
      gait(
        `walk-${name}`,
        AutoMovieMotionHumanChain.subject("a").play({
          id: "walk",
          location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 66, column: 11 },
          ...AutoMovieMotionHumanGait.walk({ to: NEAR, pace }),
        }),
        NEAR,
      ),
    ),
    gait(
      "walk-path",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "walk",
        location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 76, column: 9 },
        ...AutoMovieMotionHumanGait.walk({
          to: BENT,
          via: [VIA],
          face: 90,
          stride: 0.9,
          armSwing: 1.5,
          elbows: 10,
        }),
      }),
      BENT,
    ),
    gait(
      "jog",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "jog",
        location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 92, column: 9 },
        ...AutoMovieMotionHumanGait.jog({ to: FAR }),
      }),
      FAR,
    ),
    gait(
      "sprint",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "sprint",
        location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 101, column: 9 },
        ...AutoMovieMotionHumanGait.sprint({ to: FAR }),
      }),
      FAR,
    ),
    ...([["jog", Pace.JOG], ["run", Pace.RUN], ["sprint", Pace.SPRINT]] as const).map(([name, pace]) =>
      gait(
        `run-${name}`,
        AutoMovieMotionHumanChain.subject("a").play({
          id: "run",
          location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 111, column: 11 },
          ...AutoMovieMotionHumanGait.run({ to: FAR, pace }),
        }),
        FAR,
      ),
    ),
    approach(
      "approach",
      {
        id: "approach",
        location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 121, column: 9 },
        ...AutoMovieMotionHumanGait.approach({ target: PERSON_SHOULDER, at: GAP }),
      },
      [stops(GAP)],
    ),
    approach(
      "follow",
      {
        id: "follow",
        location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 140, column: 9 },
        ...AutoMovieMotionHumanGait.follow({ target: PERSON_SHOULDER }),
      },
      // The person faces the walker's start, so their back is beyond them.
      [stops(Proxemics.SOCIAL), lies({ x: 0, y: 0, z: 1 })],
    ),
    approach(
      "escort",
      {
        id: "escort",
        location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 149, column: 9 },
        ...AutoMovieMotionHumanGait.escort({ target: PERSON_SHOULDER }),
      },
      // The left of a person who faces -Z.
      [stops(Proxemics.PERSONAL), lies({ x: -1, y: 0, z: 0 })],
    ),
    approach(
      "confront",
      {
        id: "confront",
        location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 158, column: 9 },
        ...AutoMovieMotionHumanGait.confront({ target: PERSON_SHOULDER }),
      },
      [stops(Proxemics.FACE_TO_FACE), lies({ x: 0, y: 0, z: -1 })],
    ),
  ];
}

/** The walker's hips stand on the point they were sent to, at `arrive`. */
function gait(
  label: string,
  chain: AutoMovieMotionHumanChainCore,
  to: IAutoMovieVector3,
): IMotionFeatureCase {
  return {
    name: `gait-${label}`,
    location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 174, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: chain,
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
      { type: "end", base: "standing" },
    ],
  };
}

/**
 * The walker comes up to a standing person, ends standing, and keeps whatever
 * the approach itself promises of the gap.
 */
function approach(
  label: string,
  playing: AutoMovieMotionHumanChain.IPart["playing"],
  gap: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name: `gait-${label}`,
    location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 203, column: 5 },
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: PERSON, yaw: 180 },
    ],
    composition: AutoMovieMotionHumanChain.together([
      {
        chain: AutoMovieMotionHumanChain.subject("b"),
        playing: {
          id: "stand",
          location: { file: "packages/motions/src/executable/cases/feature/gaitFeatures.ts", line: 213, column: 11 },
          ...AutoMovieMotionHumanEveryday.stand({ hold: 0.5 }),
        },
      },
      { chain: AutoMovieMotionHumanChain.subject("a"), playing },
    ] as const),
    promises: [
      { type: "order", instants: ["lastFootfall", "arrive"] },
      ...gap,
      { type: "end", base: "standing" },
    ],
  };
}

/** The two chests end this far apart across the floor. */
function stops(gap: number): IMotionFeaturePromise {
  return {
    type: "apart",
    a: { type: "region", region: "sternum" },
    b: { type: "region", subject: "b", region: "sternum" },
    during: { type: "at", instants: ["arrive"] },
    on: "floor",
    minimum: gap - 0.02,
    maximum: gap + 0.02,
  };
}

/** The walker ends on this side of the person, most of the gap in that direction. */
function lies(along: IAutoMovieVector3): IMotionFeaturePromise {
  return {
    type: "past",
    point: { type: "region", region: "sternum" },
    of: { type: "region", subject: "b", region: "sternum" },
    along,
    during: { type: "at", instants: ["arrive"] },
    minimum: 0.5,
  };
}

/** The floor points the walks go to, in world metres. */
const NEAR: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
const FAR: IAutoMovieVector3 = { x: 0, y: 0, z: 10 };
const VIA: IAutoMovieVector3 = { x: 1.5, y: 0, z: 1.5 };
const BENT: IAutoMovieVector3 = { x: 1.5, y: 0, z: 4 };

/** The person approached, 3 m ahead and turned to face the walker. */
const PERSON: IAutoMovieVector3 = { x: 0, y: 0, z: 3 };

/** What the walker approaches: the standing person's chest. */
const PERSON_SHOULDER = {
  kind: "person",
  subject: "b",
  region: "sternum",
} as const;

/** The metres the approach is asked to stop short of the person. */
const GAP: number = 1;
