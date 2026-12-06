import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTrace,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanTrace,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * A `trace` stage carries the arm's effector along a path, joined to the goal
 * stage that brings it onto the path's start.
 *
 * On an m-average performer standing facing +Z, the right palm is sent to the
 * start of an L-shaped path (0.15 m along +X, then 0.1 m along +Z) lying in a
 * level frame 0.3 m below and 0.3 m ahead of the right shoulder, settles,
 * traces the path over 1.2 s and returns:
 *
 * Scenarios:
 *
 * 1. The part reports the path's timing defaults (`trace.velocity`,
 *    `trace.acceleration`, `contact.touch`) and the pass's drawn size
 *    (`trace.amplitude`).
 * 2. The palm is on the path's start when the trace opens and on its end, at
 *    the drawn size, when it closes: the end is the start plus the size times
 *    the path's span in the frame's XZ plane, at the start's height. At an
 *    interior key the palm keeps the preceding goal's downward alignment.
 * 3. A trace window shorter than the path's time-optimal timing is refused
 *    with `parameter` on `stages[1].end`.
 * 4. A trace with no effector on it and no goal stage before it is refused
 *    with `parameter` on `stages[0].effector`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the reported defaults, the path's two ends and the two refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the Reach.arm limb track and typed refusals on a stored body.
 * @evidence contracts/development/testing.md#independent-expectations The ends are the path's own points scaled by the size the part reports, compared with the prepared wrist position composed with the palm socket.
 */
export async function test_motions_authoring_reach_trace(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: {
        root: { x: 0, y: body.measure.hipHeight, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: {},
        limbs: {},
      },
    },
  );
  const phases = laid(context, 1.2);
  const shoulder: IAutoMovieVector3 = body.poseResolution
    .prepareBones(["rightUpperArm"])
    .map(context.entry.pose)[AutoMovieEngineBoneIndex.rightUpperArm]!
    .worldPosition;
  const origin: IAutoMovieVector3 = {
    x: shoulder.x,
    y: shoulder.y - 0.3,
    z: shoulder.z + 0.3,
  };
  const frame: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: origin,
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  const path: IAutoMovieMotionHumanTrace.IPath = {
    type: "polyline",
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 0.15, y: 0, z: 0 },
      { x: 0.15, y: 0, z: 0.1 },
    ],
  };
  const props: IAutoMovieMotionHumanReach.IArm<string> = {
    phases,
    side: "right",
    stages: [
      {
        type: "goal",
        goal: {
          effector: { type: "hand", side: "right" },
          target: AutoMovieMotionHumanTrace.start(context, { path, frame }),
          align: "contact",
        },
        start: "settle",
        touch: true,
      },
      { type: "trace", path, frame, start: "trace", end: "back" },
    ],
    start: "start",
    back: "end",
  };
  const part: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanReach.arm(context, props);
  const size: number | undefined = part.variations.find(
    (use) => use.key === "trace.amplitude",
  )?.value;
  TestValidator.predicate(
    "the part reports the path's timing defaults and the pass's size",
    ["trace.velocity", "trace.acceleration", "contact.touch"].every((key) =>
      part.defaults.some((use) => use.key === key),
    ) && size !== undefined,
  );

  const track = part.tracks.find(
    (track) => track.type === "limb" && track.limb === "rightArm",
  );
  if (track?.type !== "limb") throw new Error("Expected a right arm trace track");
  const limb: IAutoMovieMotionHumanPreparedLimb = track;
  const socket = body.surfaces.sockets.palmRight;
  const stride: number = limb.position.degree + 1;
  function rotationAtKey(key: number): IAutoMovieQuaternion {
    const [x, y, z, w] = limb.rotation.origins!.slice(4 * key, 4 * key + 4);
    return { x: x!, y: y!, z: z!, w: w! };
  }
  function palmAtKey(key: number): IAutoMovieVector3 {
    const offset: number = 3 * key * stride;
    const coefficients: readonly number[] = limb.position.coefficients;
    return AutoMovieEngineVector3.add(
      {
        x: coefficients[offset]!,
        y: coefficients[offset + stride]!,
        z: coefficients[offset + 2 * stride]!,
      },
      AutoMovieEngineQuaternion.rotateVector(rotationAtKey(key), socket.point),
    );
  }
  const open: number = phases.time("trace");
  const close: number = phases.time("back");
  const first: number = limb.position.times.indexOf(open);
  const lastKey: number = limb.position.times.indexOf(close);
  const traceFrame: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, { target: frame });
  const start: IAutoMovieVector3 = traceFrame(open).position;
  const last: IAutoMovieVector3 = path.points[path.points.length - 1]!;
  const end: IAutoMovieVector3 = {
    x: start.x + size! * last.x,
    y: start.y,
    z: start.z + size! * last.z,
  };
  TestValidator.predicate(
    "the palm is on the path's start when the trace opens and on its drawn end when it closes",
    first >= 0 &&
      lastKey > first + 1 &&
      AutoMovieEngineVector3.distance(palmAtKey(first), start) < 1e-6 &&
      AutoMovieEngineVector3.distance(palmAtKey(lastKey), end) < 1e-6,
  );
  TestValidator.predicate(
    "the trace inherits the preceding goal's palm-down alignment",
    AutoMovieEngineQuaternion.rotateVector(
      rotationAtKey(first + 1),
      socket.normal,
    ).y < -0.999,
  );

  const hurried = laid(context, 0.02);
  const shortWindow: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanReach.arm(context, { ...props, phases: hurried }),
  );
  const missingEffector: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanReach.arm(context, {
        ...props,
        stages: [{ type: "trace", path, frame, start: "trace", end: "back" }],
      }),
  );
  TestValidator.predicate(
    "a window shorter than the path's timing is refused",
    shortWindow?.kind === "parameter" && shortWindow.axis === "stages[1].end",
  );
  TestValidator.predicate(
    "a trace with no effector is refused",
    missingEffector?.kind === "parameter" &&
      missingEffector.axis === "stages[0].effector",
  );
}

/*
 * The act's phases, each held at its authored length: the reach onto the
 * path, a settle, the trace over `trace` seconds and the return.
 */
function laid(
  context: IAutoMovieMotionHumanActionContext,
  trace: number,
): IAutoMovieMotionHumanPhases<
  "reach" | "settle" | "trace" | "back" | "start" | "end"
> {
  return AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "reach", length: 0.6, fixed: true, event: false },
      { name: "settle", length: 0.1, fixed: true },
      { name: "trace", length: trace, fixed: true },
      { name: "back", length: 0.6, fixed: true },
    ],
  });
}
