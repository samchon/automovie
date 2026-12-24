import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** Leave a body where it is, without a time of its own. Its root has curves only when it is asked. */
export function standStill(
  { body, root: { position, rotation }, values }: IAutoMovieResolvedPose.IBody,
  start: number,
  rooted: boolean,
): IAutoMovieResolvedPieces {
  const hold = (
    kind: IAutoMovieStagedCurve["kind"],
    numbers: readonly number[],
  ): IAutoMovieStagedCurve => ({
    kind,
    width: numbers.length as IAutoMovieStagedCurve["width"],
    times: Float64Array.of(start, start + 1),
    coefficients: Float64Array.from(numbers.flatMap((one) => [one, 0, 0, 0])),
  });
  return {
    body,
    interval: { start, end: start },
    holder: -1,
    place: rooted ? hold("place", [position.x, position.y, position.z]) : null,
    attitude: rooted
      ? hold("attitude", [rotation.x, rotation.y, rotation.z, rotation.w])
      : null,
    coordinates: Array.from(values, () => null),
    still: values.slice(),
  };
}
