import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * `AutoMovieMotionHumanHand.press` lowers a fingertip by the key's travel on a
 * minimum-jerk depth, holds it, and lets it back up.
 *
 * Scenarios, on an m-average performer over a reach's phases (approach 0.6 s, hold 0.5
 * s, release 0.4 s), a key 4 mm deep staged at the resting index tip,
 * pressed by the right index tip from `start` to
 * `contact`:
 *
 * 1. The part writes only the index digit from `start` to the
 *    tip's return, with `pressed` and `lifted` events, and with `until`
 *    absent the `press.hold` default reported and the lift starting that long
 *    after `contact`.
 * 2. The index tip's goal faces against the key's +Y; it rests on the key's
 *    top at `start`, is the travel below it at `contact` and through the
 *    hold, half the travel below midway down, and back on the top at the end.
 * 3. A fully-down instant not after the start refuses on `at`; a travel that
 *    is not positive refuses on `travel`.
 * 4. With `drive`, a prop's button 3 mm deep pressed at its site is driven
 *    over the press's window: its rest travel (0) at `start` and back at the
 *    tip's return, its declared travel at `contact`. A drive on a world frame
 *    refuses on `target`; a drive of an articulation the prop lacks refuses
 *    on `drive`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the part's shape, the depth trajectory, the hold default and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Builds press parts through the owner on a stored body and runs their primitive.
 * @evidence contracts/development/testing.md#independent-expectations The minimum-jerk depth is 0 at its start, 1/2 at its midpoint and 1 at its end, so the tip lies 0, half the travel and the whole travel below the key's top there; the hold is the cited 116.25 ms keypress duration.
 */
