import {
  IAutoMovieCamera,
  IAutoMovieCameraClearanceFinding,
  IAutoMovieCameraClearanceReport,
  IAutoMovieCameraClearanceSphere,
  IAutoMovieCameraDepthPrecisionReport,
  IAutoMovieClip,
  IAutoMovieShot,
  IAutoMovieShotCoverage,
  IAutoMovieTrack,
  IAutoMovieVector3,
  type IAutoMovieCameraClearanceEvaluation,
  type IAutoMovieCameraClearanceRuntime,
  type IAutoMovieCameraClearanceSample,
  type IAutoMovieCompileCameraClearanceReports,
  type IAutoMovieEvaluateCameraClearanceBox,
  type IAutoMovieEvaluateCameraDepthPrecision,
  type IAutoMovieResolvedCamera,
  type IAutoMovieSampledChannel,
  type IAutoMovieSectionPlane,
  type IAutoMovieSubjectBox,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineMotionSampling } from "../motion/AutoMovieEngineMotionSampling";
import { AutoMovieEngineSequence } from "../resolve/AutoMovieEngineSequence";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineCamera } from "./AutoMovieEngineCamera";
import type { IMeasuredObstacle } from "../internal/camera-clearance/IMeasuredObstacle";
import type { IObstacleState } from "../internal/camera-clearance/IObstacleState";
import type { ITake } from "../internal/camera-clearance/ITake";
import { admitObstacles } from "../internal/camera-clearance/admitObstacles";
import { cameraClearanceSampleTimes } from "../internal/camera-clearance/cameraClearanceSampleTimes";
import { inflateBox } from "../internal/camera-clearance/inflateBox";
import { measureObstacles } from "../internal/camera-clearance/measureObstacles";
import { prepareMovingBounds } from "../internal/camera-clearance/prepareMovingBounds";
import { refuseEvaluation } from "../internal/camera-clearance/refuseEvaluation";
import { rotationArcMargin } from "../internal/camera-clearance/rotationArcMargin";
import { segmentIntersectsBox } from "../internal/camera-clearance/segmentIntersectsBox";
import { sphereCenter } from "../internal/camera-clearance/sphereCenter";
import { unionBoxes } from "../internal/camera-clearance/unionBoxes";

