import {
  AutoMovieMorphTargetDriverFactor,
  IAutoMovieDrivenCurvePoint,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMorphTargetDriver,
  type IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import * as AutoMovieGeometryShapeValidationOperations from "../../operations/AutoMovieGeometryShapeValidationOperations";
import { validateBufferLength } from "./validateBufferLength";
import { validateTupleBuffer } from "./validateTupleBuffer";

const ARKIT_CHANNELS = AutoMovieGeometryShapeValidationOperations.ARKIT_CHANNELS;
const EXPRESSION_PRESETS = AutoMovieGeometryShapeValidationOperations.EXPRESSION_PRESETS;

/**
 * Require each morph target to carry a unique name, one delta triple per
 * vertex for positions and for non-null normals, or, when sparse, strictly
 * increasing in-range integer indices with one triple per index (a glTF sparse
 * accessor), and, when driven, at least one factor, each of a skeleton bone or
 * an undriven target with a nonempty strictly increasing curve, and a name no
 * expression writes.
 *
 * An expression factor may name a preset or ARKit channel that this mesh has no
 * target for, since expressions write one weight to every part of a model.
 *
 * Expressions write preset and ARKit names without regard to case. A
 * collision would replace a driven weight. The strain solve needs that
 * weight alone before contact uses the fully expressed surface.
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
  helperNames: ReadonlySet<string> = new Set<string>(),
): void {
  const names: Set<string> = new Set<string>();
  const expressionNames: Set<string> = new Set<string>(
    [...EXPRESSION_PRESETS, ...ARKIT_CHANNELS].map((name: string): string =>
      name.toLowerCase(),
    ),
  );
  const drivers: Map<string, boolean> = new Map(
    targets.map(
      ({ name, driver }: IAutoMovieMeshMorphTarget): [string, boolean] => [
        name,
        (driver ?? null) !== null,
      ],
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
    const indices: readonly number[] | Uint32Array | null =
      target.indices ?? null;
    if (indices !== null)
      indices.forEach((index: number, k: number): void => {
        if (!Number.isInteger(index) || index < 0 || index >= vertexCount)
          collector.push(
            "range",
            `${tp}.indices[${k}]`,
            `sparse morph index must be an integer vertex reference in [0, ${vertexCount - 1}], but was ${index}`,
            index,
          );
        else if (k > 0 && index <= indices[k - 1]!)
          collector.push(
            "range",
            `${tp}.indices[${k}]`,
            `sparse morph indices must strictly increase, but ${index} follows ${indices[k - 1]}`,
            index,
          );
      });
    const triples: number = indices === null ? vertexCount : indices.length;
    const per: string =
      indices === null ? "per position vertex" : "per sparse index";
    validateTupleBuffer(target.positions, 3, `${tp}.positions`, collector);
    validateBufferLength(
      target.positions,
      triples * 3,
      `${tp}.positions`,
      `morph target positions must contain one delta triple ${per}`,
      collector,
    );
    if (target.normals !== null) {
      validateTupleBuffer(target.normals, 3, `${tp}.normals`, collector);
      validateBufferLength(
        target.normals,
        triples * 3,
        `${tp}.normals`,
        `morph target normals must contain one delta triple ${per}`,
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
    if (driver.factors.length === 0)
      collector.push(
        "type",
        `${tp}.driver.factors`,
        "driver needs at least one factor",
        driver.factors,
      );
    driver.factors.forEach(
      (factor: AutoMovieMorphTargetDriverFactor, f: number): void => {
        const fp: string = `${tp}.driver.factors[${f}]`;
        if (factor.type === "joint") {
          if (!boneNames.has(factor.bone) && !helperNames.has(factor.bone))
            collector.push(
              "type",
              `${fp}.bone`,
              `driver bone "${factor.bone}" is neither a bone nor a helper of this model's skeleton`,
              factor.bone,
            );
        } else if (
          drivers.get(factor.target) ??
          !expressionNames.has(factor.target.toLowerCase())
        )
          collector.push(
            "type",
            `${fp}.target`,
            `driver target "${factor.target}" is no undriven target whose weight an expression writes`,
            factor.target,
          );
        const points: IAutoMovieDrivenCurvePoint[] = factor.curve.points;
        if (points.length === 0)
          collector.push(
            "type",
            `${fp}.curve.points`,
            "driver curve needs at least one point",
            points,
          );
        points.forEach((point: IAutoMovieDrivenCurvePoint, k: number): void => {
          if (k > 0 && point.source <= points[k - 1]!.source)
            collector.push(
              "range",
              `${fp}.curve.points[${k}].source`,
              `curve sources must strictly increase, but ${point.source} follows ${points[k - 1]!.source}`,
              point.source,
            );
        });
      },
    );
  });
}
