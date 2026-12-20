import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryViewAxisJet,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieHumanNativeProjectionPath,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
  IAutoMovieViewPart,
} from "@automovie/interface";

/**
 * Place material station s where the current axis puts c + lambda (s - c),
 * over the whole source domain.
 *
 * The first jet is lambda times the original constant tangent and the second
 * jet is zero, both exact on the declared straight constant frame; a
 * requested outline parameter converts them once through the engine's jet
 * owner. A constant world shift moves every frame origin and no derivative.
 * lambda === 1 with no shift borrows the current axis literally, so the
 * original stays bit-exact. A nonpositive scale, or a mapped domain end that
 * overflows, refuses rather than clamping.
 */
export function humanNativeProjectionPathPlace(
  currentAxis: IAutoMovieViewAxis.IAxis,
  original: IAutoMovieViewPart,
  lambda: number,
  origin: number,
  currentJet: IAutoMovieViewAxisJet.IJet,
  shift: AutoMovieVector3Tuple,
): IAutoMovieHumanNativeProjectionPath.IPrepared {
  const direction: AutoMovieVector3Tuple = currentJet.first.origin;
  const speed: number = Math.hypot(...direction);
  if (speed === Infinity || speed <= 0)
    throw new Error(
      "Native projection path has no positive original speed",
    );
  if (lambda <= 0)
    throw new Error("Native projection path needs a positive scale");
  const still: boolean = shift.every((x: number): boolean => x === 0);
  if (lambda === 1 && still)
    return { axis: currentAxis, maximumSpeed: speed, materialBreaks: [] };

  // Every station of the source domain, cap included, takes the same map.
  function map(station: number): number {
    return origin + lambda * (station - origin);
  }
  const ends: readonly number[] = [
    map(original.stations[0]!),
    map(original.stations.at(-1)!),
  ];
  const first: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    direction,
    lambda,
  );
  // An outward-rounded bound that lands on an integer N would let the sampler cut each interval into
  // exactly N rows, whose rounded spans exceed span/N by an ulp; the next float keeps it a strict bound.
  const rounded: number = AutoMovieGeometryMath.adjacentFloat64(
    lambda * speed,
    true,
  );
  const maximumSpeed: number = Number.isInteger(rounded)
    ? AutoMovieGeometryMath.adjacentFloat64(rounded, true)
    : rounded;
  if (
    ![...ends, ...first, maximumSpeed].every((value: number): boolean => Math.abs(value) !== Infinity) ||
      ends[1]! <= ends[0]! ||
      maximumSpeed <= 0
  )
    throw new Error(
      "Native projection path scale is not representable on its material domain",
    );
  const zero: AutoMovieVector3Tuple = [0, 0, 0];
  function placed(station: number): IAutoMovieLoftSectionFrame {
    const frame: IAutoMovieLoftSectionFrame = currentAxis.at(map(station));
    return still
      ? frame
      : {
          ...frame,
          origin: AutoMovieGeometrySolidVector.add(frame.origin, shift),
        };
  }
  const axis: IAutoMovieViewAxis.IAxis = {
    at: placed,
    jet: (
      station: number,
      parameter?: IAutoMovieConstructionOutlineParameter,
    ): IAutoMovieViewAxisJet.IJet | null =>
      AutoMovieGeometryViewAxisJet.parameter(
        AutoMovieGeometryViewAxisJet.fixed(placed(station), first, zero),
        parameter,
        station,
      ),
  };
  return { axis, maximumSpeed, materialBreaks: [] };
}
