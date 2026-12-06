import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrace,
  IAutoMovieMotionHumanTracePolyline,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanTrace,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * `AutoMovieMotionHumanTrace.along` holds a hand surface on its path at every
 * second of its window: the path's first point at the window's opening, its
 * last at the close, and a point on the straight segment between them on the
 * way, in a world frame; it refuses a window shorter than the path's
 * time-optimal timing, a repeated point, a point beyond the arm and an effector
 * that is not a hand surface. `start` is the path's first point in its frame.
 *
 * Scenarios, on a standing performer facing +Z and a two-point path 0.2 m long
 * across the body at chest height ahead of the right shoulder:
 *
 * 1. Over a 1 s window the part writes the right arm alone, from the window's
 *    opening to its close, and reports the two rate-limit defaults and the
 *    surface tolerance.
 * 2. The displayed right index fingertip lies on the first point at the opening,
 *    on the last point moved by the pass's reported size (`trace.amplitude`,
 *    about the first point) just before release, and on that segment at the
 *    middle. Samples throughout the window stay on the finite segment and
 *    advance in cumulative metres. The closing instant displays the
 *    underlying posture.
 * 3. `start` is an offset of the frame at the first point, and `length` at
 *    0.05 m/s is the 0.2 m path's 4 s, a window `along` admits.
 * 4. A 10 ms window is refused on `end`, with a positive least window.
 * 5. A repeated point is refused on `path.points[1]`.
 * 6. A point 3 m away, over a window long enough to travel to it, is refused
 *    on `reach`.
 * 7. A pace of zero is refused by `length` on `speed`.
 * 8. A foot effector is refused on `effector`.
 * 9. A three-point stroke starting a quarter second into the action passes
 *    its points at their authored beats. The middle beat is five eighths
 *    of the window, at a fifth of the chord's length.
 * 10. Authored beats refuse a missing ratio and a final segment that cannot
 *     fit the hand's rate limits in its allotted time.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the channel, the endpoints, the straight segment and each refusal axis.
 * @evidence contracts/development/testing.md#behavioral-verification Evaluates the trace in the composed motion and reads the fingertip from the displayed pose, including both sides of the release boundary. Calls each refusal path.
 * @evidence contracts/development/testing.md#independent-expectations The dot product along the scaled endpoint chord gives cumulative metres. A straight, forward stroke keeps those metres nondecreasing and the point within the finite chord. Three metres exceeds any adult arm. The keyed clock is a quarter second plus five eighths of one second, and the reported size scales the authored offsets from the first point.
 */
