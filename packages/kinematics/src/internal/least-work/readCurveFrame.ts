import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** Read the seven frame components together, differentiating only on request. */
export function readCurveFrame(
  place: IAutoMovieStagedCurve | null,
  attitude: IAutoMovieStagedCurve | null,
  second: number,
  side: AutoMovieCompilerSide,
  speeds: boolean,
): {
  readonly at: IAutoMovieRigidTransform;
  readonly raw: IAutoMovieQuaternion;
  readonly size: number;
  readonly change: Float64Array | null;
} {
  const values = new Float64Array(7);
  const change = speeds ? new Float64Array(7) : null;
  if (place) AutoMovieGeometryCubicPieceOperations.readStagedCurve(place, second, side, values, change, 0);
  if (attitude) AutoMovieGeometryCubicPieceOperations.readStagedCurve(attitude, second, side, values, change, 3);
  else values[6] = 1;
  const raw = { x: values[3]!, y: values[4]!, z: values[5]!, w: values[6]! };
  const { x, y, z, w } = raw;
  const size = attitude ? Math.sqrt(x * x + y * y + z * z + w * w) : 1;
  return {
    at: {
      position: { x: values[0]!, y: values[1]!, z: values[2]! },
      rotation: size === 1 ? raw
        : { x: x / size, y: y / size, z: z / size, w: w / size },
    },
    raw,
    size,
    change,
  };
}