export async function test_motions_authoring_hand_press(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {})
    .entry.posture;
  const posture: IAutoMovieMotionHumanPosture = {
    ...standing,
    limbs: {},
    joints: {
      ...standing.joints,
      rightIndexProximal: [30, 0, 0],
      rightIndexIntermediate: [60, 0, 0],
      rightIndexDistal: [40, 0, 0],
    },
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { posture },
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.6, hold: 0.5, release: 0.4 },
  );
  const travel: number = 0.004;
  const tip = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "right",
    "indexTip",
  );
  const top: IAutoMovieMotionHumanHand.IFrame = tip(context.entry.pose);
  const proximal: IAutoMovieResolvedBone = body.poseResolution.resolveMap(
    context.entry.pose,
  )[AutoMovieEngineBoneIndex.rightIndexProximal]!;
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    proximal.worldRotation,
    { x: 0, y: 0, z: 1 },
  );
  const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    top.point,
    proximal.worldPosition,
  );
  const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.cross(axis, arm);
  const radius: number = AutoMovieEngineVector3.length(tangent);
  const sign: number = AutoMovieEngineVector3.dot(tangent, top.normal) < 0
    ? -1
    : 1;
  const bend: number = sign * (360 / Math.PI) * Math.asin(travel / (2 * radius));
  // The key's straight travel is a chord between two reachable fingertip poses.
  const pressed: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    proximal.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.prepareAxisAngle(axis)(bend),
      arm,
    ),
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(top.point, pressed),
  );
  const target: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: {
      position: top.point,
      rotation: AutoMovieEngineMath.rotationBetween(
        { x: 0, y: 1, z: 0 },
        normal,
      ),
    },
  };
  const request: IAutoMovieMotionHumanHand.IPress = {
    phases,
    side: "right",
    digit: "indexTip",
    target,
    travel,
    start: "start",
    time: "contact",
  };
  const part: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanHand.press(context, request);
  const start: number = phases.time("start");
  const down: number = phases.time("contact");
  const lifts: number = down + HOLD;
  const up: number = lifts + (down - start);
  TestValidator.predicate(
    "the index tracks share the press clock with the hold default",
    part.tracks.length === 3 &&
      part.tracks.every((track) => track.type === "joint" &&
        track.bone.startsWith("rightIndex") &&
        nclose(track.start, start, EPSILON) && nclose(track.end, up, EPSILON)) &&
      JSON.stringify(
        part.events.map((e: IAutoMovieMotionEvent): string => e.name),
      ) === JSON.stringify(["pressed", "lifted"]) &&
      nclose(part.events[0]!.time, down, EPSILON) &&
      nclose(part.events[1]!.time, lifts, EPSILON) &&
      JSON.stringify(
        part.defaults.map(
          (use: IAutoMovieMotionHumanDefault.IUse): string => use.key,
        ),
      ) === JSON.stringify(["press.hold"]),
  );

  const read = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: preparedMotion.part(),
      parts: [part],
    }),
  );
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  function below(seconds: number, depth: number): boolean {
    const shown: IAutoMovieMotionHumanHand.IFrame = tip(
      display(read(seconds, [], undefined, posture)),
    );
    return (
      AutoMovieEngineVector3.dot(shown.normal, normal) < 0 &&
      vclose(shown.point, AutoMovieEngineVector3.addScaled(top.point, normal, -depth), 0.001)
    );
  }
  TestValidator.predicate("on the key's top at the start", below(start, 0));
  TestValidator.predicate(
    "half the travel below midway down",
    below((start + down) / 2, travel / 2),
  );
  TestValidator.predicate("fully down at `at`", below(down, travel));
  TestValidator.predicate(
    "held down until the lift",
    below((down + lifts) / 2, travel),
  );
  TestValidator.predicate(
    "back on the key's top at the end",
    below(up - 1e-6, 0),
  );

  TestValidator.equals(
    "a fully-down instant not after the start refuses on `at`",
    refusal((): unknown =>
      AutoMovieMotionHumanHand.press(context, {
        ...request,
        start: "contact",
        time: "start",
      }),
    ),
    ["parameter", "at"],
  );
  TestValidator.equals(
    "a travel that is not positive refuses on `travel`",
    refusal((): unknown =>
      AutoMovieMotionHumanHand.press(context, {
        ...request,
        travel: 0,
      }),
    ),
    ["parameter", "travel"],
  );

  // A prop's button pressed by the same tip drives the button's articulation.
  const remote: IAutoMovieMotionHumanProp = {
    subject: "remote",
    frame: target.transform,
    points: {},
    shapes: [],
    affordances: [
      {
        id: "button",
        kind: "button",
        frame: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        extent: null,
        travel: DECLARED,
      },
    ],
  };
  const holding: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { posture, props: [remote] },
  );
  const pressing = (
    surface: IAutoMovieMotionFrameTarget,
    drive: string,
  ): IAutoMovieMotionHumanPreparedPart =>
    AutoMovieMotionHumanHand.press(holding, {
      ...request,
      target: surface,
      drive,
    });
  const button: IAutoMovieMotionFrameTarget = {
    type: "site",
    entity: "remote",
    site: "button",
  };
  const driving: IAutoMovieMotionHumanPreparedPart = pressing(button, "button");
  const [driven] = driving.drives;
  if (driven === undefined) throw new Error("The pressed button has no drive");
  const { times, degree, coefficients } = driven.travel;
  const endValue: number = coefficients.slice(2 * (degree + 1))
    .reduce((sum, coefficient, order) => sum + coefficient * (up - lifts) ** order, 0);
  TestValidator.predicate(
    "the button driven over the press, rest at its ends and its travel when down",
    driving.drives.length === 1 &&
      driven.prop === "remote" &&
      driven.articulation === "button" &&
      driven.travel.width === 1 && times.length === 4 &&
      nclose(times[0]!, start, EPSILON) && nclose(times[1]!, down, EPSILON) &&
      nclose(times[2]!, lifts, EPSILON) && nclose(times[3]!, up, EPSILON) &&
      nclose(coefficients[0]!, 0, EPSILON) &&
      nclose(coefficients[degree + 1]!, DECLARED, EPSILON) &&
      nclose(endValue, 0, EPSILON),
  );
  TestValidator.equals(
    "a drive on a target that is not a prop's site refuses on `target`",
    refusal((): unknown => pressing(target, "button")),
    ["parameter", "target"],
  );
  TestValidator.equals(
    "a drive of an articulation the prop lacks refuses on `drive`",
    refusal((): unknown => pressing(button, "lever")),
    ["affordance", "drive"],
  );
}

/* The button's declared travel, metres. */
const DECLARED: number = 0.003;

/* The kind and axis of the refusal a call throws; null when it returns. */
function refusal(run: () => unknown): readonly [string, string] | null {
  const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    run,
  );
  return refused === null ? null : [refused.kind, refused.axis];
}

/* The cited keypress duration, seconds (Dhakal et al. 2018, table 3). */
const HOLD: number = 0.11625;

/* Rounding, metres or seconds. */
const EPSILON: number = 1e-9;
