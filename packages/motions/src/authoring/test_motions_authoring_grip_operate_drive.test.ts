import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPreparedDrive,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanGrip } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Drive a slider on the hand's stroke clock from its existing joint state.
 *
 * Scenarios:
 *
 * 1. A slider already 120 mm open moves another 80 mm during the stroke.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the articulation's prior state, travel and clock.
 * @evidence contracts/development/testing.md#behavioral-verification Inspects the prepared drive returned by the operation on a single articulated prop.
 * @evidence contracts/development/testing.md#independent-expectations Derives the start, midpoint and end travel from the prior state and requested displacement.
 */
export async function test_motions_authoring_grip_operate_drive(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const position: IAutoMovieVector3 = { x: 0.3, y: 1.1, z: 0.35 };
  const axis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const base: number = 0.12;
  const travel: number = 0.08;
  const slider: IAutoMovieAffordance = {
    id: "slider",
    kind: "slider",
    extent: null,
    travel: 0.4,
    frame: {
      translation: position,
      rotation,
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const prop: IAutoMovieMotionHumanProp = {
    subject: "cabinet",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation },
    points: {
      slider: { point: { ...position, y: position.y + base }, normal: axis },
    },
    affordances: [slider],
    articulate: (state) => ({
      affordances: [
        {
          ...slider,
          frame: {
            ...slider.frame,
            translation: { ...position, y: position.y + (state.slider ?? 0) },
          },
        },
      ],
    }),
  };
  const neutral: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [prop] },
  );
  const state: Readonly<Record<string, number>> = { slider: base };
  const reader: IAutoMovieMotionHumanPropReader = {
    ...neutral.prop(prop.subject),
    state: () => state,
  };
  const plan: IAutoMovieMotionHumanGrip.IOperation =
    AutoMovieMotionHumanGrip.operate(
      {
        ...neutral,
        prop: (name) => (name === prop.subject ? reader : neutral.prop(name)),
      },
      {
        kind: {
          kind: "slider",
          at: { kind: "prop", subject: prop.subject, point: slider.id },
          travel,
        },
      },
    );
  assert.equal(plan.drives.length, 1);
  const drive: IAutoMovieMotionHumanPreparedDrive = plan.drives[0]!;
  const start: number =
    plan.events.find((event) => event.name === "strokeStart")!.time;
  const end: number =
    plan.events.find((event) => event.name === "strokeEnd")!.time;
  const { times, width, degree, coefficients } = drive.travel;
  TestValidator.predicate(
    "the slider advances from the existing joint's state on the hand's clock",
    drive.prop === prop.subject &&
      drive.articulation === slider.id &&
      width === 1 &&
      times.length === 2 &&
      coefficients.length === degree + 1 &&
      nclose(times[0]!, start, 1e-12) &&
      nclose(times[1]!, end, 1e-12) &&
      [0, 0.5, 1].every((share: number): boolean => {
        const elapsed: number = (end - start) * share;
        const value: number = coefficients.reduce(
          (sum, coefficient, power) => sum + coefficient * elapsed ** power,
          0,
        );
        return nclose(value, base + travel * share, 1e-12);
      }),
  );
}
