import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanTrace,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ZERO as ORIGIN } from "../internal/reference-frames/ZERO";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * An unequal two-segment course consumes time in proportion to distance.
 *
 * Scenarios:
 * 1. The displayed material tip reaches the corner after a quarter second
 *    and follows both segments at 0.06 m/s.
 * 2. A repeated time displays the same wrist after a backward read.
 * 3. Zero speed, an overlong stroke, a missing site, an unheld prop and
 *    guidance by the traced prop's own frame refuse.
 * 4. Three strain-guided wrist keys on the entry posture share one placed
 *    trunk. They still fit separately and follow the same material path.
 */
export async function test_motions_authoring_trace_tool(): Promise<void> {
  await pace();
  await bowContact();
}

async function pace(): Promise<void> {
  const { context, phases, origin, wristToTool }: ITraceFixture =
    await traceFixture();
  const path = {
    type: "polyline",
    points: [ORIGIN, { x: 0.015, y: 0, z: 0 }, { x: 0.015, y: 0, z: 0.03 }],
  } as const;
  const request = {
    phases,
    start: "stroke",
    effector: { type: "held", prop: "tool", site: "tip" },
    frame: {
      type: "world",
      transform: { position: origin, rotation: IDENTITY },
    },
    path,
    speed: 0.06,
  } as const;
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanTrace.tool(
    context,
    request,
  );
  const display: (time: number) => IAutoMovieRigidTransform =
    prepareTraceDisplay(context, phases, part);
  const start: number = phases.time("stroke");
  const course: readonly (readonly [number, number, number])[] = [
    [0, 0, 0],
    [0.125, 0.0075, 0],
    [0.25, 0.015, 0],
    [0.5, 0.015, 0.015],
    [0.749, 0.015, 0.02994],
  ];
  for (const [elapsed, x, z] of course) {
    const actual: IAutoMovieVector3 = toolPoint(
      display(start + elapsed),
      wristToTool,
      TIP,
    );
    const expected: IAutoMovieVector3 = AutoMovieEngineVector3.add(origin, {
      x,
      y: 0,
      z,
    });
    TestValidator.predicate(
      `the material tip follows the distance clock at ${elapsed} s`,
      AutoMovieEngineVector3.distance(actual, expected) <= AutoMovieEngineFilmTolerance.REFINEMENT,
    );
  }
  const midway: IAutoMovieRigidTransform = display(start + 0.125);
  display(start);
  const replay: IAutoMovieRigidTransform = display(start + 0.125);
  TestValidator.predicate(
    "the same second replays after a backward read",
    vclose(midway.position, replay.position) &&
      qclose(midway.rotation, replay.rotation),
  );

  let trunkPlacements: number = 0;
  let wristFits: number = 0;
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const counted: IAutoMovieMotionHumanActionContext = {
    ...context,
    body: {
      ...body,
      poseResolution: {
        ...body.poseResolution,
        resolveMap(pose: IAutoMoviePose): IAutoMovieResolvedBones {
          ++trunkPlacements;
          return body.poseResolution.resolveMap(pose);
        },
      },
    },
    work(event): void {
      if (
        event.kind === "fit" &&
        event.command === "AutoMovieMotionHumanTrace.tool" &&
        event.operation === "fitHumanLimb"
      )
        ++wristFits;
    },
  };
  const strain: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanTrace.tool(counted, {
      ...request,
      elbow: { type: "strain" },
    });
  TestValidator.equals(
    "the strain keys share the placed trunk",
    trunkPlacements,
    1,
  );
  TestValidator.equals(
    "each wrist key is still fitted",
    wristFits,
    path.points.length,
  );
  const strainDisplay: ReturnType<typeof prepareTraceDisplay> =
    prepareTraceDisplay(counted, phases, strain);
  for (const [elapsed, x, z] of [...course].reverse()) {
    const actual: IAutoMovieVector3 = toolPoint(
      strainDisplay(start + elapsed),
      wristToTool,
      TIP,
    );
    const expected: IAutoMovieVector3 = AutoMovieEngineVector3.add(origin, {
      x,
      y: 0,
      z,
    });
    TestValidator.predicate(
      `the strain-guided material tip follows the path at ${elapsed} s`,
      AutoMovieEngineVector3.distance(actual, expected) <= AutoMovieEngineFilmTolerance.REFINEMENT,
    );
  }
  TestValidator.equals(
    "backward reads use the prepared strain keys",
    trunkPlacements,
    1,
  );
  TestValidator.equals(
    "backward reads add no wrist key fit",
    wristFits,
    path.points.length,
  );

  const refuse = (speed: number): AutoMovieMotionHumanRefusal | null =>
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanTrace.tool(context, { ...request, speed }),
    );
  TestValidator.equals(
    "a nonpositive speed is refused",
    refuse(0)?.axis,
    "speed",
  );
  TestValidator.equals(
    "a stroke longer than the action is refused",
    refuse(0.01)?.axis,
    "end",
  );
  TestValidator.equals(
    "a site the tool lacks is refused",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanTrace.tool(context, {
        ...request,
        effector: { ...request.effector, site: "missing" },
      }),
    )?.axis,
    "effector.site",
  );
  TestValidator.equals(
    "a tool the performer does not hold is refused",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanTrace.tool(
        { ...context, entry: { ...context.entry, holds: {} } },
        request,
      ),
    )?.axis,
    "effector.prop",
  );
  TestValidator.equals(
    "the traced tool cannot provide the course frame",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanTrace.tool(context, {
        ...request,
        frame: { type: "root", entity: "tool" },
      }),
    )?.axis,
    "frame",
  );
}

