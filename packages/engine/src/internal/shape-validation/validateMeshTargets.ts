import {
  IAutoMovieDrivenCurvePoint,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMorphTargetDriver,
  IAutoMovieMorphTargetDriverFactor,
  type IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { ARKIT_CHANNELS } from "./ARKIT_CHANNELS";
import { EXPRESSION_PRESETS } from "./EXPRESSION_PRESETS";
import { validateBufferLength } from "./validateBufferLength";
import { validateTupleBuffer } from "./validateTupleBuffer";

/**
 * Require each morph target to carry a unique name, one delta triple per
 * vertex for positions and for non-null normals, and, when driven, a skeleton
 * bone, a nonempty strictly increasing curve and a name no expression
 * writes.
 *
 * Expressions write preset and ARKit names after the pose, matching ignoring
 * case, so a driven target under such a name would lose its weight every
 * frame.
 *
 * T targets over V vertices cost O(T V) with one name set and one folded
 * expression-name set per call.
 *
 * Only collector rows remain; buffers stay borrowed.
 */
export function validateMeshTargets(
  targets: IAutoMovieMeshMorphTarget[],
  vertexCount: number,
  path: string,
  boneNames: ReadonlySet<string>,
  collector: IAutoMovieViolationAppendSink,
): void {
  const names: Set<string> = new Set<string>();
  const expressionNames: Set<string> = new Set<string>(
    [...EXPRESSION_PRESETS, ...ARKIT_CHANNELS].map((name: string): string =>
      name.toLowerCase(),
    ),
  );
  targets.forEach((target: IAutoMovieMeshMorphTarget, i: number): void => {
    const tp: string = `${path}[${i}]`;
    if (names.has(target.name))
      collector.push(
        "type",
        `${tp}.name`,
        `morph target name "${target.name}" is duplicated`,
        target.name,
      );
    names.add(target.name);
    validateTupleBuffer(target.positions, 3, `${tp}.positions`, collector);
    validateBufferLength(
      target.positions,
      vertexCount * 3,
      `${tp}.positions`,
      "morph target positions must contain one delta triple per position vertex",
      collector,
    );
    if (target.normals !== null) {
      validateTupleBuffer(target.normals, 3, `${tp}.normals`, collector);
      validateBufferLength(
        target.normals,
        vertexCount * 3,
        `${tp}.normals`,
        "morph target normals must contain one delta triple per position vertex",
        collector,
      );
    }
    const driver: IAutoMovieMorphTargetDriver | null = target.driver ?? null;
    if (driver === null) return;
    if (expressionNames.has(target.name.toLowerCase()))
      collector.push(
        "type",
        `${tp}.name`,
        `driven morph target "${target.name}" shares its name with an expression preset or ARKit channel, which expressions overwrite`,
        target.name,
      );
    if (!boneNames.has(driver.bone))
      collector.push(
        "type",
        `${tp}.driver.bone`,
        `driver bone "${driver.bone}" is not a bone of this model's skeleton`,
        driver.bone,
      );
    const points: IAutoMovieDrivenCurvePoint[] = driver.curve.points;
    if (points.length === 0)
      collector.push(
        "type",
        `${tp}.driver.curve.points`,
        "driver curve needs at least one point",
        points,
      );
    points.forEach((point: IAutoMovieDrivenCurvePoint, k: number): void => {
      const pp: string = `${tp}.driver.curve.points[${k}]`;
      if (k > 0 && point.source <= points[k - 1]!.source)
        collector.push(
          "range",
          `${pp}.source`,
          `curve sources must strictly increase, but ${point.source} follows ${points[k - 1]!.source}`,
          point.source,
        );
    });
    const factors: readonly IAutoMovieMorphTargetDriverFactor[] =
      driver.factors ?? [];
    factors.forEach(
      (factor: IAutoMovieMorphTargetDriverFactor, f: number): void => {
        const fp: string = `${tp}.driver.factors[${f}]`;
        if (!boneNames.has(factor.bone))
          collector.push(
            "type",
            `${fp}.bone`,
            `driver factor bone "${factor.bone}" is not a bone of this model's skeleton`,
            factor.bone,
          );
        const fPoints: IAutoMovieDrivenCurvePoint[] = factor.curve.points;
        if (fPoints.length === 0)
          collector.push(
            "type",
            `${fp}.curve.points`,
            "driver factor curve needs at least one point",
            fPoints,
          );
        fPoints.forEach((point: IAutoMovieDrivenCurvePoint, k: number): void => {
          const pp: string = `${fp}.curve.points[${k}]`;
          if (k > 0 && point.source <= fPoints[k - 1]!.source)
            collector.push(
              "range",
              `${pp}.source`,
              `curve sources must strictly increase, but ${point.source} follows ${fPoints[k - 1]!.source}`,
              point.source,
            );
        });
      },
    );
  });
}