/** Evaluate camera clearance, section planes and depth precision. */
export namespace AutoMovieEngineCameraClearance {
  /**
   * Check that no camera body or parent rig in a performed shot touches a
   * staged node, and return one clear report per envelope-bearing take.
   *
   * The hero take and every coverage take whose staged camera declares
   * `clearance` are inspected; the others are skipped, and a shot with none
   * returns `undefined` without reading `runtime`. Each such take is sampled at
   * {@link cameraClearanceSampleTimes}, and every staged node is an obstacle: a
   * node nothing animates is its rest box through its placement
   * ({@link nodeSubjectBox}), and an animated one is a box around its current
   * root holding {@link cameraClearanceDeformationRadius} scaled by its largest
   * absolute scale component, which stays valid under any rotation or pose.
   * {@link evaluateCameraClearance} then sweeps each interval.
   *
   * Every refusal is pushed to `out` with an author-facing path, and the result
   * is then `undefined`: a hero or coverage camera the scene does not stage, a
   * missing `runtime`, a sample rate that is not positive, a stale geometry
   * revision (one item per take, before any geometry is read), a morph-weight
   * track, a node whose model is absent, fails `validateModel`, draws nothing
   * or whose bound overflows, a motion the clock cannot bound, and every
   * contact the evaluator finds. Items already in `out` belong to the caller
   * and do not count as refusals here.
   */
  export function compileCameraClearanceReports(
    props: IAutoMovieCompileCameraClearanceReports.IProps,
  ): IAutoMovieCameraClearanceReport[] | undefined {
    const baseline: number = props.out.items.length;
    function refused(): boolean {
      return props.out.items.length > baseline;
    }
    const takes: ITake[] = [];
    function addTake(
      id: string,
      path: string,
      motion: IAutoMovieShot["cameraMotion"],
      supplied?: IAutoMovieCamera,
    ): void {
      const index: number = props.scene.cameras.findIndex(
        (candidate: IAutoMovieCamera): boolean => candidate.id === id,
      );
      if (index < 0) {
        props.out.push(
          "type",
          path,
          `camera "${id}" must be a camera the scene stages`,
          id,
        );
        return;
      }
      const camera: IAutoMovieCamera =
        supplied === undefined ? props.scene.cameras[index]! : supplied;
      if (camera.clearance !== undefined) takes.push({ camera, index, motion });
    }
    addTake(
      props.hero.camera.id,
      "$input.hero.camera.id",
      props.hero.motion,
      props.hero.camera,
    );
    props.coverage.forEach(
      (take: IAutoMovieShotCoverage, index: number): void =>
        addTake(
          take.camera,
          `$input.coverage[${index}].camera`,
          take.cameraMotion,
        ),
    );
    if (refused() || takes.length === 0) return undefined;
    const runtime: IAutoMovieCameraClearanceRuntime | undefined = props.runtime;
    if (runtime === undefined) {
      props.out.push(
        "type",
        "$input.cameraClearance",
        "a camera with a physical clearance envelope requires builder-owned geometry revision and fixed-clock context",
        undefined,
      );
      return undefined;
    }
    // An unbounded sample rate would never finish sampling, so it stays refused.
    if (runtime.sampleRate <= 0 || runtime.sampleRate === Infinity) {
      props.out.push(
        "range",
        "$input.cameraClearance.sampleRate",
        "camera clearance sample rate must be greater than zero and bounded",
        runtime.sampleRate,
      );
      return undefined;
    }
    if (runtime.revision !== runtime.currentRevision) {
      for (const take of takes)
        props.out.push(
          "type",
          "$input.cameraClearance.currentRevision",
          `camera "${take.camera.id}" clearance read geometry revision "${runtime.revision}", but "${runtime.currentRevision}" is current; recompile against one current snapshot`,
          runtime.currentRevision,
        );
      return undefined;
    }

    props.objectMotions.forEach((clip: IAutoMovieClip, clipIndex: number): void =>
      clip.tracks.forEach((track: IAutoMovieTrack, trackIndex: number): void => {
        if (track.channel.kind === "node" && track.channel.path === "weights")
          props.out.push(
            "type",
            `$input.objectMotions[${clipIndex}].tracks[${trackIndex}].channel.path`,
            `camera clearance cannot conservatively bound morph weights in clip "${clip.id}" because the portable model carries no morph-target expansion envelope`,
            track.channel.path,
          );
      }),
    );
    if (refused()) return undefined;

    const measured: IMeasuredObstacle[] = measureObstacles(props);
    if (refused()) return undefined;

    let clockOf: (motion: IAutoMovieShot["cameraMotion"]) => number[];
    let objects: AutoMovieEngineSequence.ISampleClipSequence;
    let movers: (
      | ((
          sampled: readonly (IAutoMovieSampledChannel | undefined)[],
          t: number,
        ) => IAutoMovieSubjectBox)
      | undefined
    )[];
    try {
      clockOf = cameraClearanceSampleTimes({
        duration: props.duration,
        sampleRate: runtime.sampleRate,
        motions: props.motions,
        objectMotions: props.objectMotions,
      });
      objects = AutoMovieEngineSequence.prepareSampleClipSequence(
        props.objectMotions,
      );
      movers = measured.map(
        (obstacle: IMeasuredObstacle) =>
          obstacle.bounds === null
            ? prepareMovingBounds(
                obstacle,
                props.motions[obstacle.node.id],
                objects.keys,
              )
            : undefined,
      );
    } catch (error) {
      for (const take of takes) refuseEvaluation(props.out, take, error);
      return undefined;
    }

    function sampleObstacles(time: number): IObstacleState[] {
      const sampled: (IAutoMovieSampledChannel | undefined)[] =
        objects.sample(time);
      return measured.map(
        (obstacle: IMeasuredObstacle, place: number): IObstacleState => ({
          node: obstacle.node.id,
          bounds: obstacle.bounds ?? movers[place]!(sampled, time),
        }),
      );
    }

    // Assign one obstacle place to the same instant in every take before
    // sampling. Materialize those places in take order, after the owning
    // camera sample succeeds, so an earlier refusal still wins.
    const scheduled: IScheduledTake[] = takes.map((take): IScheduledTake => {
      try {
        const clock: IClearanceClockSample[] = clockOf(take.motion).map(
          (time) => ({ time, place: -1 }),
        );
        const cameraAt = AutoMovieEngineCamera.prepareResolveCameraAt(
          take.camera.transform,
          take.motion,
          take.camera.id,
        );
        return { take, ready: true, cameraAt, clock };
      } catch (error) {
        return { take, ready: false, error };
      }
    });
    const shared: IClearanceClockSample[] = scheduled.flatMap((plan) =>
      plan.ready ? plan.clock : [],
    );
    shared.sort((left, right) => compareClearanceTimes(left.time, right.time));
    let place: number = -1;
    let previous: IClearanceClockSample | undefined;
    for (const sample of shared) {
      if (
        previous === undefined ||
        compareClearanceTimes(previous.time, sample.time) !== 0
      )
        ++place;
      sample.place = place;
      previous = sample;
    }
    const obstacleSamples: (IObstacleState[] | undefined)[] = [];

    const reports: IAutoMovieCameraClearanceReport[] = [];
    for (const scheduledTake of scheduled) {
      const { take } = scheduledTake;
      if (!scheduledTake.ready) {
        refuseEvaluation(props.out, take, scheduledTake.error);
        continue;
      }
      let report: IAutoMovieCameraClearanceReport;
      try {
        const samples: IAutoMovieCameraClearanceEvaluation["samples"][number][] =
          [];
        for (const sample of scheduledTake.clock) {
          const { time, place } = sample;
          const resolved: IAutoMovieResolvedCamera = scheduledTake.cameraAt(
            time,
          );
          let obstacles: IObstacleState[] | undefined = obstacleSamples[place];
          if (obstacles === undefined) {
            obstacles = sampleObstacles(time);
            obstacleSamples[place] = obstacles;
          }
          samples.push({
            time,
            camera: {
              translation: resolved.position,
              rotation: resolved.rotation,
              scale: take.camera.transform.scale,
            },
            obstacles,
          });
        }
        report = evaluateCameraClearance({
          camera: take.camera.id,
          envelope: take.camera.clearance!,
          revision: runtime.revision,
          currentRevision: runtime.currentRevision,
          sampleRate: runtime.sampleRate,
          duration: props.duration,
          samples,
        });
      } catch (error) {
        refuseEvaluation(props.out, take, error);
        continue;
      }
      for (const finding of report.findings)
        props.out.push(
          "range",
          `$staged.scene.cameras[${take.index}].clearance.${finding.part === "body" ? "body" : "parentRig"}`,
          `camera "${take.camera.id}" ${finding.part} contacts obstacle "${finding.obstacle}" over the inclusive interval [${finding.start}, ${finding.end}]s; change the path, rig, or scene clearance`,
          finding,
        );
      if (report.status === "clear") reports.push(report);
    }
    return refused() ? undefined : reports;
  }