/**
 * A finite bow hair segment slides through a sounding point on a moving string.
 *
 * Scenarios:
 * 1. Unequal travel distances take equal authored beat intervals with a pole.
 * 2. The displayed finite hair segment stays within 2 mm of the moving string.
 * 3. Equal consecutive beat ratios refuse.
 */
async function bowContact(): Promise<void> {
  const { context, phases, origin, wristToTool, elbow }: ITraceFixture =
    await traceFixture();
  const start: number = phases.time("stroke");
  const end: number = phases.time("settle");
  const string: IAutoMovieMotionHumanProp = {
    subject: "string",
    frame: { position: origin, rotation: IDENTITY },
    points: {},
    motion: (film: number): IAutoMovieRigidTransform => ({
      position: AutoMovieEngineVector3.add(origin, {
        x: 0,
        y: 0.008 * (film - context.offset - start),
        z: 0,
      }),
      rotation: IDENTITY,
    }),
  };
  const bowContext: IAutoMovieMotionHumanActionContext = {
    ...context,
    prop: (name: string): ReturnType<typeof context.prop> =>
      name === string.subject
        ? { prop: string, frame: string.motion! }
        : context.prop(name),
  };
  const request = {
    phases,
    start: "stroke",
    end: "settle",
    effector: { type: "held", prop: "tool", site: "tip" },
    frame: { type: "root", entity: "string" },
    path: {
      type: "polyline",
      points: [ORIGIN, { x: 0.008, y: 0, z: 0 }, { x: 0.026, y: 0, z: 0 }],
    },
    ratios: [0, 0.5, 1],
    elbow: {
      type: "pole",
      target: {
        type: "world",
        transform: { position: elbow, rotation: IDENTITY },
      },
    },
  } as const;
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanTrace.along(
    bowContext,
    request,
  );
  const display: (time: number) => IAutoMovieRigidTransform =
    prepareTraceDisplay(bowContext, phases, part);
  for (const [ratio, x] of [
    [0, 0],
    [0.25, 0.004],
    [0.5, 0.008],
    [0.75, 0.017],
  ] as const) {
    const time: number = start + (end - start) * ratio;
    const wrist: IAutoMovieRigidTransform = display(time);
    const sounding: IAutoMovieVector3 = {
      x: origin.x,
      y: origin.y + 0.008 * (time - start),
      z: origin.z,
    };
    const hair: IAutoMovieVector3 = toolPoint(wrist, wristToTool, TIP);
    const frog: IAutoMovieVector3 = toolPoint(wrist, wristToTool, HAIR_FROG);
    const tip: IAutoMovieVector3 = toolPoint(wrist, wristToTool, HAIR_TIP);
    TestValidator.predicate(
      `the beat advances the hair by the authored distance at ${ratio}`,
      AutoMovieEngineVector3.distance(
        hair,
        AutoMovieEngineVector3.add(sounding, { x, y: 0, z: 0 }),
      ) <= AutoMovieEngineFilmTolerance.REFINEMENT,
    );
    TestValidator.predicate(
      `finite bow hair stays on the sounding point at ${ratio}`,
      AutoMovieEngineMath.preparePointSegmentDistance(frog, tip)(sounding) <=
        AutoMovieEngineFilmTolerance.RIGID,
    );
  }
  TestValidator.equals(
    "equal consecutive beat ratios are refused",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanTrace.along(bowContext, { ...request, ratios: [0, 0, 1] }),
    )?.axis,
    "ratios",
  );
}

