import { AutoMovieArchetypeBasketballHoop } from "@automovie/archetypes";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanCanonicalBody,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanObject,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { MOTION_HUMAN_PEOPLE } from "../../../../tooling/test-runner/src/support/people/MOTION_HUMAN_PEOPLE";

/**
 * A hook grip wraps a thin round bar: the hoop's rim, the canonical hang.
 *
 * Scenarios, on the body sweep and an athlete, with a stock basketball hoop
 * whose rim metal is about 18 mm across:
 *
 * 1. `AutoMovieMotionHumanGrip.prepareAt` reads without a refusal when either
 *    hand hooks `rim`, `rimLeft` or `rimRight`.
 * 2. Every closing digit ends on or outside the bar: each gap is at least 0.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the bar, the grip kind, both hands and bodies and the gap identity.
 * @evidence contracts/development/testing.md#behavioral-verification Resolves the public grip owner on a stock archetype's affordances.
 * @evidence contracts/development/testing.md#independent-expectations The bar is thinner than the hand's span and the solid's boundary sets the lower gap bound at zero.
 */
export function test_motions_authoring_hand_closed_hook_bar(): void {
  const hoop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "hoop",
    AutoMovieArchetypeBasketballHoop.create(),
    { at: { x: 0, y: 0, z: 0.9 }, yaw: 180 },
  );
  const bodies: (readonly [string, IAutoMovieMotionHumanBody])[] = [
    ...motionHumanBody.SWEEP.map(
      (name: motionHumanBody.Name): readonly [string, IAutoMovieMotionHumanBody] =>
        [name, motionHumanBody(name)],
    ),
    ["athlete", athlete()],
  ];
  for (const [name, body] of bodies) {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      { props: [hoop] },
    );
    for (const site of ["rim", "rimLeft", "rimRight"] as const)
      for (const side of ["left", "right"] as const) {
        const read = AutoMovieMotionHumanGrip.prepareAt(context, {
          target: { type: "site", entity: "hoop", site },
          side,
          grip: "hook",
        });
        const held: IAutoMovieMotionHumanGrip.IHeld = read(0);
        const gaps: (number | undefined)[] = Object.values(held.closure.gaps);
        TestValidator.predicate(
          `${name} ${side} hand on ${site}: every closing digit ends on or outside the bar`,
          gaps.some((gap) => gap !== undefined) &&
            gaps.every((gap) => (gap ?? 0) >= 0),
        );
      }
  }
}

/*
 * A basketball player's build: a 1.93 m man at 11 % body fat, every other
 * body measure the survey's default for that stature and sex, as a
 * production casts one; the head is the average man's.
 */
function athlete(): IAutoMovieMotionHumanBody {
  const prepared: IAutoMovieHumanCanonicalBody.IBody =
    AutoMovieHumanCanonicalBody.prepare(
      {
        body: { anatomy: { sex: "male", stature: 1930, bodyFatPercentage: 11 } },
        head: MOTION_HUMAN_PEOPLE["m-average"].params.head,
      },
      { mass: 92, id: "athlete" },
    );
  return AutoMovieMotionHumanBody.create(
    prepared.skeleton,
    prepared.profile,
    prepared.anthropometry,
  );
}
