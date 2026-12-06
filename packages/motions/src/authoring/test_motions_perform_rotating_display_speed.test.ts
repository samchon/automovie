import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineComposition,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionBound,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionInterval,
  IAutoMovieMotionLinearSpeedBound,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import {
  prepareRotatingHumanDisplaySpeed,
} from "../internal/performance-schedule/prepareRotatingHumanDisplaySpeed";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { proximityDisplayFixture } from "../../../../tooling/test-runner/src/support/motions/perform/proximityDisplayFixture";

/**
 * Certifies the material speed of a translated, rotating pelvis anchor.
 *
 * Scenarios:
 *
 * 1. A delayed group turn translates the root and rotates an off-axis site.
 * 2. The analytic path matches the display at 1,001 samples, giving 1,000
 *    consecutive material rates within the certificate.
 * 3. A window before the segment's entry and a pitch track are refused.
 * 4. A pure cubic yaw bounds 1,000 displayed rates and proves a distant gate
 *    clear from one sampled position over a window with thirteen grid points.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the material path, delayed placement and unsupported cases.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the certificate on placed prepared tracks and observes the same anchor through the public performance.
 * @evidence contracts/development/testing.md#independent-expectations Computes the translated planar rotation and the triangle-inequality bound from the authored slopes and the rig geometry.
 */
export async function test_motions_perform_rotating_display_speed(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const lead = proximityDisplayFixture.performer(body, "lead", 0);
  const yaw = proximityDisplayFixture.performer(body, "yaw", 2);
  const pitch = proximityDisplayFixture.performer(body, "pitch", 4);
  const cubic = proximityDisplayFixture.performer(body, "cubic", 6);
  const performance = new AutoMovieMotionHumanPerformance({
    composition: AutoMovieEngineComposition.sequence(
      proximityDisplayFixture.travel(lead.subject, START, 0),
      AutoMovieEngineComposition.parallel(
        turn(yaw.subject, "yaw"),
        turn(pitch.subject, "pitch"),
        turn(cubic.subject, "cubic"),
      ),
    ),
    performers: [lead, yaw, pitch, cubic],
    seed: "rotating-material-speed",
  });
  const segment: IAutoMovieMotionHumanSegment =
    performance.segments(yaw.subject)[0]!;
  const window: IAutoMovieMotionInterval = {
    start: START,
    end: START + DURATION,
  };
  const bound: IAutoMovieMotionLinearSpeedBound | undefined = certificate(
    performance,
    yaw,
    window,
  );
  const rest: IAutoMovieVector3 =
    body.bones[AutoMovieEngineBoneIndex.hips]!.rest.translation;
  const frame = body.surfaces.regions.seat;
  const { x, y, z }: IAutoMovieVector3 = frame.point;
  const expected: number =
    LINEAR_SPEED +
    Math.abs(YAW_RATE) *
      (Math.abs(rest.x) + Math.abs(rest.z) + Math.abs(x) + Math.abs(y) + Math.abs(z));
  TestValidator.predicate(
    "the certificate includes translation and a positive angular lever over the closed placed window",
    bound !== undefined &&
      segment.offset === START &&
      bound.start === window.start &&
      bound.end === window.end &&
      bound.speed > LINEAR_SPEED &&
      nclose(bound.speed, expected, 1e-12),
  );

  const { prepareBones } = performance.preparePerformer(yaw.subject);
  const bones = prepareBones([frame.bone]);
  const index: number = AutoMovieEngineBoneIndex[frame.bone];
  const place = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    frame,
  );
  function read(time: number): IAutoMovieVector3 {
    return place(bones(time)[index]!);
  }
  const pivot: IAutoMovieVector3 = segment.context.entry.pose.root!.translation;
  let previous: IAutoMovieVector3 = read(window.start);
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    previous,
    pivot,
  );
  TestValidator.predicate(
    "the displayed anchor is off the axis",
    Math.hypot(offset.x, offset.z) > 0.01,
  );
  const step: number = DURATION / 1000;
  let greatestError: number = 0;
  let greatestRate: number = 0;
  for (let i: number = 1; i <= 1000; ++i) {
    const elapsed: number = i * step;
    const cosine: number = Math.cos(YAW_RATE * elapsed);
    const sine: number = Math.sin(YAW_RATE * elapsed);
    const point: IAutoMovieVector3 = read(window.start + elapsed);
    const predicted: IAutoMovieVector3 = {
      x: pivot.x + LINEAR_SPEED * elapsed + cosine * offset.x + sine * offset.z,
      y: pivot.y + offset.y,
      z: pivot.z - sine * offset.x + cosine * offset.z,
    };
    greatestError = Math.max(
      greatestError,
      AutoMovieEngineVector3.distance(point, predicted),
    );
    greatestRate = Math.max(
      greatestRate,
      AutoMovieEngineVector3.distance(point, previous) / step,
    );
    previous = point;
  }
  TestValidator.predicate(
    "the displayed point follows the analytic path to the endpoint",
    greatestError < 1e-9,
  );
  TestValidator.predicate(
    "all 1,000 displayed rates fit the certificate",
    greatestRate <= bound!.speed + 1e-8,
  );
  TestValidator.equals(
    "pitch has no certificate",
    certificate(performance, pitch, window),
    undefined,
  );
  TestValidator.equals(
    "the certificate excludes seconds before entry",
    certificate(performance, yaw, { ...window, start: START / 2 }),
    undefined,
  );

  const curved: IAutoMovieMotionLinearSpeedBound | undefined = certificate(
    performance,
    cubic,
    window,
  );
  if (curved === undefined) throw new Error("Expected a cubic yaw certificate.");
  const cubicSeat = proximityDisplayFixture.seat(performance, cubic.subject);
  let last: IAutoMovieVector3 = cubicSeat(window.start);
  let maximum: number = 0;
  for (let i = 1; i <= 1000; ++i) {
    const point: IAutoMovieVector3 = cubicSeat(window.start + i * step);
    maximum = Math.max(maximum, AutoMovieEngineVector3.distance(point, last) / step);
    last = point;
  }
  TestValidator.predicate(
    "the cubic certificate covers all displayed rates",
    maximum <= curved.speed,
  );

  const still = { x: 0, y: 0, z: 0 };
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  function sphere(id: string): IAutoMoviePhysicalShapeSphere {
    return {
      id,
      kind: "sphere",
      material: "proximity",
      transform: { position: still, rotation: identity },
      radius: 1 / 64,
    };
  }
  const geometry = AutoMovieEngineMotionBound.timeOfImpact(
    sphere("seat"),
    sphere("gate"),
  );
  if (!geometry.success) throw new Error("Expected round proximity geometry.");
  let samples: number = 0;
  const impact = geometry.value.preparePaths(
    {
      type: "rigid",
      speed: [curved],
      at: (seconds) => {
        ++samples;
        return { position: cubicSeat(seconds), rotation: identity };
      },
    },
    {
      type: "affine",
      interval: window,
      origin: { position: { ...still, y: -2 }, rotation: identity },
      velocity: still,
    },
  );
  if (!impact.success) throw new Error("Expected covered proximity paths.");
  TestValidator.equals(
    "the distant gate stays clear",
    impact.value.first(window, 1 / 24 / 2 ** 20),
    {
      success: true,
      type: "clear",
    },
  );
  TestValidator.equals(
    "one continuous sample replaces the thirteen grid positions",
    samples,
    1,
  );
}

