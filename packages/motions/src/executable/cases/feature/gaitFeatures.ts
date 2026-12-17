import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Every gait takes the body to the floor point it was given and stands there,
 * and an approach stops short of its target, the chest a named gap from it.
 */
export function gaitFeatures(): readonly IMotionFeatureCase[] {
  return [
    gait(
      "tiptoe",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "tiptoe",
        template: AutoMovieMotionHumanGait.tiptoe,
        params: { to: NEAR },
      }),
      NEAR,
    ),
    gait(
      "stroll",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "stroll",
        template: AutoMovieMotionHumanGait.stroll,
        params: { to: NEAR },
      }),
      NEAR,
    ),
    gait(
      "hurry",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "hurry",
        template: AutoMovieMotionHumanGait.hurry,
        params: { to: NEAR },
      }),
      NEAR,
    ),
    gait(
      "trudge",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "trudge",
        template: AutoMovieMotionHumanGait.trudge,
        params: { to: NEAR },
      }),
      NEAR,
    ),
    gait(
      "swagger",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "swagger",
        template: AutoMovieMotionHumanGait.swagger,
        params: { to: NEAR },
      }),
      NEAR,
    ),
    ...(["slow", "normal", "fast"] as const).map((pace) =>
      gait(
        `walk-${pace}`,
        AutoMovieMotionHumanChain.subject("a").play({
          name: "walk",
          template: AutoMovieMotionHumanGait.walk,
          params: { to: NEAR, pace },
        }),
        NEAR,
      ),
    ),
    gait(
      "walk-path",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "walk",
        template: AutoMovieMotionHumanGait.walk,
        params: {
          to: BENT,
          via: [VIA],
          face: 90,
          stride: 0.9,
          armSwing: 1.5,
          elbows: 10,
        },
      }),
      BENT,
    ),
    gait(
      "jog",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "jog",
        template: AutoMovieMotionHumanGait.jog,
        params: { to: FAR },
      }),
      FAR,
    ),
    gait(
      "sprint",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "sprint",
        template: AutoMovieMotionHumanGait.sprint,
        params: { to: FAR },
      }),
      FAR,
    ),
    ...(["jog", "run", "sprint"] as const).map((pace) =>
      gait(
        `run-${pace}`,
        AutoMovieMotionHumanChain.subject("a").play({
          name: "run",
          template: AutoMovieMotionHumanGait.run,
          params: { to: FAR, pace },
        }),
        FAR,
      ),
    ),
    approach(
      "approach",
      {
        name: "approach",
        template: AutoMovieMotionHumanGait.approach,
        params: { target: PERSON_SHOULDER, at: GAP },
      },
      [
        {
          type: "apart",
          a: { type: "region", region: "sternum" },
          b: { type: "region", subject: "b", region: "sternum" },
          during: { type: "at", instants: ["arrive"] },
          on: "floor",
          minimum: GAP - 0.02,
          maximum: GAP + 0.02,
        },
      ],
    ),
    approach(
      "follow",
      {
        name: "follow",
        template: AutoMovieMotionHumanGait.follow,
        params: { target: PERSON_SHOULDER },
      },
      [],
    ),
    approach(
      "escort",
      {
        name: "escort",
        template: AutoMovieMotionHumanGait.escort,
        params: { target: PERSON_SHOULDER },
      },
      [],
    ),
    approach(
      "confront",
      {
        name: "confront",
        template: AutoMovieMotionHumanGait.confront,
        params: { target: PERSON_SHOULDER },
      },
      [],
    ),
  ];
}

/** The walker's hips stand on the point they were sent to, at `arrive`. */
function gait(
  label: string,
  chain: AutoMovieMotionHumanChain,
  to: IAutoMovieVector3,
): IMotionFeatureCase {
  return {
    name: `gait-${label}`,
    performers: [{ subject: "a", body: "m-average" }],
    composition: chain.node,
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
function approach<Params extends object>(
  label: string,
  playing: AutoMovieMotionHumanChain.IPart<Params>["playing"],
  gap: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name: `gait-${label}`,
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: PERSON, yaw: 180 },
    ],
    composition: AutoMovieMotionHumanChain.together([
      {
        chain: AutoMovieMotionHumanChain.subject("b"),
        playing: {
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.5 },
        },
      },
      { chain: AutoMovieMotionHumanChain.subject("a"), playing },
    ] as const).node,
    promises: [
      { type: "order", instants: ["lastFootfall", "arrive"] },
      ...gap,
      { type: "end", base: "standing" },
    ],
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
