import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFold } from "./IFold";
import type { IJacobianProps } from "./IJacobianProps";
import type { IJacobianVariable } from "./IJacobianVariable";
import { column } from "./column";
import { prepareFold } from "./prepareFold";

const subtract = AutoMovieGeometryVector3.subtract;

export function preparePointJacobian(
  props: IJacobianProps,
): (
  variables: readonly IJacobianVariable[],
  point: IAutoMovieVector3,
) => IAutoMovieVector3[] {
  const fold: IFold = prepareFold(props);
  return (
    variables: readonly IJacobianVariable[],
    point: IAutoMovieVector3,
  ): IAutoMovieVector3[] =>
    fold(
      variables.map(({ axis, origin }: IJacobianVariable): IAutoMovieVector3 =>
        column(axis, subtract(point, origin)),
      ),
    );
}
