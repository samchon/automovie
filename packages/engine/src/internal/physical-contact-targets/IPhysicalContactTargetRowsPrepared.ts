import type {
  IAutoMoviePhysicalContactBindingRows,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPreparedContactPoint } from "./IPreparedContactPoint";
import type { PhysicalContactTargetRowList } from "./PhysicalContactTargetRowList";

export type IPhysicalContactTargetRowsPrepared = {
  initial: Record<string, IAutoMovieRigidTransform>;
  rows: PhysicalContactTargetRowList[];
  bindings: IAutoMoviePhysicalContactBindingRows.IResult;
  points: IPreparedContactPoint[];
  iterations: number;
  tolerance: number;
  coupledScalarRows: number;
};
