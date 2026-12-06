import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanFootLowest } from "../internal/foot-support/prepareHumanFootLowest";
import { prepareReadHumanFoot } from "../internal/foot-support/prepareReadHumanFoot";
import { humanFixture } from "../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/** The sampling step, seconds. */
const STEP: number = 1 / 60;

/**
 * A travel of short steps (`AutoMovieMotionHumanBase.travel`) keeps its
 * planted soles on the floor, leaves the floor nearly flat and does not dip
 * the pelvis, while a travel of full steps keeps the inverted pendulum's bob.
 * Each route is measured by `AutoMovieMotionHumanBase.route` and travelled
 * over a phase of exactly its seconds.
 *
 * On HEAD f8a0b55fa, a 15 cm walk (three steps of at most 7.5 cm) dipped the
 * root 39 mm below its start, because the pelvis bob kept the full step's
 * 4.5 cm excursion at any step length. Its toe-off kept the full step's 55°
 * push, so the flat-toed sole fell 47 mm below the floor. Both failed the
 * bounds below.
 *
 * Scenarios:
 *
 * 1. A 15 cm walk never lowers the root more than 10 mm below where it starts.
 *    A leg of length l vaulting a step s lifts the hip `l - sqrt(l^2 -
 *    (s/2)^2)`: 0.8 mm for a 7.5 cm step on a 0.85 m leg.
 * 2. A 1.5 m walk of full steps lowers the root at least 20 mm at double
 *    support: half of Perry and Burnfield's 4 to 5 cm excursion.
 * 3. In both walks, each foot's lowest displayed sole point never goes below
 *    the floor by more than 2 mm, and lies within 2 mm of it while the foot's
 *    plant window is open.
 * 4. In the 15 cm walk, the flat-toed sole (`humanFootLowest`, toes held in
 *    line with the foot) never goes 5 mm below the floor. A 7.5 cm step's push
 *    is `asin(sin 55° x 0.011) = 0.5°`, about 0.6 mm at the toe tip.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the walks, the measured points and the bounds with their derivations.
 * @evidence contracts/development/testing.md#behavioral-verification Plans each walk through the public travel owner and reads its displayed bones over time.
 * @evidence contracts/development/testing.md#independent-expectations The bounds come from the inverted pendulum's closed-form excursion and Perry and Burnfield's measured excursion, not from the planner.
 */
export async function test_motions_authoring_step_short(): Promise<void> {
  for (const name of humanFixture.NAMES) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
    const short: IWalk = walk(body, 0.15);
    TestValidator.predicate(
      `${name}: a walk of short steps does not dip the root`,
      short.dip <= 0.01,
    );
    TestValidator.predicate(
      `${name}: short steps leave the floor nearly flat`,
      short.flatToed >= -0.005,
    );
    const full: IWalk = walk(body, 1.5);
    TestValidator.predicate(
      `${name}: a walk of full steps keeps its bob`,
      full.dip >= 0.02,
    );
    for (const [label, measured] of [
      ["short", short],
      ["full", full],
    ] as const) {
      TestValidator.predicate(
        `${name}: no sole of the ${label} walk goes below the floor`,
        measured.lowest >= -FLOOR,
      );
      TestValidator.predicate(
        `${name}: every planted sole of the ${label} walk bears on the floor`,
        measured.planted <= FLOOR,
      );
    }
  }
}

/** How far a sole may sit off the floor and still bear, metres. */
const FLOOR: number = 0.002;

/** What one walk's samples measured. */
interface IWalk {
  /** The root's greatest fall below its first height, metres. */
  dip: number;

  /** The lowest displayed sole point of either foot, metres. */
  lowest: number;

  /** The largest distance from the floor of a sole inside its plant window, metres. */
  planted: number;

  /** The lowest flat-toed sole point of either foot, metres. */
  flatToed: number;
}

/**
 * Travel straight ahead from a quiet stand, over a phase of the route's own
 * seconds, and sample it.
 *
 * @param body The body.
 * @param distance How far ahead the travel ends, metres.
 * @returns The measurements.
 */
function walk(body: IAutoMovieMotionHumanBody, distance: number): IWalk {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const route: IAutoMovieMotionHumanBase.IRoute = {
    target: {
      type: "world",
      transform: {
        position: { x: 0, y: 0, z: distance },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  };
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "walk",
        length: AutoMovieMotionHumanBase.route(context, route).duration,
        fixed: true,
      },
    ],
  });
  const base = AutoMovieMotionHumanBase.travel(context, {
    ...route,
    phases,
    start: "walk",
    end: "end",
  });
  const plan = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  const sample = (time: number) => read(
    time,
    [],
    undefined,
    context.entry.posture,
  );
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const readFoot = prepareReadHumanFoot(body);
  const flat = {
    left: prepareHumanFootLowest(body, "left"),
    right: prepareHumanFootLowest(body, "right"),
  };
  const first: number = sample(0).root.y;
  const out: IWalk = {
    dip: 0,
    lowest: Infinity,
    planted: 0,
    flatToed: Infinity,
  };
  for (let t: number = 0; t <= plan.end; t += STEP) {
    const posture: IAutoMovieMotionHumanPosture = sample(t);
    const bones = body.poseResolution.resolveMap(display(posture));
    const feet = readFoot(bones);
    out.dip = Math.max(out.dip, first - posture.root.y);
    for (const side of ["left", "right"] as const) {
      const sole: number = Math.min(
        ...feet
          .base([side])
          .map(({ y }) => y),
      );
      out.lowest = Math.min(out.lowest, sole);
      if (planted(plan, side, t / plan.end))
        out.planted = Math.max(out.planted, Math.abs(sole));
      const foot: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
      out.flatToed = Math.min(
        out.flatToed,
        flat[side]({
          ankle: foot.worldPosition,
          rotation: foot.worldRotation,
        }),
      );
    }
  }
  return out;
}

/**
 * Whether a foot's plant window is open at a share of the plan.
 *
 * @param plan The plan.
 * @param side The foot.
 * @param share The share of the plan's duration.
 * @returns Whether a plant window of that foot contains the share.
 */
function planted(
  plan: IAutoMovieMotionHumanPrepared,
  side: AutoMovieHumanSide,
  share: number,
): boolean {
  return plan.contacts.some(
    (window: IAutoMovieMotionHumanPreparedContact): boolean =>
      window.part === `${side}Foot` &&
      window.kind === "plant" &&
      share >= window.start &&
      share <= window.end,
  );
}
