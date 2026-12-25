import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type {
  IAutoMovieConstructionSplitCompose,
} from "../../geometry/construction/IAutoMovieConstructionSplitCompose";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";

export function basisConstructionSplitCompose(
  frame: IAutoMovieConstructionSplitCompose.IBasisFrame,
  sign: 1 | -1,
): IAutoMovieConstructionSplitCompose.IBasis | null {
  const u: AutoMovieVector3Tuple = [frame.u[0]!, frame.u[1]!, frame.u[2]!];
  const v: AutoMovieVector3Tuple = [frame.v[0]!, frame.v[1]!, frame.v[2]!];
  const x: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(u);
  const y: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(v);
  const z: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
    AutoMovieGeometrySolidVector.scale(
      AutoMovieGeometrySolidVector.cross(v, u),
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