  /**
   * Sweep one camera take's body and optional parent-rig spheres over every
   * adjacent pair of samples and report each contact with each obstacle.
   *
   * For each interval, each sphere's centre travels the segment between its two
   * transformed positions, its radius grows by the camera's largest absolute
   * scale component and by the sagitta of the arc the centre sweeps under the
   * interval's shortest-path rotation, and that capsule is tested against each
   * obstacle's union of its two endpoint boxes. Touching counts as contact. A
   * single sample is tested as a stationary sphere. A revision mismatch returns
   * a `stale` report with no samples before any geometry is read.
   *
   * The capsule bound assumes linear camera translation, constant camera scale,
   * constant-speed slerp rotation and obstacles contained by their endpoint-box
   * union. The compiler refines keys and keeps staged camera scale, but the
   * sampler uses normalized lerp below about 3.6 degrees; its deviation is not
   * covered by the slerp sagitta. Direct callers must also supply the
   * constant-scale and endpoint-containment premises. Floating geometry remains
   * numerical, without pixel observation.
   *
   * Findings are ordered by interval, then body before parent rig, then
   * obstacle id in UTF-16 code-unit order, so every host reports the same
   * sequence.
   *
   * @param input - Complete current-revision camera and obstacle sample plan.
   * @returns The take's report: `clear` with no findings, `blocked` with each
   *   contact's part, obstacle and inclusive interval, or `stale`.
   * @throws Error when the sample rate or duration is invalid, when the samples
   *   omit a fixed-clock instant, leave `[0, duration]` or are not strictly
   *   increasing, or when a box is inverted, an obstacle id repeats within a
   *   sample, or the obstacle id set changes between samples.
   */
  export function evaluateCameraClearance(
    input: IAutoMovieCameraClearanceEvaluation,
  ): IAutoMovieCameraClearanceReport {
    // An unbounded rate or duration would never finish sampling, so it stays refused.
    if (input.sampleRate <= 0 || input.sampleRate === Infinity)
      throw new Error("$input.sampleRate must be greater than zero and bounded");
    if (input.duration < 0 || input.duration === Infinity)
      throw new Error("$input.duration must be non-negative and bounded");

    if (input.revision !== input.currentRevision)
      return {
        camera: input.camera,
        sampleRate: input.sampleRate,
        sampleTimes: [],
        intervals: 0,
        status: "stale",
        findings: [],
      };

    const fixedTimes: number[] = AutoMovieEngineMotionSampling.prepareWindowSampleTimes(
      0,
      input.duration,
      input.sampleRate,
    );
    const suppliedTimes: number[] = input.samples.map(
      (sample: IAutoMovieCameraClearanceSample): number => sample.time,
    );
    const suppliedTimeSet: Set<number> = new Set(suppliedTimes);
    if (
      suppliedTimes.some(
        (time: number): boolean => time < 0 || time > input.duration,
      ) ||
      suppliedTimes.some(
        (time: number, index: number): boolean =>
          index > 0 && time <= suppliedTimes[index - 1]!,
      ) ||
      fixedTimes.some((time: number): boolean => !suppliedTimeSet.has(time))
    )
      throw new Error(
        "$input.samples must contain every endpoint-inclusive fixed-clock instant in strict time order; additional causal instants are allowed",
      );

    const obstacleMaps: Map<string, IAutoMovieEvaluateCameraClearanceBox>[] =
      input.samples.map(admitObstacles);
    const nodes: string[] = [...obstacleMaps[0]!.keys()].sort(
      AutoMovieEngineText.compareCodeUnits,
    );
    for (let index: number = 1; index < obstacleMaps.length; index++) {
      const current: ReadonlyMap<string, IAutoMovieEvaluateCameraClearanceBox> =
        obstacleMaps[index]!;
      if (
        nodes.length !== current.size ||
        nodes.some((node: string): boolean => !current.has(node))
      )
        throw new Error(
          `$input.samples[${index}].obstacles must preserve the current resolved identity set`,
        );
    }
    const parts: Array<
      readonly [
        IAutoMovieCameraClearanceFinding["part"],
        IAutoMovieCameraClearanceSphere,
      ]
    > =
      input.envelope.parentRig === null
        ? [["body", input.envelope.body]]
        : [
            ["body", input.envelope.body],
            ["parent-rig", input.envelope.parentRig],
          ];

    const findings: IAutoMovieCameraClearanceFinding[] = [];
    const previousCenters: IAutoMovieVector3[] = [];
    for (
      let index: number = input.samples.length === 1 ? 0 : 1;
      index < input.samples.length;
      index++
    ) {
      const previous: number = Math.max(0, index - 1);
      const first: IAutoMovieCameraClearanceSample = input.samples[previous]!;
      const second: IAutoMovieCameraClearanceSample = input.samples[index]!;
      const scale: number = Math.max(
        Math.abs(first.camera.scale.x),
        Math.abs(first.camera.scale.y),
        Math.abs(first.camera.scale.z),
        Math.abs(second.camera.scale.x),
        Math.abs(second.camera.scale.y),
        Math.abs(second.camera.scale.z),
      );
      for (let partIndex: number = 0; partIndex < parts.length; partIndex++) {
        const [part, sphere] = parts[partIndex]!;
        // Each interval starts at the previous interval's resolved endpoint.
        const start: IAutoMovieVector3 =
          previousCenters[partIndex] ??
          sphereCenter(first.camera, sphere.center);
        const end: IAutoMovieVector3 =
          previous === index
            ? start
            : sphereCenter(second.camera, sphere.center);
        previousCenters[partIndex] = end;
        const radius: number =
          sphere.radius * scale +
          rotationArcMargin(first.camera, second.camera, sphere.center);
        for (const node of nodes) {
          const obstacle: IAutoMovieEvaluateCameraClearanceBox = unionBoxes(
            obstacleMaps[previous]!.get(node)!,
            obstacleMaps[index]!.get(node)!,
          );
          if (segmentIntersectsBox(start, end, inflateBox(obstacle, radius)))
            findings.push({
              part,
              obstacle: node,
              start: first.time,
              end: second.time,
            });
        }
      }
    }

    return {
      camera: input.camera,
      sampleRate: input.sampleRate,
      sampleTimes: suppliedTimes,
      intervals: Math.max(0, input.samples.length - 1),
      status: findings.length === 0 ? "clear" : "blocked",
      findings,
    };
  }

