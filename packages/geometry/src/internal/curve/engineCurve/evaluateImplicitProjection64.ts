import {
  type AutoMovieVector3Tuple,
  type IAutoMovieEvaluateImplicitProjection64,
} from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { powBinary64 } from "../../binary64/binary64Operations";
import { add as add64 } from "../engineCurveMath64/add";
import { clone as clone64 } from "../engineCurveMath64/clone";
import { scale as scale64 } from "../engineCurveMath64/scale";
import type { IEvaluateImplicitProjection64RaySample } from "./IEvaluateImplicitProjection64RaySample";
import type { IEvaluateImplicitProjection64Trial } from "./IEvaluateImplicitProjection64Trial";

/**
 * Continue an implicit level along one constant physical direction.
 *
 * Second derivatives propagate analytically when given. Four homotopy steps
 * start at the seed's level, and backtracking Newton accepts only decreasing
 * residuals within the search distance. A singular direction, unsupported query
 * or failed solve throws with its ray samples; the seed is never returned
 * instead. The root is not certified unique.
 */
export function evaluateImplicitProjection64(
  props: IAutoMovieEvaluateImplicitProjection64.IProps,
): IAutoMovieEvaluateImplicitProjection64.IResult {
  const count: number = props.partials.length;
  if (
    count < 1 ||
    count > 2 ||
    props.target.partials.length !== count ||
    props.maxDistanceMm <= 0 ||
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
      "One or two implicit parameter jets and a positive physical search distance required",
    );
  const length: number = Math.hypot(...props.direction);
  if (length <= 0)
    throw new Error("A non-zero implicit projection direction is required");
  const direction: AutoMovieVector3Tuple = scale64(props.direction, 1 / length);
  type Field = ReturnType<typeof props.field>;
  let offset: number = 0;
  let point: AutoMovieVector3Tuple = clone64(props.point);
  let jet: Field = props.field(point);
  const initial: number = jet.value;
  const tolerance: number = 1e-10;
  let currentStage: number = 0,
    currentIteration: number = 0,
    currentTarget: number = initial;
  let trials: IEvaluateImplicitProjection64Trial[] = [];
  for (let stage: number = 1; stage <= 4; ++stage) {
    const target: number =
      initial + ((props.target.value - initial) * stage) / 4;
    currentStage = stage;
    currentTarget = target;
    let converged: boolean = false;
    for (let iteration: number = 0; iteration < 12; ++iteration) {
      currentIteration = iteration;
      trials = [];
      const residual: number = jet.value - target;
      if (Math.abs(residual) <= tolerance) {
        converged = true;
        break;
      }
      const denominator: number = AutoMovieGeometrySolidVector.dot(
        jet.gradient,
        direction,
      );
      if (Math.abs(denominator) <= 1e-12)
        fail("singular-continuation-direction");
      const step: number = residual / denominator;
      let accepted: boolean = false;
      for (let trial: number = 0; trial < 8; ++trial) {
        const candidate: number = offset - step / powBinary64(2, trial);
        if (Math.abs(candidate) > props.maxDistanceMm) {
          trials.push({
            offsetMm: candidate,
            insideDomain: false,
            level: null,
            directionalDerivative: null,
          });
          continue;
        }
        const position: AutoMovieVector3Tuple = add64(
          props.point,
          scale64(direction, candidate),
        );
        const value: Field = props.field(position);
        trials.push({
          offsetMm: candidate,
          insideDomain: true,
          level: value.value,
          directionalDerivative: AutoMovieGeometrySolidVector.dot(
            value.gradient,
            direction,
          ),
        });
        if (Math.abs(value.value - target) < Math.abs(residual)) {
          offset = candidate;
          point = position;
          jet = value;
          accepted = true;
          break;
        }
      }
      if (!accepted) fail("no-decreasing-step-in-domain");
    }
    if (!converged && Math.abs(jet.value - target) > tolerance)
      fail("bounded-iterations-exhausted");
  }
  const denominator: number = AutoMovieGeometrySolidVector.dot(
    jet.gradient,
    direction,
  );
  if (Math.abs(denominator) <= 1e-12) fail("singular-final-jet-direction");
  const partials: AutoMovieVector3Tuple[] = props.partials.map(
    (p: AutoMovieVector3Tuple, axis: number): AutoMovieVector3Tuple =>
      add64(
        p,
        scale64(
          direction,
          (props.target.partials[axis]! -
            AutoMovieGeometrySolidVector.dot(jet.gradient, p)) /
            denominator,
        ),
      ),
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
                const h: AutoMovieVector3Tuple = [
                  AutoMovieGeometrySolidVector.dot(jet.hessian[0]!, partials[j]!),
                  AutoMovieGeometrySolidVector.dot(jet.hessian[1]!, partials[j]!),
                  AutoMovieGeometrySolidVector.dot(jet.hessian[2]!, partials[j]!),
                ];
                const value: number =
                  (props.target.seconds![i]![j]! -
                    AutoMovieGeometrySolidVector.dot(jet.gradient, p) -
                    AutoMovieGeometrySolidVector.dot(partials[i]!, h)) /
                  denominator;
                return add64(p, scale64(direction, value));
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
  };

  /**
   * Throw the failed continuation before the caller rejects geometry.
   *
   * Ray samples use the declared domain and never pick replacement roots;
   * sampling cannot certify a polynomial's attainable range.
   */
  function fail(reason: string): never {
    const raySamples: IEvaluateImplicitProjection64RaySample[] = [];
    for (let i: number = 0; i <= 16; ++i) {
      const distance: number = props.maxDistanceMm * (i / 8 - 1);
      const value: Field = props.field(
        add64(props.point, scale64(direction, distance)),
      );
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
      `Implicit continuation failure ${JSON.stringify({
      schema: "implicit-continuation-failure-v1",
      reason,
      seedPointMm: props.point,
      seedPartialsMm: props.partials,
      direction,
      maxDistanceMm: props.maxDistanceMm,
      initialLevel: initial,
      targetLevel: props.target.value,
      targetPartials: props.target.partials,
      stage: currentStage,
      iteration: currentIteration,
      stageTargetLevel: currentTarget,
      pointMm: point,
      offsetMm: offset,
      level: jet.value,
      gradientPerMm: jet.gradient,
      directionalDerivative: AutoMovieGeometrySolidVector.dot(
        jet.gradient,
        direction,
      ),
      stageResidual: jet.value - currentTarget,
      finalResidual: jet.value - props.target.value,
      trials,
      raySamples,
      qualification:
        "Bounded samples and one failed local continuation; no global root existence or absence certificate",
    })}`,
    );
  }
}
