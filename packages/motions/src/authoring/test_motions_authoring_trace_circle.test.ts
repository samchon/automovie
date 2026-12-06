import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTraceCircle,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrace } from "./AutoMovieMotionHumanTrace";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareFrameRead } from "../internal/hand-placement/human-hand/prepareFrameRead";

/**
 * A circle traced by `AutoMovieMotionHumanTrace.along` (a stir) stays on its
 * rim and closes where it began, and starting `near` it begins at the rim's
 * point nearest the performer.
 *
 * Scenarios, on a standing performer at the origin facing +Z and a 6 cm circle
 * in a level frame 0.4 m ahead at waist height:
 *
 * 1. `start` with `near` lies on the rim at the point nearest the performer:
 *    toward the entry root's horizontal direction from the centre, even in a
 *    turned world frame.
 * 2. Over a 2 s window, the palm's goal at eleven evenly spaced seconds lies
 *    within 1.2 % of the drawn radius from the drawn rim (the radius times the
 *    pass's reported size, the sagitta of a 24-point circle), in the frame's
 *    plane.
 * 3. It ends where it began.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the near start, the rim, the plane and the closure.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the part over a circle path, writes its primitive across the window and reads the palm goal's point.
 * @evidence contracts/development/testing.md#independent-expectations The nearest rim point to the performer is the circle's centre plus the radius along the horizontal line to the performer's root; a curve through 24 rim points strays from the rim by at most the chord's sagitta, r(1 - cos(pi/24)), about 0.86 % of r.
 */
export async function test_motions_authoring_trace_circle(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [
        { name: "stir", length: 2, fixed: true },
        { name: "after", length: 0.5, still: true },
      ],
    },
  );
  const centre: IAutoMovieVector3 = {
    x: -0.15,
    y: 0.55 * body.measure.stature,
    z: 0.4,
  };
  const frame: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: centre, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const radius: number = 0.06;
  const path: IAutoMovieMotionHumanTraceCircle = { type: "circle", radius };
  const start: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanTrace.start(
    context,
    {
      path,
      frame,
    },
  );
  // The rim point nearest the performer, in the level frame: toward the
  // entry root's horizontal direction from the centre.
  const root: IAutoMovieVector3 = context.entry.posture.root;
  const toward: number = Math.atan2(root.z - centre.z, root.x - centre.x);
  TestValidator.predicate(
    "a near circle starts at the rim point nearest the performer",
    start.type === "offset" &&
      vclose(start.transform.position, {
        x: radius * Math.cos(toward),
        y: 0,
        z: radius * Math.sin(toward),
      }),
  );
  const turned: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanTrace.start(
    context,
    {
      path,
      frame: {
        type: "world",
        transform: {
          position: { x: root.x, y: centre.y, z: root.z - 0.4 },
          rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
            90,
          ),
        },
      },
    },
  );
  TestValidator.predicate(
    "the near point in a quarter-turned frame lies along its local -X",
    turned.type === "offset" &&
      vclose(turned.transform.position, { x: -radius, y: 0, z: 0 }),
  );

  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanTrace.along(
    context,
    {
      phases,
      effector: { type: "hand", side: "right", surface: "palm" },
      path,
      frame,
      start: "stir",
      end: "after",
    },
  );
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
  const hand = prepareFrameRead(body, "right", "palm", "relaxed");
  const demand = body.poseResolution.prepareBones(hand.requiredBones());
  function palm(time: number): IAutoMovieVector3 {
    const pose = display(
      read(
        time,
        inputs.map((input) => input(time)),
        undefined,
        context.entry.posture,
      ),
    );
    return hand.read(demand.map(pose)).point;
  }
  const from: number = phases.time("stir");
  const to: number = phases.time("after");
  // The circle's last point is read just before the track releases the hand.
  const lastSecond: number = to * (1 - Number.EPSILON);
  // The pass is drawn at its reported size about the circle's centre.
  const rim: number =
    radius * part.variations!.find((u) => u.key === "trace.amplitude")!.value;
  let worst: number = 0;
  let plane: number = 0;
  for (let k: number = 0; k <= 10; ++k) {
    const p: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      palm(k === 10 ? lastSecond : from + ((to - from) * k) / 10),
      centre,
    );
    worst = Math.max(worst, Math.abs(Math.hypot(p.x, p.z) - rim));
    plane = Math.max(plane, Math.abs(p.y));
  }
  TestValidator.predicate(
    "the palm stays on the drawn rim within the 24-point sagitta, in the frame's plane",
    worst <= 0.012 * rim && nclose(plane, 0),
  );
  TestValidator.predicate(
    "the circle closes where it began",
    vclose(palm(from), palm(lastSecond)),
  );
}