  /**
   * Measure the largest gap between adjacent representable depths that a
   * camera's standard perspective depth buffer leaves inside one required
   * camera-space range, and judge it against an authored maximum.
   *
   * With `levels = 2^bits - 1`, a depth `z` lies at `q(z) * levels` in code
   * units, where `q(z) = (1/near - 1/z) / (1/near - 1/far)`, and the code `k`
   * decodes to `1 / (1/near - (k/levels) * (1/near - 1/far))`. The gap between
   * adjacent codes grows with depth, so the widest cell the closed range
   * `[requiredNear, requiredFar]` touches is the one ending at, or containing,
   * `requiredFar`: codes `ceil(q(requiredFar) * levels) - 1` and that ceiling.
   * A range that ends exactly on `near` needs only code 0, which decodes
   * exactly, so it reports codes 0 and 0 and a step of 0.
   *
   * The report echoes every input, and its `status` is `invalid` for an absent
   * clip range, required range or constraint, a negative time, a clip range
   * that is not `0 < near < far`, an inverted required range, a bit depth that
   * is not a positive integer whose level count is a safe integer, a maximum
   * step that is not positive, or arithmetic that overflows binary64 or yields
   * a negative step; `outside-clipping-range` when the required range leaves
   * `[near, far]`; and otherwise `satisfied` when the step is at most the
   * maximum, equality included, else `insufficient-precision`. Only `satisfied`
   * sets `passed`.
   */
  export function evaluateAutoMovieCameraDepthPrecision(
    props: IAutoMovieEvaluateCameraDepthPrecision.IProps,
  ): IAutoMovieCameraDepthPrecisionReport {
    const base: Omit<
      IAutoMovieCameraDepthPrecisionReport,
      "lowerCode" | "upperCode" | "measuredStepMeters" | "status" | "passed"
    > = {
      camera: props.camera,
      time: props.time,
      metric: "maximum-adjacent-depth-step",
      unit: "meters",
      near: props.near,
      far: props.far,
      requiredNear: props.requiredNear,
      requiredFar: props.requiredFar,
      minimumDepthBits: props.constraint?.minimumDepthBits ?? null,
      maximumStepMeters: props.constraint?.maximumStepMeters ?? null,
    };
    function unmeasured(
      status: "invalid" | "outside-clipping-range",
    ): IAutoMovieCameraDepthPrecisionReport {
      return {
        ...base,
        lowerCode: null,
        upperCode: null,
        measuredStepMeters: null,
        status,
        passed: false,
      };
    }
    const { near, far, requiredNear, requiredFar, constraint } = props;
    if (
      near === null ||
      far === null ||
      requiredNear === null ||
      requiredFar === null ||
      constraint === null
    )
      return unmeasured("invalid");
    const levels: number = 2 ** constraint.minimumDepthBits - 1;
    if (
      props.time < 0 ||
      near <= 0 ||
      far <= near ||
      requiredNear > requiredFar ||
      !Number.isInteger(constraint.minimumDepthBits) ||
      constraint.minimumDepthBits <= 0 ||
      constraint.maximumStepMeters <= 0 ||
      levels > Number.MAX_SAFE_INTEGER
    )
      return unmeasured("invalid");
    if (requiredNear < near || requiredFar > far)
      return unmeasured("outside-clipping-range");
    const reciprocalNear: number = 1 / near;
    // A near plane this close to zero has a reciprocal past the largest double.
    if (AutoMovieEngineMath.overflowsBinary64(reciprocalNear))
      return unmeasured("invalid");
    const reciprocalSpan: number = reciprocalNear - 1 / far;
    const normalized: number =
      (reciprocalNear - 1 / requiredFar) / reciprocalSpan;
    const upperCode: number = Math.ceil(
      Math.min(1, Math.max(0, normalized)) * levels,
    );
    const lowerCode: number = Math.max(0, upperCode - 1);
    function depthAtCode(code: number): number {
      return 1 / (reciprocalNear - (code / levels) * reciprocalSpan);
    }
    const upperDepth: number = depthAtCode(upperCode);
    const lowerDepth: number = depthAtCode(lowerCode);
    if (
      AutoMovieEngineMath.overflowsBinary64(upperDepth) ||
      AutoMovieEngineMath.overflowsBinary64(lowerDepth)
    )
      return unmeasured("invalid");
    const measuredStepMeters: number = upperDepth - lowerDepth;
    if (measuredStepMeters < 0) return unmeasured("invalid");
    const passed: boolean = measuredStepMeters <= constraint.maximumStepMeters;
    return {
      ...base,
      lowerCode,
      upperCode,
      measuredStepMeters,
      status: passed ? "satisfied" : "insufficient-precision",
      passed,
    };
  }

