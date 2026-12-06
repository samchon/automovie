import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanVariationProfile,
  IAutoMovieMotionHumanVariationProfiled,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanVariation,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Pins the measured comfortable pace and the rig proportions of body profiles.
 *
 * Scenarios:
 *
 * 1. Each cohort reproduces the cited step length and cadence, and its heel
 *    width when available. Each result cites the source of those measurements.
 * 2. Omitted values select the declared cohorts. A different seed and skill
 *    reproduce a cohort. The prosthetic side selects which stance is shortened.
 * 3. The proportions follow the supplied rig and the gait normalizes spatial
 *    measurements to that rig's hip height.
 * 4. Adjacent age, week and BMI inputs outside the supported cohorts report
 *    their parameter and the given value.
 * 5. The average adult's ordinary route reads the same timing and steps after
 *    preparing and using a body profile on another route.
 *
 */
export async function test_motions_authoring_variation_profile(): Promise<void> {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
  );
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: { x: 0, y: 0, z: 3 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  const ordinary: IAutoMovieMotionHumanBase.IRouted =
    AutoMovieMotionHumanBase.route(context, { target });

  const measured: readonly IExpectedProfile[] = [
    {
      input: { kind: "toddler", age: 2 },
      step: 0.34,
      cadence: 60 / 0.38,
      width: 0.09,
      citation: "0285558",
    },
    {
      input: { kind: "child", age: 3 },
      step: 0.38,
      cadence: 60 / 0.38,
      width: 0.08,
      citation: "0285558",
    },
    {
      input: { kind: "child", age: 4 },
      step: 0.483,
      cadence: 148.5,
      citation: "children9081150",
    },
    {
      input: { kind: "child", age: 5 },
      step: 0.545,
      cadence: 140,
      width: 0.078,
      citation: "2010.09.017",
    },
    {
      input: { kind: "child", age: 6 },
      step: 0.581,
      cadence: 136.6,
      width: 0.078,
      citation: "2010.09.017",
    },
    {
      input: { kind: "child", age: 7 },
      step: 0.597,
      cadence: 133.1,
      width: 0.085,
      citation: "2010.09.017",
    },
    {
      input: { kind: "child", age: 8 },
      step: 0.631,
      cadence: 130.8,
      width: 0.08,
      citation: "2010.09.017",
    },
    {
      input: { kind: "child", age: 9 },
      step: 0.631,
      cadence: 125.8,
      width: 0.089,
      citation: "2010.09.017",
    },
    {
      input: { kind: "child", age: 10 },
      step: 0.674,
      cadence: 123.4,
      width: 0.091,
      citation: "2010.09.017",
    },
    {
      input: { kind: "child", age: 11 },
      step: 0.687,
      cadence: 119.9,
      width: 0.09,
      citation: "2010.09.017",
    },
    {
      input: { kind: "child", age: 12.99 },
      step: 0.726,
      cadence: 114.6,
      width: 0.087,
      citation: "2010.09.017",
    },
    {
      input: { kind: "elderly", age: 60 },
      step: 0.5515,
      cadence: 106.31,
      width: 0.0954,
      citation: "PMC11824536",
    },
    {
      input: { kind: "elderly", age: 70 },
      step: 0.5169,
      cadence: 104.47,
      width: 0.0976,
      citation: "PMC11824536",
    },
    {
      input: { kind: "elderly", age: 80 },
      step: 0.4568,
      cadence: 102.01,
      width: 0.1003,
      citation: "PMC11824536",
    },
    {
      input: { kind: "prosthetic" },
      step: 0.6669,
      cadence: 103.7823,
      width: 0.1299,
      citation: "jcm11102683",
    },
    {
      input: { kind: "prosthetic", level: "aboveKnee" },
      step: 0.65075,
      cadence: 100.7493,
      width: 0.1651,
      citation: "jcm11102683",
    },
    {
      input: { kind: "pregnant", week: 12 },
      step: 0.705,
      cadence: 119.9,
      citation: "0209766",
    },
    {
      input: { kind: "pregnant", week: 25 },
      step: 0.63,
      cadence: 120 / 1.081,
      width: 0.096,
      citation: "PMC3572696",
    },
    {
      input: { kind: "pregnant", week: 38.4 },
      step: 0.617,
      cadence: 120 / 1.091,
      width: 0.101,
      citation: "PMC3572696",
    },
    {
      input: { kind: "obese", bmi: 30 },
      step: 0.67,
      cadence: 120,
      citation: "oby.20514",
    },
    {
      input: { kind: "obese", bmi: 35 },
      step: 0.63,
      cadence: 109,
      citation: "oby.20514",
    },
    {
      input: { kind: "obese", bmi: 40 },
      step: 0.645,
      cadence: 109,
      citation: "oby.20514",
    },
  ];
  for (const expected of measured) {
    const { gait, speed, width, uses } = AutoMovieMotionHumanVariation.profile(
      context,
      expected.input,
    );
    const hip: number = context.body.measure.hipHeight;
    const step: number = gait.step(gait.froude) * hip;
    const cadence: number = (60 * speed) / step;
    const label: string = JSON.stringify(expected.input);
    TestValidator.predicate(
      `${label} matches the published preferred step and cadence`,
      nclose(step, expected.step, 1e-9) &&
        nclose(cadence, expected.cadence, 1e-9) &&
        nclose(Math.sqrt(gait.froude * 9.80665 * hip), speed, 1e-9),
    );
    TestValidator.predicate(
      `${label} reports step and cadence provenance`,
      [uses[0], uses[1]].every(
        (use): boolean =>
          use?.source.type === "cited" && use.source.citation.includes(expected.citation),
      ) &&
        nclose(uses.find((use) => use.key === "variation.profile.step")!.value, expected.step, 1e-9) &&
        nclose(uses.find((use) => use.key === "variation.profile.cadence")!.value, expected.cadence, 1e-9),
    );
    TestValidator.predicate(
      `${label} uses the measured or ordinary heel-track width`,
      nclose(width, expected.width ?? hip * 0.1, 1e-9) &&
        nclose(gait.width! * hip, width, 1e-9) &&
        uses.some((use) => use.key === "variation.profile.width") === (expected.width !== undefined),
    );
  }

  const defaults: readonly IAutoMovieMotionHumanVariationProfile[] = [
    { kind: "toddler", age: 2.5 },
    { kind: "child", age: 8 },
    { kind: "elderly", age: 75 },
    { kind: "prosthetic", level: "belowKnee", side: "right" },
    { kind: "pregnant", week: 36 },
    { kind: "obese", bmi: 35 },
  ];
  const replay: IAutoMovieMotionHumanActionContext = {
    ...context,
    styleSeed: "second performer",
    skill: motionActionContext.skill(0, "another take"),
    random: motionActionContext.random(
      "another take",
      context.subject,
      "walk",
      3,
    ),
  };
  for (const explicit of defaults) {
    const implicit: IAutoMovieMotionHumanVariationProfiled =
      AutoMovieMotionHumanVariation.profile(context, { kind: explicit.kind });
    const chosen: IAutoMovieMotionHumanVariationProfiled =
      AutoMovieMotionHumanVariation.profile(replay, explicit);
    TestValidator.predicate(
      `${explicit.kind} has a deterministic default cohort`,
      nclose(implicit.speed, chosen.speed, 0) &&
        nclose(implicit.width, chosen.width, 0) &&
        nclose(implicit.gait.step(implicit.gait.froude), chosen.gait.step(chosen.gait.froude), 0) &&
        implicit.gait.limp?.side === chosen.gait.limp?.side,
    );
  }
  const prosthetic: IAutoMovieMotionHumanVariationProfiled =
    AutoMovieMotionHumanVariation.profile(context, {
      kind: "prosthetic",
      level: "aboveKnee",
      side: "left",
    });
  TestValidator.predicate(
    "the shorter measured transfemoral stance is mapped to the selected side",
    prosthetic.gait.limp?.side === "left" &&
      nclose(prosthetic.gait.limp.share, 0.0913 / 1.5227, 1e-9) &&
      nclose(prosthetic.gait.swing, 2 - (1.5227 * 100.7493) / 120, 1e-9),
  );

  const other: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("f-small"),
    {},
  );
  const { measure, skeleton, surfaces } = other.body;
  const head: IAutoMovieResolvedBone = AutoMovieEngineKinematics.prepareResolvePose(
    skeleton,
  )({ skeleton: skeleton.id, root: null, joints: [] }).find(
    (bone: IAutoMovieResolvedBone): boolean => bone.bone === "head",
  )!;
  const crownY: number = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    surfaces.regions.crown,
  )(head).y;
  const chinY: number = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    surfaces.regions.chin,
  )(head).y;
  const profile: IAutoMovieMotionHumanVariationProfiled =
    AutoMovieMotionHumanVariation.profile(other, { kind: "elderly" });
  const { gait, proportions } = profile;
  TestValidator.predicate(
    "the proportions are the prepared rig landmarks divided by stature",
    nclose(proportions.head * measure.stature, crownY - chinY) &&
      nclose(proportions.shoulders * measure.stature, 2 * measure.shoulderHalfWidth) &&
      nclose(proportions.arm * measure.stature, measure.hand + measure.forearm + measure.upperArm) &&
      nclose(proportions.trunk * measure.stature, measure.shoulderHeight - measure.hipHeight) &&
      nclose(proportions.leg * measure.stature, measure.hipHeight) &&
      nclose(gait.step(gait.froude) * measure.hipHeight, 0.5169) &&
      nclose(gait.swing, 2 * 0.3487),
  );

  const refused: readonly [IAutoMovieMotionHumanVariationProfile, string, number][] = [
    [{ kind: "toddler", age: 1.99 }, "age", 1.99],
    [{ kind: "toddler", age: 3 }, "age", 3],
    [{ kind: "child", age: 13 }, "age", 13],
    [{ kind: "elderly", age: 90 }, "age", 90],
    [{ kind: "pregnant", week: 29.2 }, "week", 29.2],
    [{ kind: "pregnant", week: 38.5 }, "week", 38.5],
    [{ kind: "obese", bmi: 29.99 }, "bmi", 29.99],
  ];
  for (const [input, axis, value] of refused) {
    const error: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => AutoMovieMotionHumanVariation.profile(context, input),
    );
    TestValidator.predicate(
      `${input.kind} refuses ${axis} ${value} with an actionable bound`,
      error?.kind === "parameter" &&
        error.axis === axis &&
        error.value === value &&
        error.feasible !== null &&
        error.fix.length > 0,
    );
  }

  const profiled: IAutoMovieMotionHumanBase.IRouted =
    AutoMovieMotionHumanBase.route(context, {
      target,
      gait: AutoMovieMotionHumanVariation.profile(context, { kind: "elderly" })
        .gait,
    });
  const replayed: IAutoMovieMotionHumanBase.IRouted =
    AutoMovieMotionHumanBase.route(context, { target, gait: {} });
  TestValidator.predicate(
    "using a slower profile leaves the default adult route at its own pace",
    profiled.duration > ordinary.duration &&
      replayed.steps === ordinary.steps &&
      nclose(replayed.duration, ordinary.duration, 0) &&
      nclose(replayed.lastFootfall, ordinary.lastFootfall, 0),
  );
}

/** An independent preferred-pace observation from a published cohort. */
interface IExpectedProfile {
  input: IAutoMovieMotionHumanVariationProfile;
  step: number;
  cadence: number;
  width?: number;
  citation: string;
}
