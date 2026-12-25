import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedMass,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read where the centre of a record is at a second and how fast it goes. */
export function readMass(
  { centre }: Pick<IAutoMovieResolvedMass, "centre">,
  second: number,
  side: AutoMovieCompilerSide,
): { readonly value: IAutoMovieVector3; readonly rate: IAutoMovieVector3 } {
  const [value, rate] = [new Float64Array(3), new Float64Array(3)];
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    centre,
    second,
    side,
    value,
    rate,
  );
  return {
    value: { x: value[0]!, y: value[1]!, z: value[2]! },
    rate: { x: rate[0]!, y: rate[1]!, z: rate[2]! },
  };
}
