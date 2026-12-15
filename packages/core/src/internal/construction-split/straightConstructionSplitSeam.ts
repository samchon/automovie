import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSplitSeam,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";
import { refuseGeometry } from "../geometry-result/refuseGeometry";

export function straightConstructionSplitSeam(
  input: IAutoMovieConstructionSplitSeam.IStraightInput,
): IAutoMovieResult<IAutoMovieConstructionSplitSeam.ISeam, IAutoMovieGeometryError, null> {
  const pa = input.host.jet(input.station, input.seam.startPhaseRad);
  const pb = input.host.jet(input.station, input.seam.endPhaseRad);
  if (!pa.success) return pa;
  if (!pb.success) return pb;
  const A: AutoMovieVector3Tuple = pa.value.p;
  const B: AutoMovieVector3Tuple = pb.value.p;
  const e1: AutoMovieVector3Tuple | null = AutoMovieCoreSolidVector.unit(
    AutoMovieCoreSolidVector.sub(B, A),
  );
  if (e1 === null)
    return refuseGeometry("construction", "the seam's ends coincide");
  // The plane's second axis, as `create` takes it: a composed end's bisector when one is given, else the end normal.
  const toward: AutoMovieVector3Tuple = input.heading ?? input.normal;
  const square: AutoMovieVector3Tuple | null = AutoMovieCoreSolidVector.unit(
    AutoMovieCoreSolidVector.sub(
      toward,
      AutoMovieCoreSolidVector.scale(
        e1,
        AutoMovieCoreSolidVector.dot(toward, e1),
      ),
    ),
  );
  if (square === null)
    return refuseGeometry("construction", input.heading === undefined
          ? "the host end's normal runs along the chord, so no seam plane stands"
          : "the seam's heading runs along the chord, so no seam plane stands");
  const e2: AutoMovieVector3Tuple =
    AutoMovieCoreSolidVector.dot(square, input.normal) < 0
      ? AutoMovieCoreSolidVector.scale(square, -1)
      : square;
  const length: number = AutoMovieCoreSolidVector.norm(
    AutoMovieCoreSolidVector.sub(B, A),
  );
  const value: IAutoMovieConstructionSplitSeam.ISeam = {
    ends: [A, B],
    normal: AutoMovieCoreSolidVector.cross(e1, e2),
    length,
    at: (t: number): IAutoMovieConstructionSplitSeam.IPoint => ({
      point: AutoMovieCoreSolidVector.add(
        A,
        AutoMovieCoreSolidVector.scale(
          e1,
          Math.min(1, Math.max(0, t)) * length,
        ),
      ),
      tangent: e1,
      bend: [0, 0, 0],
    }),
  };
  return { success: true, value };
}
