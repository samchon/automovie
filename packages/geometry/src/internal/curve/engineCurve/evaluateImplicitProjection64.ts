import {
  type AutoMovieVector3Tuple,
  type IAutoMovieEvaluateImplicitProjection64,
} from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { add } from "../engineCurveMath64/add";
import { scale } from "../engineCurveMath64/scale";
import type { IEvaluateImplicitProjection64RaySample } from "./IEvaluateImplicitProjection64RaySample";
import type { IImplicitRayRead } from "./IImplicitRayRead";
import type { IImplicitRayRoot } from "./IImplicitRayRoot";
import { firstImplicitRayRoot } from "./firstImplicitRayRoot";

/**
 * Move a point along one constant physical direction onto the nearest crossing of
 * an implicit level, on either side.
 *
 * Derivatives by the caller's parameters propagate analytically when given. A
 * level without a crossing in the search distance, or one the ray only touches,
 * throws with its ray samples; the seed is never returned instead.
 */
export function evaluateImplicitProjection64(
  props: IAutoMovieEvaluateImplicitProjection64.IProps,
): IAutoMovieEvaluateImplicitProjection64.IResult {
  const count: number = props.partials.length;
  if (
    count < 1 ||
    props.target.partials.length !== count ||
    props.maxDistanceMm <= 0 ||
    (props.maxCurvature !== undefined && props.maxCurvature < 0) ||
    (props.seconds !== undefined &&
      (props.seconds.length !== count ||
        props.seconds.some(
          (row: readonly AutoMovieVector3Tuple[]): boolean =>
            row.length !== count,
        ) ||
        props.target.seconds?.length !== count ||
        props.target.seconds.some(
          (row: readonly number[]): boolean => row.length !== count,
        )))
  )
    throw new Error(
      "One or more implicit parameter jets, a positive physical search distance and a nonnegative curvature bound required",
    );
  const unit: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
    props.direction,
  );
  if (unit === null)
    throw new Error("A non-zero implicit projection direction is required");
  const direction: AutoMovieVector3Tuple = unit;
  type Field = ReturnType<typeof props.field>;
  const fields: Map<number, Field> = new Map();
  /** The field at an offset, which both searches, the result and a report share. */
  function fieldAt(offset: number): Field {
    let field: Field | undefined = fields.get(offset);
    if (field === undefined) {
      field = props.field(place(offset));
      fields.set(offset, field);
    }
    return field;
  }
  const initial: number = fieldAt(0).value;
  // A thousand-millionth of the search is a nanometre in a metre, below anything a view shows.
  // Offsets closer than the rounding of the seed share one point once added to it.
  const farthest: number = Math.max(...props.point.map(Math.abs));
  const resolution: number = Math.max(
    1e-9 * props.maxDistanceMm,
    8 * Number.EPSILON * farthest,
  );
  // A place on the ray is off by less than two epsilons of the reach. Four times that lets
  // the true gradient between the two places be up to four times the one read.
  const placing: number =
    8 * Number.EPSILON * (farthest + props.maxDistanceMm);
  function search(side: number, reach: number): IImplicitRayRoot | null {
    return firstImplicitRayRoot(
      (at: number): IImplicitRayRead => {
        const field: Field = fieldAt(side * at);
        const { value, gradient } = field;
        return {
          value: value - props.target.value,
          slope: side * AutoMovieGeometrySolidVector.dot(gradient, direction),
          bend: props.maxCurvature ?? AutoMovieGeometrySolidVector.dot(direction, [
            AutoMovieGeometrySolidVector.dot(field.hessian[0]!, direction),
            AutoMovieGeometrySolidVector.dot(field.hessian[1]!, direction),
            AutoMovieGeometrySolidVector.dot(field.hessian[2]!, direction),
          ]),
          // The field may be off by 64 epsilons. The differences, the direction's length
          // and the enclosures formed from them add fewer than 32.
          noise:
            96 *
              Number.EPSILON *
              Math.max(Math.abs(value), Math.abs(props.target.value)) +
            placing * AutoMovieGeometrySolidVector.norm(gradient),
        };
      },
      reach,
      props.maxCurvature,
      resolution,
    );
  }
  function place(offset: number): AutoMovieVector3Tuple {
    return add(props.point, scale(direction, offset));
  }
  const ahead: IImplicitRayRoot | null = search(1, props.maxDistanceMm);
  const behind: IImplicitRayRoot | null =
    ahead?.at === 0 ? null : search(-1, ahead?.at ?? props.maxDistanceMm);
  const root: IImplicitRayRoot | null = behind ?? ahead;
  if (root === null) return fail("no-crossing-in-domain", null);
  const offset: number = root === behind ? -root.at : root.at;
  if (root.touching) return fail("level-touched-without-crossing", offset);
  const point: AutoMovieVector3Tuple = place(offset);
  const jet: Field = fieldAt(offset);
  const denominator: number = AutoMovieGeometrySolidVector.dot(
    jet.gradient,
    direction,
  );
  const partials: AutoMovieVector3Tuple[] = props.partials.map(
    (p: AutoMovieVector3Tuple, axis: number): AutoMovieVector3Tuple =>
      add(
        p,
        scale(
          direction,
          (props.target.partials[axis]! -
            AutoMovieGeometrySolidVector.dot(jet.gradient, p)) /
            denominator,
        ),
      ),
  );
  // Column j of the second partials shares one Hessian product for every i.
  const products: AutoMovieVector3Tuple[] | undefined =
    props.seconds === undefined ? undefined : partials.map(
      (partial: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
        AutoMovieGeometrySolidVector.dot(jet.hessian[0]!, partial),
        AutoMovieGeometrySolidVector.dot(jet.hessian[1]!, partial),
        AutoMovieGeometrySolidVector.dot(jet.hessian[2]!, partial),
      ],
    );
  const seconds: AutoMovieVector3Tuple[][] =
    props.seconds === undefined
      ? []
      : props.seconds.map(
          (
            row: readonly AutoMovieVector3Tuple[],
            i: number,
          ): AutoMovieVector3Tuple[] =>
            row.map(
              (p: AutoMovieVector3Tuple, j: number): AutoMovieVector3Tuple => {
                const h: AutoMovieVector3Tuple = products![j]!;
                const value: number =
                  (props.target.seconds![i]![j]! -
                    AutoMovieGeometrySolidVector.dot(jet.gradient, p) -
                    AutoMovieGeometrySolidVector.dot(partials[i]!, h)) /
                  denominator;
                return add(p, scale(direction, value));
              },
            ),
        );
  return {
    point,
    partials,
    seconds,
    offsetMm: offset,
    residual: jet.value - props.target.value,
    directionalDerivative: denominator,
    proven: props.maxCurvature !== undefined,
  };

  /**
   * Throw the failed search before the caller rejects geometry.
   *
   * Ray samples use the declared domain and never pick replacement roots.
   */
  function fail(reason: string, touched: number | null): never {
    const raySamples: IEvaluateImplicitProjection64RaySample[] = [];
    for (let i: number = 0; i <= 16; ++i) {
      const distance: number = props.maxDistanceMm * (i / 8 - 1);
      const value: Field = fieldAt(distance);
      raySamples.push({
        offsetMm: distance,
        level: value.value,
        directionalDerivative: AutoMovieGeometrySolidVector.dot(
          value.gradient,
          direction,
        ),
      });
    }
    throw new Error(
      `Implicit projection failure ${JSON.stringify({
      schema: "implicit-projection-failure-v2",
      reason,
      seedPointMm: props.point,
      seedPartialsMm: props.partials,
      direction,
      maxDistanceMm: props.maxDistanceMm,
      initialLevel: initial,
      targetLevel: props.target.value,
      targetPartials: props.target.partials,
      touchedOffsetMm: touched,
      raySamples,
      qualification:
        props.maxCurvature === undefined
          ? "No bound on the second derivative was stated, so a crossing may exist"
          : touched !== null
            ? "The level is met within the rounding or the search resolution, so two crossings closer than that may exist"
            : "No crossing exists on the ray within the stated bound on the second derivative",
    })}`,
    );
  }
}