export async function test_motions_authoring_trace_along(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [
        { name: "trace", length: 1, fixed: true },
        { name: "after", length: 0.5, still: true },
      ],
    },
  );
  const origin: IAutoMovieVector3 = {
    x: -0.15,
    y: 0.75 * body.measure.stature,
    z: 0.35,
  };
  const frame: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const first: IAutoMovieVector3 = { x: 0.1, y: 0, z: 0 };
  const last: IAutoMovieVector3 = { x: -0.1, y: 0, z: 0 };
  const path: IAutoMovieMotionHumanTracePolyline = {
    type: "polyline",
    points: [first, last],
  };
  function along(
    props: Partial<IAutoMovieMotionHumanTrace.IAlong<string>>,
  ): IAutoMovieMotionHumanPreparedPart {
    return AutoMovieMotionHumanTrace.along(context, {
      phases,
      effector: { type: "hand", side: "right", surface: "indexTip" },
      path,
      frame,
      start: "trace",
      end: "after",
      ...props,
    });
  }
  const part: IAutoMovieMotionHumanPreparedPart = along({});
  TestValidator.predicate(
    "one track drives the right arm over the trace and reports the rate limits",
    part.tracks.length === 1 && part.tracks[0]!.type === "limb" && part.tracks[0]!.limb === "rightArm" &&
      part.tracks[0]!.start === phases.time("trace") && part.tracks[0]!.end === phases.time("after") &&
      part.defaults.map((use) => use.key).join() === "trace.velocity,trace.acceleration,contact.touch",
  );
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const hand = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "right",
    "indexTip",
  );
  function preparePose(
    clock: IAutoMovieMotionHumanPhases<string>,
    trace: IAutoMovieMotionHumanPreparedPart,
  ): (time: number) => IAutoMoviePose {
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: clock,
      base: preparedMotion.part(),
      parts: [trace],
    });
    const inputs = motion.inputs.map(({ target }) =>
      AutoMovieMotionHumanFrame.prepareSample(context, { target }),
    );
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    return (time: number): IAutoMoviePose =>
      display(
        read(
          time,
          inputs.map((input) => input(time)),
          undefined,
          context.entry.posture,
        ),
      );
  }
  function prepareTip(
    clock: IAutoMovieMotionHumanPhases<string>,
    trace: IAutoMovieMotionHumanPreparedPart,
  ): (time: number) => IAutoMovieVector3 {
    const pose = preparePose(clock, trace);
    return (time: number): IAutoMovieVector3 => hand(pose(time)).point;
  }
  const tip: (time: number) => IAutoMovieVector3 = prepareTip(phases, part);
  // The frame is unturned, so a point of it is its origin plus the point.
  function world(local: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(origin, local);
  }
  const middle: IAutoMovieVector3 = tip(
    (phases.time("trace") + phases.time("after")) / 2,
  );
  // The pass is drawn at its reported size about the first point.
  const size: number = part.variations!.find(
    (u) => u.key === "trace.amplitude",
  )!.value;
  const a: IAutoMovieVector3 = world(first);
  const b: IAutoMovieVector3 = world(
    AutoMovieEngineVector3.add(
      first,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(last, first),
        size,
      ),
    ),
  );
  const run: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
  const distance: number = AutoMovieEngineVector3.length(run);
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    run,
    1 / distance,
  );
  const progress = (point: IAutoMovieVector3): number =>
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(point, a),
      direction,
    );
  const middleDistance: number = progress(middle);
  // The stroke releases the hand at the closing second.
  const lastSecond: number = phases.time("after") * (1 - Number.EPSILON);
  const opened: IAutoMovieVector3 = tip(phases.time("trace"));
  const finished: IAutoMovieVector3 = tip(lastSecond);
  TestValidator.predicate(
    `the displayed fingertip starts and finishes on the segment (endpoint errors ${(AutoMovieEngineVector3.distance(opened, a) * 1000).toFixed(4)} and ${(AutoMovieEngineVector3.distance(finished, b) * 1000).toFixed(4)} mm)`,
    vclose(opened, a) &&
      vclose(finished, b) &&
      middleDistance > 0 &&
      middleDistance < distance &&
      vclose(middle, AutoMovieEngineVector3.addScaled(a, direction, middleDistance)),
  );
  const from: number = phases.time("trace");
  let furthest: number = 0;
  let backward: number = 0;
  let outside: number = 0;
  for (let i: number = 0; i <= 200; ++i) {
    const point: IAutoMovieVector3 = tip(
      from + ((lastSecond - from) * i) / 200,
    );
    const along: number = progress(point);
    backward = Math.max(backward, furthest - along);
    furthest = Math.max(furthest, along);
    const nearest: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      a,
      direction,
      Math.min(distance, Math.max(0, along)),
    );
    outside = Math.max(outside, AutoMovieEngineVector3.distance(point, nearest));
  }
  TestValidator.predicate(
    `the displayed tip advances along the finite chord (worst miss ${(outside * 1000).toFixed(4)} mm, backward ${(backward * 1000).toFixed(4)} mm)`,
    outside <= 1e-6 && backward <= 1e-6,
  );
  TestValidator.predicate(
    "the arm is released at exactly the closing instant",
    vclose(tip(phases.time("after")), hand(context.entry.pose).point),
  );

  const start: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanTrace.start(
    context,
    {
      path,
      frame,
    },
  );
  TestValidator.predicate(
    "start is the first point in the frame",
    start.type === "offset" && start.of === frame && vclose(start.transform.position, first),
  );
  // 0.2 m at 0.05 m/s is 4 s, longer than the path's time-optimal timing.
  const sized: number = AutoMovieMotionHumanTrace.length(context, {
    path,
    frame,
    speed: 0.05,
  });
  TestValidator.predicate(
    "length is the path over the speed",
    nclose(sized, 4),
  );
  TestValidator.predicate(
    "a window of that length is admitted",
    refused(() =>
      along({
        phases: AutoMovieMotionHumanPhases.sequence(context, {
          phases: [
            { name: "trace", length: sized, fixed: true },
            { name: "after", length: 0.5, still: true },
          ],
        }),
      }),
    ) === undefined,
  );

  function refused(make: () => unknown): string | undefined {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      make,
    );
    return refusal === null ? undefined : `${refusal.kind}:${refusal.axis}`;
  }
  const short: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [
        { name: "trace", length: 0.01, fixed: true },
        { name: "after", length: 0.5, still: true },
      ],
    },
  );
  TestValidator.equals(
    "a 10 ms window",
    refused(() => along({ phases: short })),
    "parameter:end",
  );
  TestValidator.equals(
    "a repeated point",
    refused(() =>
      along({ path: { type: "polyline", points: [first, first, last] } }),
    ),
    "parameter:path.points[1]",
  );
  // A window long enough for the 3 m segment, so only the reach refuses.
  const long: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [
        { name: "trace", length: 5, fixed: true },
        { name: "after", length: 0.5, still: true },
      ],
    },
  );
  TestValidator.equals(
    "a point beyond the arm",
    refused(() =>
      along({
        phases: long,
        path: { type: "polyline", points: [first, { x: 0, y: 0, z: 3 }] },
      }),
    ),
    "reach:path.points[1]",
  );
  TestValidator.equals(
    "a pace that is not positive",
    refused(() =>
      AutoMovieMotionHumanTrace.length(context, { path, frame, speed: 0 }),
    ),
    "parameter:speed",
  );
  TestValidator.equals(
    "a foot",
    refused(() => along({ effector: { type: "foot", side: "right" } })),
    "parameter:effector",
  );

  const keyedPhases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "before", length: 0.25, fixed: true },
        { name: "trace", length: 1, fixed: true },
        { name: "after", length: 0.5, still: true },
      ],
    });
  const via: IAutoMovieVector3 = { x: 0.06, y: 0, z: 0 };
  const keyedPath: IAutoMovieMotionHumanTracePolyline = {
    type: "polyline",
    points: [first, via, last],
  };
  const keyed: IAutoMovieMotionHumanPreparedPart = along({
    phases: keyedPhases,
    path: keyedPath,
    ratios: [0, 0.625, 1],
  });
  const keyedTip: (time: number) => IAutoMovieVector3 = prepareTip(
    keyedPhases,
    keyed,
  );
  const keyedSize: number = keyed.variations!.find(
    (use) => use.key === "trace.amplitude",
  )!.value;
  const keyedPoint = (x: number): IAutoMovieVector3 =>
    world({ x: first.x + keyedSize * (x - first.x), y: 0, z: 0 });
  TestValidator.predicate(
    "the displayed material point reaches each authored beat on the action clock",
    vclose(keyedTip(0.25), world(first)) &&
      vclose(keyedTip(0.875), keyedPoint(via.x)) &&
      vclose(keyedTip(1.25 * (1 - Number.EPSILON)), keyedPoint(last.x)) &&
      vclose(keyedTip(1.25), hand(context.entry.pose).point),
  );
  const bones = body.poseResolution.prepareBones([
    "rightUpperArm",
    "rightLowerArm",
    "rightHand",
  ]);
  const reference: IAutoMoviePose = preparePose(keyedPhases, keyed)(0.875);
  const baselineElbow: IAutoMovieVector3 =
    bones.map(reference)[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition;
  const pole: IAutoMovieVector3 = AutoMovieEngineVector3.add(baselineElbow, {
    x: -0.012,
    y: 0,
    z: 0.018,
  });
  const poleStart: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    hand(reference).point,
    origin,
  );
  const poleBeat: IAutoMovieVector3 = AutoMovieEngineVector3.add(poleStart, {
    x: -0.006,
    y: 0,
    z: 0,
  });
  const poleEnd: IAutoMovieVector3 = AutoMovieEngineVector3.add(poleStart, {
    x: -0.012,
    y: 0,
    z: 0,
  });
  const poleTrace: IAutoMovieMotionHumanPreparedPart = along({
    phases: keyedPhases,
    path: { type: "polyline", points: [poleStart, poleBeat, poleEnd] },
    ratios: [0, 0.625, 1],
    elbow: {
      type: "pole",
      target: {
        type: "world",
        transform: { position: pole, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    },
  });
  const polePose = preparePose(keyedPhases, poleTrace);
  const poleSize: number = poleTrace.variations!.find(
    (use) => use.key === "trace.amplitude",
  )!.value;
  const poleMiddle: IAutoMovieVector3 = world(
    AutoMovieEngineVector3.prepareLerp(poleStart, poleBeat)(poleSize),
  );
  let poleMiss: number = 0;
  let wrongSide: boolean = false;
  let surfaceMiss: number = 0;
  for (let index: number = 0; index < 100; ++index) {
    const pose: IAutoMoviePose = polePose(0.25 + index / 100);
    const frames = bones.map(pose);
    const shoulder = frames[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
    const elbow = frames[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition;
    const wrist = frames[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
    const line = AutoMovieEngineVector3.subtract(wrist, shoulder);
    const toward = AutoMovieEngineVector3.subtract(pole, shoulder);
    const bent = AutoMovieEngineVector3.subtract(elbow, shoulder);
    const normal = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(line, toward),
    );
    poleMiss = Math.max(poleMiss, Math.abs(AutoMovieEngineVector3.dot(normal, bent)));
    wrongSide ||= AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.cross(line, toward),
      AutoMovieEngineVector3.cross(line, bent),
    ) <= 0;
    const point: IAutoMovieVector3 = hand(pose).point;
    surfaceMiss = Math.max(surfaceMiss, Math.hypot(point.y - poleMiddle.y, point.z - poleMiddle.z));
  }
  TestValidator.predicate(
    `the displayed tip and directed elbow plane share the stroke (tip miss ${surfaceMiss} m, pole miss ${poleMiss} m)`,
    vclose(hand(polePose(0.875)).point, poleMiddle) &&
      surfaceMiss <= 1e-6 &&
      poleMiss <= AutoMovieEngineFilmTolerance.REFINEMENT &&
      !wrongSide,
  );

  TestValidator.equals(
    "a missing beat",
    refused(() => along({ path: keyedPath, ratios: [0, 1] })),
    "parameter:ratios",
  );
  TestValidator.equals(
    "a beat leaving only ten milliseconds for the last 16 centimetres",
    refused(() => along({ path: keyedPath, ratios: [0, 0.99, 1] })),
    "parameter:end",
  );
}
