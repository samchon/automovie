import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { drivenCarrierFixture } from "../../../../tooling/test-runner/src/support/motions/fixtures/drivenCarrierFixture";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Measure a carrier's force, direction of lean and staging pace.
 *
 * Scenarios:
 *
 * 1. Equal stated and weight-derived forces give equal effort. A higher
 *    force increases lean and lowers the power-limited pace.
 * 2. Pulling reverses the lean. Zero force yields zero lean.
 * 3. A force just above the traction limit and an unknown handle refuse.
 */
export async function test_motions_authoring_custody_push(): Promise<void> {
  await measurePush();
  await push();
}

async function measurePush(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: IAutoMovieMotionHumanProp = drivenCarrierFixture(body);
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [prop],
    },
  );
  const gravity: number = AutoMovieEngineGravity.STANDARD;
  const force: number = gravity * (20 + 30) * 0.2;
  const props: IAutoMovieMotionHumanCustody.IMeasurePush = {
    carrier: prop.subject,
    handles: [{ side: "right", site: "right" }],
    direction: "push",
    resistance: { type: "force", newtons: force },
  };
  const stated = AutoMovieMotionHumanCustody.measurePush(context, props);
  const weighted = AutoMovieMotionHumanCustody.measurePush(context, {
    ...props,
    resistance: { type: "weight", load: 30, coefficient: 0.2 },
  });
  const lighter = AutoMovieMotionHumanCustody.measurePush(context, {
    ...props,
    resistance: { type: "force", newtons: force / 2 },
  });
  const pulled = AutoMovieMotionHumanCustody.measurePush(context, {
    ...props,
    direction: "pull",
  });
  const unloaded = AutoMovieMotionHumanCustody.measurePush(context, {
    ...props,
    resistance: { type: "force", newtons: 0 },
  });
  if (!stated.success || !weighted.success || !lighter.success || !pulled.success || !unloaded.success)
    throw new Error("the fixture's moderate handle loads must be admitted");
  const floor: number =
    Math.min(context.entry.feet.left.ankle.y, context.entry.feet.right.ankle.y) -
    body.measure.ankleHeight;
  const lever: number =
    body.measure.hipHeight * Math.tan((stated.lean * Math.PI) / 180);
  TestValidator.predicate(
    "the handle and body moments balance",
    nclose(
      force * (prop.frame.position.y - floor),
      body.massModel.mass * gravity * lever,
    ),
  );
  TestValidator.predicate(
    "the loaded carrier's weight times the resistance coefficient",
    nclose(weighted.newtons, force),
  );
  TestValidator.predicate(
    "same force, same lean and speed",
    nclose(weighted.lean, stated.lean) && nclose(weighted.speed, stated.speed),
  );
  TestValidator.predicate(
    "more resistance asks more lean",
    stated.lean > lighter.lean && lighter.lean > 0,
  );
  TestValidator.predicate(
    "more resistance reduces pace",
    stated.speed < lighter.speed,
  );
  TestValidator.predicate(
    "7 kg-force at 3 km/h supplies the staging power",
    nclose(stated.speed, (7 * gravity * 3) / (3.6 * force)),
  );
  TestValidator.predicate(
    "lean changes sign on a pull",
    nclose(pulled.lean, -stated.lean),
  );
  TestValidator.predicate(
    "zero force gives zero lean",
    nclose(unloaded.lean, 0),
  );

  const maximum: number = 0.6 * body.massModel.mass * gravity;
  const limit = AutoMovieMotionHumanCustody.measurePush(context, {
    ...props,
    resistance: { type: "force", newtons: maximum },
  });
  const slip = AutoMovieMotionHumanCustody.measurePush(context, {
    ...props,
    resistance: { type: "force", newtons: maximum + 0.01 },
  });
  TestValidator.predicate("traction limit is inclusive", limit.success);
  assertFailure(slip, "parameter", "resistance");
  assertFailure(
    AutoMovieMotionHumanCustody.measurePush(context, {
      ...props,
      handles: [{ side: "right", site: "missing" }],
    }),
    "affordance",
    "handles[0].site",
  );
}

