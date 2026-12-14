import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFold } from "./IFold";
import type { IJacobianProps } from "./IJacobianProps";
import type { IJacobianVariable } from "./IJacobianVariable";
import { column } from "./column";
import { prepareFold } from "./prepareFold";

export function prepareDirectionJacobian(
  props: IJacobianProps,
): (
  variables: readonly IJacobianVariable[],
  direction: IAutoMovieVector3,
) => IAutoMovieVector3[] {
  const fold: IFold = prepareFold(props);
  return (
    variables: readonly IJacobianVariable[],
    direction: IAutoMovieVector3,
  ): IAutoMovieVector3[] =>
    fold(
      variables.map(({ axis }: IJacobianVariable): IAutoMovieVector3 =>
        column(axis, direction),
      ),
    );
}
