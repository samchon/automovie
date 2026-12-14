import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSplitCompose,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/AutoMovieCoreSolidVector";

export function basisConstructionSplitCompose(
  frame: IAutoMovieConstructionSplitCompose.IBasisFrame,
  sign: 1 | -1,
): IAutoMovieConstructionSplitCompose.IBasis | null {
  const u: AutoMovieVector3Tuple = [frame.u[0]!, frame.u[1]!, frame.u[2]!];
  const v: AutoMovieVector3Tuple = [frame.v[0]!, frame.v[1]!, frame.v[2]!];
  const x: AutoMovieVector3Tuple | null = AutoMovieCoreSolidVector.unit(u);
  const y: AutoMovieVector3Tuple | null = AutoMovieCoreSolidVector.unit(v);
  const z: AutoMovieVector3Tuple | null = AutoMovieCoreSolidVector.unit(
    AutoMovieCoreSolidVector.scale(
      AutoMovieCoreSolidVector.cross(v, u),
      sign,
    ),
  );
  if (x === null || y === null || z === null) return null;
  return {
    origin: [frame.origin[0]!, frame.origin[1]!, frame.origin[2]!],
    x,
    y,
    z,
  };
}
