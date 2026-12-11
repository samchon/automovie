import {
  IAutoMovieCameraClearanceFinding,
  IAutoMovieCameraClearanceReport,
  IAutoMovieCameraClearanceSphere,
  IAutoMovieConstraintError,
  IAutoMovieResult,
  IAutoMovieVector3,
  type IAutoMovieCameraClearanceEvaluation,
  type IAutoMovieCameraClearanceSample,
  type IAutoMovieEvaluateCameraClearanceBox,
} from "@automovie/interface";

import { prepareWindowSampleTimes } from "../keyframes/motionSampling";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { admitObstacles } from "./admitObstacles";
import { clearanceFinding } from "./clearanceFinding";
import { inflateBox } from "./inflateBox";
import { rotationArcMargin } from "./rotationArcMargin";
import { segmentIntersectsBox } from "./segmentIntersectsBox";
import { sphereCenter } from "./sphereCenter";
import { unionBoxes } from "./unionBoxes";

export function evaluateCameraClearance(
  input: IAutoMovieCameraClearanceEvaluation,
): IAutoMovieCameraClearanceReport {
  const report = evaluateCameraClearanceOutcome(input);
  if (!report.success) throw new Error(report.errors[0]!.reason);
  return report.value;
}

/** Measure an admitted sample sequence, or report its original unresolved input. */
export function evaluateCameraClearanceOutcome(
  input: IAutoMovieCameraClearanceEvaluation,
  preparedClock?: readonly number[],
): IAutoMovieResult<IAutoMovieCameraClearanceReport, IAutoMovieConstraintError, null> {
  // An unbounded rate or duration would never finish sampling, so it stays refused.
  if (input.sampleRate <= 0 || input.sampleRate === Infinity)
    return failure(clearanceFinding("range", "$input.sampleRate", input.sampleRate,
      "$input.sampleRate must be greater than zero and bounded", "Use a positive bounded rate"));
  if (input.duration < 0 || input.duration === Infinity)
    return failure(clearanceFinding("range", "$input.duration", input.duration,
      "$input.duration must be non-negative and bounded", "Use a non-negative bounded duration"));

  if (input.revision !== input.currentRevision)
    return {
      success: true,
      value: {
        camera: input.camera,
        sampleRate: input.sampleRate,
        sampleTimes: [],
        intervals: 0,
        status: "stale",
        findings: [],
      },
    };

  const fixedTimes: readonly number[] = preparedClock ?? prepareWindowSampleTimes(
    0,
    input.duration,
    input.sampleRate,
  );
  const suppliedTimes: number[] = input.samples.map(
    (sample: IAutoMovieCameraClearanceSample): number => sample.time,
  );
  const suppliedTimeSet: Set<number> = new Set(suppliedTimes);
  const invalidTime = suppliedTimes.findIndex(
    (time, index) => time < 0 || time > input.duration ||
      (index > 0 && time <= suppliedTimes[index - 1]!),
  );
  const missingTime = invalidTime < 0
    ? fixedTimes.find((time) => !suppliedTimeSet.has(time))
    : undefined;
  if (invalidTime >= 0 || missingTime !== undefined)
    return failure(clearanceFinding(
      invalidTime >= 0 ? "temporal" : "coverage",
      invalidTime >= 0 ? `$input.samples[${invalidTime}].time` : "$input.samples",
      invalidTime >= 0 ? suppliedTimes[invalidTime] : missingTime,
      "$input.samples must contain every endpoint-inclusive fixed-clock instant in strict time order; additional causal instants are allowed",
      "Supply ordered sample instants including every endpoint-inclusive fixed-clock instant",
    ));

  const obstacleMaps: Map<string, IAutoMovieEvaluateCameraClearanceBox>[] = [];
  for (const [index, sample] of input.samples.entries()) {
    const admitted = admitObstacles(sample, index);
    if (!admitted.success) return admitted;
    obstacleMaps.push(admitted.value);
  }
  const nodes: string[] = [...obstacleMaps[0]!.keys()].sort(compareCodeUnits);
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
        previous === index ? start : sphereCenter(second.camera, sphere.center);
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
    success: true,
    value: {
      camera: input.camera,
      sampleRate: input.sampleRate,
      sampleTimes: suppliedTimes,
      intervals: Math.max(0, input.samples.length - 1),
      status: findings.length === 0 ? "clear" : "blocked",
      findings,
    },
  };
}

function failure(error: IAutoMovieConstraintError): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
  return { success: false, value: null, errors: [error] };
}