const IDENTITY: IAutoMovieRigidTransform["rotation"] = {
  x: 0,
  y: 0,
  z: 0,
  w: 1,
};
const TIP: IAutoMovieVector3 = { x: 0.03, y: -0.015, z: 0.01 };
const HAIR_FROG: IAutoMovieVector3 = { ...TIP, x: TIP.x - 0.06 };
const HAIR_TIP: IAutoMovieVector3 = { ...TIP, x: TIP.x + 0.06 };

interface ITraceFixture {
  context: IAutoMovieMotionHumanActionContext;
  phases: IAutoMovieMotionHumanPhases<"start" | "ready" | "stroke" | "settle" | "end">;
  origin: IAutoMovieVector3;
  wristToTool: IAutoMovieRigidTransform;
  elbow: IAutoMovieVector3;
}

/** Start with a bent arm and a grip whose offset is known to the oracle. */
async function traceFixture(): Promise<ITraceFixture> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = motionActionContext(
    body,
    {},
  ).entry.posture;
  const posture: IAutoMovieMotionHumanPosture = {
    ...rest,
    joints: {
      ...rest.joints,
      rightUpperArm: [35, 22, 0],
      rightLowerArm: [75, 0, 0],
    },
  };
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const bones = body.poseResolution.prepareBones(["rightHand", "rightLowerArm"])
    .map(display(posture));
  const wrist: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex.rightHand]!;
  const wristToTool: IAutoMovieRigidTransform = {
    position: { x: 0.025, y: -0.01, z: 0.015 },
    rotation: AutoMovieEngineQuaternion.inverse(wrist.worldRotation),
  };
  const tool: IAutoMovieMotionHumanProp = {
    subject: "tool",
    frame: { position: ORIGIN, rotation: IDENTITY },
    points: { tip: { point: TIP, normal: UP } },
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture,
      offset: 4,
      holds: { right: tool.subject },
      carried: { right: wristToTool },
      props: [tool],
    },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "ready", length: 0.25, fixed: true },
      { name: "stroke", length: 0.75, fixed: true },
      { name: "settle", length: 0.25, fixed: true },
    ],
  });
  const origin: IAutoMovieVector3 = toolPoint(
    { position: wrist.worldPosition, rotation: wrist.worldRotation },
    wristToTool,
    TIP,
  );
  return {
    context,
    phases,
    origin,
    wristToTool,
    elbow: bones[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition,
  };
}

/** Read the wrist the prepared action displays through the public evaluator. */
function prepareTraceDisplay(
  context: IAutoMovieMotionHumanActionContext,
  phases: ITraceFixture["phases"],
  part: IAutoMovieMotionHumanPreparedPart,
): (time: number) => IAutoMovieRigidTransform {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: preparedMotion.part(),
    parts: [part],
  });
  const inputs = motion.inputs.map(({ target }) =>
    AutoMovieMotionHumanFrame.prepareSample(context, { target }),
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const demand = body.poseResolution.prepareBones(["rightHand"]);
  return (time: number): IAutoMovieRigidTransform => {
    const posture: IAutoMovieMotionHumanPosture = read(
      time,
      inputs.map((input) => input(time)),
      undefined,
      context.entry.posture,
    );
    const wrist: IAutoMovieResolvedBone = demand.map(display(posture))[
      AutoMovieEngineBoneIndex.rightHand
    ]!;
    return { position: wrist.worldPosition, rotation: wrist.worldRotation };
  };
}

/** Place the independently known fixture point with its rigid grip offset. */
function toolPoint(
  wrist: IAutoMovieRigidTransform,
  carried: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineRigidTransform.preparePoint(wrist)(
    AutoMovieEngineRigidTransform.preparePoint(carried)(point),
  );
}