  /**
   * Signed distance in metres from a section plane to a world point, `n̂·(p −
   * p0)`.
   *
   * Positive is the removed side, negative is the kept side, and exactly zero
   * is the plane itself, which is kept. A cut taken at a floor's own level puts
   * every vertex of that floor at exactly zero, so dropping them would delete
   * the surface the reviewer asked to stand on. `three.js` discards a fragment
   * only at a negative distance to its own plane, which the viewer builds from
   * the negated normal, so this number and the drawn pixel agree at the
   * boundary.
   *
   * Throws a `RangeError` when the plane's normal is zero, because such a plane
   * names no half-space. A non-finite query point is not refused and yields
   * `NaN`.
   */
  export function autoMovieSectionPlaneDistance(
    plane: IAutoMovieSectionPlane,
    point: IAutoMovieVector3,
  ): number {
    const length: number = Math.hypot(
      plane.normal.x,
      plane.normal.y,
      plane.normal.z,
    );
    if (length === 0)
      throw new RangeError("Section plane normal must be a non-zero vector.");

    return (
      (plane.normal.x * (point.x - plane.point.x) +
        plane.normal.y * (point.y - plane.point.y) +
        plane.normal.z * (point.z - plane.point.z)) /
      length
    );
  }

  /**
   * Whether every declared section plane keeps this world point.
   *
   * The planes intersect rather than union: a point survives only when no plane
   * removes it, and a point exactly on a plane is kept. That is what `three.js`
   * applies with `clipIntersection` false, which the viewer's
   * `applySectionPlanes` writes explicitly, so a point this reports as kept is
   * a point the renderer draws. A union would let a second plane restore what
   * the first cut away.
   *
   * An empty plane list keeps everything, which makes "no section" the absence
   * of a declaration rather than a separate mode. A degenerate plane throws the
   * `RangeError` of {@link sectionPlaneDistance} when it is reached; evaluation
   * stops at the first plane that removes the point.
   */
  export function autoMovieSectionPlanesKeepPoint(
    planes: readonly IAutoMovieSectionPlane[],
    point: IAutoMovieVector3,
  ): boolean {
    return planes.every(
      (plane: IAutoMovieSectionPlane): boolean =>
        autoMovieSectionPlaneDistance(plane, point) <= 0,
    );
  }
}

/* Sort the fixed clock, coalescing equal numbers and any NaNs as Map keys did. */
function compareClearanceTimes(left: number, right: number): number {
  if (left === right) return 0;
  if (Number.isNaN(left)) return Number.isNaN(right) ? 0 : 1;
  if (Number.isNaN(right)) return -1;
  return left - right;
}

interface IClearanceClockSample {
  time: number;
  place: number;
}

type IScheduledTake =
  | {
      take: ITake;
      ready: true;
      cameraAt: (t: number) => IAutoMovieResolvedCamera;
      clock: IClearanceClockSample[];
    }
  | { take: ITake; ready: false; error: unknown };
