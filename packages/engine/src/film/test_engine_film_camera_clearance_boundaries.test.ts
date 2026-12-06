import {
  AutoMovieEngineCameraClearance,
  AutoMovieEngineViolationCollector,
} from "@automovie/engine";
import {
  IAutoMovieCamera,
  IAutoMovieCameraClearanceEvaluation,
  IAutoMovieCameraClearanceFinding,
  IAutoMovieCameraClearanceReport,
  IAutoMovieConstraintViolation,
  IAutoMovieScene,
  IAutoMovieSubjectBox,
  IAutoMovieTransform,
  IAutoMovieVector3,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * Camera clearance answers for its own work only, addresses a coverage take
 * whose camera is not staged, and orders findings the same on every host.
 *
 * Scenarios:
 *
 * 1. A collector that already holds another stage's violation still receives a
 *    clear report for a clear static take, and gains no item.
 * 2. A coverage take naming a camera the scene does not stage is an addressed
 *    violation at that take's camera, not a thrown `TypeError`.
 * 3. Two contacted obstacles whose ids differ in letter case are reported in
 *    UTF-16 code-unit order, which a locale collation reverses.
 * 4. A zero-duration take has one fixed-clock instant. Nonfinite clock input
 *    reports its own field before sampling, including during a zero-duration
 *    take.
 * 5. Adjacent intervals use each part's placed center once per sample. In the
 *    first interval only the rig hits. In the next both parts hit in order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name an existing collector finding, an absent staged camera, code-unit order, zero- or invalid-clock behavior, and placement work across adjacent intervals.
 * @evidence contracts/development/testing.md#behavioral-verification The test compiles coverage reports against the prepared scene and checks changes in the collector. It evaluates direct contacts and clock boundary values and compares sample reads, ordered contacts and diagnostic paths.
 * @evidence contracts/development/testing.md#independent-expectations The initial collector item belongs to another stage, so a clear take contributes no finding. The missing camera is known by its absent scene ID. The literal case-differing keys define UTF-16 order independently of locale. Duration zero has one fixed instant. At unit scale the two distinct part centers cross the literal obstacle positions in their respective intervals, requiring one placement per part at each of three samples.
 */
export function test_engine_film_camera_clearance_boundaries(): void {
  const hero: IAutoMovieCamera = {
    id: "lens",
    transform: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    fovY: 40,
    near: 0.1,
    far: 100,
    depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 1 },
    clearance: {
      body: { center: { x: 0, y: 0, z: 0 }, radius: 0.01 },
      parentRig: null,
    },
  };
  const scene: IAutoMovieScene = {
    id: "studio",
    name: null,
    cameras: [hero],
    lights: [],
    nodes: [],
  };
  function compile(
    out: IAutoMovieViolationCollector,
    coverage: Parameters<
      typeof AutoMovieEngineCameraClearance.compileCameraClearanceReports
    >[0]["coverage"] = [],
    duration: number = 1,
    sampleRate: number = 4,
  ): IAutoMovieCameraClearanceReport[] | undefined {
    return AutoMovieEngineCameraClearance.compileCameraClearanceReports({
      scene,
      hero: { camera: hero, motion: null },
      coverage,
      duration,
      motions: {},
      objectMotions: [],
      models: [],
      runtime: { revision: "r", currentRevision: "r", sampleRate },
      out,
    });
  }

  const foreign: IAutoMovieViolationCollector =
    new AutoMovieEngineViolationCollector();
  foreign.push("type", "$input.elsewhere", "an earlier stage's refusal", null);
  const reports: IAutoMovieCameraClearanceReport[] | undefined =
    compile(foreign);
  TestValidator.equals(
    "a foreign violation does not suppress a clear report",
    [
      reports?.map(
        (report: IAutoMovieCameraClearanceReport): string => report.status,
      ),
      foreign.items.length,
    ],
    [["clear"], 1],
  );

  const ghost: IAutoMovieViolationCollector =
    new AutoMovieEngineViolationCollector();
  let thrown: boolean = false;
  try {
    compile(ghost, [
      { camera: "ghost-camera", cameraMotion: null, cameraIntent: [] },
    ]);
  } catch {
    thrown = true;
  }
  TestValidator.equals(
    "an unstaged coverage camera is addressed",
    [
      thrown,
      ghost.items.map(
        (item: IAutoMovieConstraintViolation): string => item.path,
      ),
    ],
    [false, ["$input.coverage[0].camera"]],
  );
  const instant: IAutoMovieCameraClearanceReport | undefined = compile(
    new AutoMovieEngineViolationCollector(),
    [],
    0,
  )?.[0];
  const badRate: IAutoMovieViolationCollector =
    new AutoMovieEngineViolationCollector();
  TestValidator.predicate(
    "a valid single instant is preserved and an infinite rate is addressed",
    instant?.status === "clear" &&
      instant.intervals === 0 &&
      instant.sampleTimes.length === 1 &&
      nclose(instant.sampleTimes[0]!, 0, 0) &&
      compile(badRate, [], 0, Infinity) === undefined &&
      badRate.items.length === 1 &&
      badRate.items[0]?.path === "$input.cameraClearance.sampleRate",
  );

  const identity: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const post: IAutoMovieSubjectBox = {
    min: { x: -1, y: -1, z: -1 },
    max: { x: 1, y: 1, z: 1 },
  };
  type ISample = Parameters<
    typeof AutoMovieEngineCameraClearance.evaluateCameraClearance
  >[0]["samples"][number];
  const evaluation: IAutoMovieCameraClearanceEvaluation = {
    camera: "camera-main",
    envelope: {
      body: { center: { x: 0, y: 0, z: 0 }, radius: 0.1 },
      parentRig: null,
    },
    revision: "r",
    currentRevision: "r",
    sampleRate: 1,
    duration: 1,
    samples: [0, 1].map(
      (time: number): ISample => ({
        time,
        camera: identity,
        obstacles: [
          { node: "a-post", bounds: post },
          { node: "B-post", bounds: post },
        ],
      }),
    ),
  };
  const ordered: IAutoMovieCameraClearanceReport =
    AutoMovieEngineCameraClearance.evaluateCameraClearance(evaluation);
  TestValidator.equals(
    "findings follow code-unit order",
    ordered.findings.map(
      (finding: IAutoMovieCameraClearanceFinding): string => finding.obstacle,
    ),
    ["B-post", "a-post"],
  );
  function approach(y: number): IAutoMovieCameraClearanceReport {
    return AutoMovieEngineCameraClearance.evaluateCameraClearance({
      ...evaluation,
      envelope: {
        body: { center: { x: 0, y: 0, z: 0 }, radius: 0.125 },
        parentRig: null,
      },
      samples: [-2, -1.125].map(
        (x: number, time: number): ISample => ({
          time,
          camera: { ...identity, translation: { x, y, z: 0 } },
          obstacles: [{ node: "post", bounds: post }],
        }),
      ),
    });
  }
  TestValidator.predicate(
    "camera endpoint touch counts, and a parallel outside slab misses",
    approach(0).findings.length === 1 && approach(1.25).findings.length === 0,
  );

  const centerReads: number[] = [0, 0, 0];
  function pointObstacle(
    node: string,
    point: IAutoMovieVector3,
  ): ISample["obstacles"][number] {
    return { node, bounds: { min: point, max: point } };
  }
  const obstacles: ISample["obstacles"] = [
    pointObstacle("a-post", { x: 1, y: 0, z: 0 }),
    pointObstacle("B-post", { x: 0.5, y: 0, z: 0 }),
    pointObstacle("rig-post", { x: -1, y: 2, z: 0 }),
    pointObstacle("rig-exit-post", { x: 1, y: 2, z: 0 }),
  ];
  const adjacent: IAutoMovieCameraClearanceReport =
    AutoMovieEngineCameraClearance.evaluateCameraClearance({
      ...evaluation,
      duration: 2,
      envelope: {
        body: { center: { x: 0, y: 0, z: 0 }, radius: 0.125 },
        parentRig: { center: { x: 0, y: 2, z: 0 }, radius: 0.125 },
      },
      samples: [-2, 0, 2].map(
        (x: number, time: number): ISample => ({
          time,
          camera: {
            ...identity,
            translation: {
              get x(): number {
                centerReads[time] = centerReads[time]! + 1;
                return x;
              },
              y: 0,
              z: 0,
            },
          },
          obstacles,
        }),
      ),
    });
  TestValidator.equals(
    "one placement per part and sample",
    centerReads,
    [2, 2, 2],
  );
  TestValidator.equals(
    "the reused endpoint keeps each part's contacts in interval order",
    adjacent.findings,
    [
      { part: "parent-rig", obstacle: "rig-post", start: 0, end: 1 },
      { part: "body", obstacle: "B-post", start: 1, end: 2 },
      { part: "body", obstacle: "a-post", start: 1, end: 2 },
      { part: "parent-rig", obstacle: "rig-exit-post", start: 1, end: 2 },
    ],
  );
  TestValidator.predicate(
    "the evaluator refuses nonfinite duration and rate on their own fields",
    throwsError(
      () =>
        AutoMovieEngineCameraClearance.evaluateCameraClearance({
          ...evaluation,
          duration: Infinity,
        }),
      "$input.duration",
    ) &&
      throwsError(
        () =>
          AutoMovieEngineCameraClearance.evaluateCameraClearance({
            ...evaluation,
            duration: 0,
            sampleRate: Infinity,
            samples: [evaluation.samples[0]!],
          }),
        "$input.sampleRate",
      ),
  );
}