/**
 * Both displayed grips follow the handle arcs of a turning carrier.
 *
 * Scenarios:
 *
 * 1. Supply the carrier frame at travel start, midpoint and stop to the public
 *    evaluator. The displayed grasp points stay on the two rigid handles.
 * 2. Re-read the midpoint after the other instants. The grasp points replay.
 * 3. A stop preceding the start refuses before arm fitting.
 */
async function push(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: IAutoMovieMotionHumanProp = drivenCarrierFixture(body);
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [prop],
    },
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.4, hold: 1, release: 0.2 },
  );
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const over: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base]);
  const yaw: (degrees: number) => IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  function frame(share: number): IAutoMovieRigidTransform {
    return {
      position: {
        x: share * 0.025,
        y: prop.frame.position.y,
        z: 0.36 + share * 0.035,
      },
      rotation: yaw(10 * share),
    };
  }
  const props: IAutoMovieMotionHumanCustody.IPush = {
    phases,
    carrier: prop.subject,
    handles: [
      { side: "left", site: "left" },
      { side: "right", site: "right" },
    ],
    direction: "push",
    resistance: { type: "force", newtons: 0 },
    start: "contact",
    end: "release",
    release: "end",
    path: [
      { time: "contact", pose: frame(0) },
      { time: "release", pose: frame(1) },
    ],
  };
  const part: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanCustody.push(over, props);
  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    { phases, base, parts: [part] },
  );
  const from: number = phases.time("contact");
  const stop: number = phases.time("release");
  const middle: number = (from + stop) / 2;
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const poseOf: (posture: ReturnType<typeof read>) => IAutoMoviePose =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const held = props.handles.map(({ side, site }) => ({
    side,
    point: prop.affordances!.find(({ id }) => id === site)!.frame.translation,
    offset: AutoMovieMotionHumanGrip.prepareAt(context, {
      side,
      target: { type: "site", entity: prop.subject, site },
    })(0).goal.contact!,
  }));
  function displayed(t: number, transform: IAutoMovieRigidTransform): IAutoMovieVector3[] {
    const inputs: IAutoMovieMotionFrameSample[] = motion.inputs.map(() => ({
      transform,
      velocity: zero,
      angularVelocity: zero,
      acceleration: zero,
    }));
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      poseOf(read(t, inputs, undefined, context.entry.posture)),
    );
    return held.map(({ side, offset }): IAutoMovieVector3 => {
      const hand = bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
      return AutoMovieEngineVector3.add(
        hand.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(hand.worldRotation, offset),
      );
    });
  }
  const first: IAutoMovieVector3[] = displayed(middle, frame(0.5));
  for (const [t, share] of [
    [from, 0],
    [stop, 1],
    [middle, 0.5],
  ] as const) {
    const at: IAutoMovieRigidTransform = frame(share);
    const actual: IAutoMovieVector3[] = displayed(t, at);
    const expected = AutoMovieEngineRigidTransform.preparePoint(at);
    for (const [i, { side, point }] of held.entries()) {
      const residual: number = error(actual[i]!, expected(point));
      const limit: number = AutoMovieEngineFilmTolerance.SITE;
      TestValidator.predicate(
        `${side} grip on its turning handle at ${t} s (gap ${residual} m, limit ${limit} m)`,
        residual <= limit,
      );
    }
  }
  for (const [i, point] of displayed(middle, frame(0.5)).entries())
    TestValidator.predicate("the midpoint grip replays", error(point, first[i]!) < 1e-9);

  const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanCustody.push(over, { ...props, end: "start" }),
  );
  TestValidator.predicate(
    "reversed travel refuses on end",
    refused?.axis === "end",
  );
}

/** Check the two machine-readable fields of a failed measure. */
function assertFailure(
  result: { success: true } | IAutoMovieMotionHumanMeasureFailure,
  kind: IAutoMovieMotionHumanMeasureFailure["kind"],
  axis: string,
): void {
  TestValidator.predicate(`refuses with ${kind} on ${axis}`, !result.success &&
    result.kind === kind && result.axis === axis);
}

/** A displayed point's distance from a known material point. */
function error(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(a, b));
}
