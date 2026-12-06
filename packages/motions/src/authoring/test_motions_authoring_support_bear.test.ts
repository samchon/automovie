import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBearing,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import {
  prepareStandPosture,
} from "../internal/locomotion/prepareStandPosture";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * `AutoMovieMotionHumanBearing.bear` records a body part bearing on a surface:
 * its contact window on the support the target names, its slot claim on an
 * entity's site, and the refusal of a bearing that would leave the body
 * unsupported.
 *
 * Scenarios:
 *
 * 1. The seat bones bearing on a chair's `seat` site from `contact` (1 s of 4 s)
 *    past the action: one `seat` contact window from share 0.25 to 1 on the
 *    chair's `seat` point, and a `seat` claim by the pelvis from 1 s without
 *    end. The part writes no channel: it has no primitive, and its window is
 *    one the part holds without a channel.
 * 2. The back bearing on a world wall frame from `contact` to `release` (3 s): a
 *    `bear` window on the ground support from 0.25 to 0.75 and no claim.
 * 3. A bearing that ends inside the action while it replaces both standing feet,
 *    every entry support, is refused with `base` on `replaces`; one that bears
 *    past the action is not.
 * 4. A held prop's point no hand holds is refused with `participant` on
 *    `effector.prop`; a worn prop's point with `parameter` on `effector`.
 * 5. A half-head load contributes half its measured mass fraction.
 */
export async function test_motions_authoring_support_bear(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const context: IAutoMovieMotionHumanActionContext<object> = {
    ...motionActionContext(body, {}, { subject: "a", posture: rest }),
    performer: (): never => {
      throw new Error("no performer");
    },
  };
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "opening", length: 1, fixed: true },
      { name: "contact", length: 2, fixed: true },
      { name: "release", length: 1, fixed: true },
    ],
  });

  // 1. The seat on a chair.
  const seated: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBearing.bear(context, {
      effector: { type: "pelvis" },
      target: { type: "site", entity: "chair", site: "seat" },
      phases,
      start: "contact",
    });
  const window: IAutoMovieMotionHumanPreparedContact | undefined =
    seated.contacts?.[0];
  TestValidator.predicate(
    "seat contact and claim",
    seated.tracks.length === 0 &&
      seated.contacts?.length === 1 &&
      window !== undefined &&
      window.part === "seat" &&
      window.kind === "seat" &&
      window.start === 0.25 &&
      window.end === 1 &&
      window.support.kind === "prop" &&
      window.support.subject === "chair" &&
      window.support.point === "seat" &&
      seated.claims.length === 1 &&
      seated.claims[0]!.role === "seat" &&
      seated.claims[0]!.holder.effector === "pelvis" &&
      seated.claims[0]!.start === 1 &&
      seated.claims[0]!.end === Infinity,
  );

  // 2. The back on a wall.
  const leaning: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBearing.bear(context, {
      effector: { type: "back" },
      target: {
        type: "world",
        transform: {
          position: { x: 0, y: 1.2, z: -0.3 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      phases,
      start: "contact",
      end: "release",
      load: { type: "segments", segments: ["head"], share: 0.5 },
    });
  const headMass: number = body.massModel.segments.find(
    ({ bone }) => bone === "head",
  )!.mass;
  const back: IAutoMovieMotionHumanPreparedContact | undefined =
    leaning.contacts?.[0];
  TestValidator.predicate(
    "back contact on the ground support, no claim",
    back !== undefined &&
      back.kind === "bear" &&
      back.support.kind === "ground" &&
      back.start === 0.25 &&
      back.end === 0.75 &&
      nclose(back.load ?? -1, headMass / (2 * body.massModel.mass), 1e-12) &&
      leaning.claims.length === 0,
  );

  // 3. Unsupported.
  const replaces: readonly IAutoMovieMotionHumanEffector[] = [
    { type: "foot", side: "left" },
    { type: "foot", side: "right" },
  ];
  let refused: boolean = false;
  try {
    AutoMovieMotionHumanBearing.bear(context, {
      effector: { type: "back" },
      target: {
        type: "world",
        transform: {
          position: { x: 0, y: 1, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      phases,
      start: "contact",
      end: "release",
      replaces,
    });
  } catch (error) {
    refused =
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "base" &&
      error.axis === "replaces";
  }
  TestValidator.predicate("bearing that leaves no support is refused", refused);
  const past: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBearing.bear(context, {
      effector: { type: "back" },
      target: {
        type: "world",
        transform: {
          position: { x: 0, y: 1, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      phases,
      start: "contact",
      replaces,
    });
  TestValidator.predicate(
    "bearing past the action keeps a support",
    past.contacts?.length === 1,
  );

  // 4. Prop points: a held prop no hand holds, and a worn one.
  const floor: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: { x: 0.3, y: 0, z: 0.2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  for (const [label, effector, kind, axis] of [
    [
      "an unheld cane",
      { type: "held", prop: "cane" },
      "participant",
      "effector.prop",
    ],
    [
      "a worn shield",
      { type: "worn", prop: "shield" },
      "parameter",
      "effector",
    ],
  ] as const)
    TestValidator.predicate(
      `${label}'s point is refused`,
      refusedAs(
        (): unknown =>
          AutoMovieMotionHumanBearing.bear(context, {
            effector,
            target: floor,
            phases,
            start: "contact",
          }),
        kind,
        axis,
      ),
    );
}

/* Whether a call refuses with the kind on the axis. */
function refusedAs(run: () => unknown, kind: string, axis: string): boolean {
  try {
    run();
    return false;
  } catch (error: unknown) {
    return (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === kind &&
      error.axis === axis
    );
  }
}
