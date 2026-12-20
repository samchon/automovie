import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFold } from "./IFold";
import type { IJacobianCoupling } from "./IJacobianCoupling";
import type { IJacobianProps } from "./IJacobianProps";

const addScaled = AutoMovieGeometryVector3.addScaled;
const create = AutoMovieGeometryVector3.create;

export function prepareFold(props: IJacobianProps): IFold {
  const couplings: readonly IJacobianCoupling[] =
    props.couplings?.map(
      (
        coupling: IJacobianCoupling,
      ): IJacobianCoupling => ({ ...coupling }),
    ) ?? [];
  return (columns: IAutoMovieVector3[]): IAutoMovieVector3[] => {
    for (const { driver, driven, ratio } of couplings) {
      columns[driver] = addScaled(
        columns[driver]!,
        columns[driven]!,
        ratio,
      );
      columns[driven] = create(0, 0, 0);
    }
    return columns;
  };
}