function turn(subject: string, axis: "yaw" | "pitch" | "cubic"): AutoMovieMotionHumanChain {
  return AutoMovieMotionHumanChain.subject(subject).play({
    name: "walk",
    anchor: subject,
    params: {},
    template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
      const phases = AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "turn", length: DURATION, fixed: true }],
      });
      const entered: IAutoMovieMotionHumanPreparedPart =
        AutoMovieMotionHumanBase.entered(context, { phases });
      const { x, y, z }: IAutoMovieVector3 =
        context.entry.pose.root!.translation;
      const tracks = entered.tracks.map(
        (track): IAutoMovieMotionHumanPreparedTrack =>
          track.type !== "root"
            ? track
            : {
                ...track,
                position: {
                  times: [0, phases.end],
                  width: 3,
                  degree: 1,
                  coefficients: [x, LINEAR_SPEED, y, 0, z, 0],
                },
                rotation: {
                  times: [0, phases.end],
                  width: 4,
                  degree: axis === "cubic" ? 3 : 1,
                  origins: [0, 0, 0, 1],
                  coefficients: axis === "cubic"
                    ? [0, 0, 0, 0, 0, -1, 0, -2, 0, 0, 0, 0]
                    : [
                        0, axis === "pitch" ? YAW_RATE : 0,
                        0, axis === "yaw" ? YAW_RATE : 0,
                        0, 0,
                      ],
                },
              },
      );
      return AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base: { ...entered, tracks, contacts: [] },
        parts: [],
      });
    },
  });
}

function certificate(
  performance: AutoMovieMotionHumanPerformance,
  performer: IAutoMovieMotionHumanPerformer,
  window: IAutoMovieMotionInterval,
): IAutoMovieMotionLinearSpeedBound | undefined {
  const segments: IAutoMovieMotionHumanSegment[] = [
    ...performance.segments(performer.subject),
  ];
  return prepareRotatingHumanDisplaySpeed(
    { performer, segments, layers: [], overlays: [], holds: [] },
    segments[0]!,
    performer.body.surfaces.regions.seat,
    window,
  );
}

const START: number = 1 / 4;
const DURATION: number = 1 / 2;
const LINEAR_SPEED: number = 1 / 2;
const YAW_RATE: number = -2;
