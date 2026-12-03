import {
  AutoMovieEngineMath,
  AutoMovieEngineSolidVector,
  AutoMovieEngineViewAxisJet,
} from "@automovie/engine";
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
 * A part's projection as one uniform axial scale of its whole material path
 * about a declared origin.
 *
 * The caller supplies its known straight, constant-frame skin axis; finite
 * consistency readings do not prove straightness of an arbitrary callback.
 * Scalar outlines, cap parameters, material addresses and skeleton frames are
 * not changed by this owner: the section at material station s is placed where
 * the original axis puts station c + lambda (s - c). On a straight constant
 * frame that map moves every section along the axis by (lambda - 1)(s - c) and
 * keeps its outline values, so the part's side profile, cap included, is the
 * affine image (x, r) -> (c + lambda (x - c), r) of the original. A positive
 * affine map keeps the sign of every curvature, so the projected outline has
 * exactly the original's convex and concave runs and inflections (basis: affine
 * invariance of the sign of the planar curvature x'y'' - y'x'', which scales by
 * lambda > 0).
 *
 * The earlier law re-parameterized only the stretch past the rail, with slope
 * one at both ends and a faster middle; its varying slope added two inflections
 * to every convex outline. That law is retired.
 */
export namespace AutoMovieHumanNativeProjectionPath {
  /**
   * Own the original endpoint world metric for one reader lifetime. The native
   * descriptor determines T, L=T-R and the actual axis2; no caller supplies a
   * replacement calibration number. Two Point0 and three station2 attempts are
   * counted at their actual calls. Inputs remain borrowed immutable.
   *
   * @param original Actual original bank descriptor with a native top cap.
   * @param rail Fixed original material rail R, inside that source domain, mm.
   * @returns The one measured D0 and a closure bound to that original identity.
   * @throws An unavailable/malformed original, nonpositive metric or foreign
   *   source.
   */
  export function prepare(
    original: IAutoMovieViewPart,
    rail: number,
  ): IAutoMovieHumanNativeProjectionPath.IProjectionOwner {
    const tip: number = original.stations.at(-1)!;
    const length: number = tip - rail;
    if (
      length <= 0 || rail < original.stations[0]! || original.pole !== "top" && original.pole !== "both"
    )
      throw new Error(
        "Native projection original needs an interior material rail and native top cap",
      );
    let axis2ReadAttempts: number = 0;
    const baseline: IAutoMovieViewAxisJet.IJet = straight(
      original.axis,
      rail,
      tip,
      (): void => {
        axis2ReadAttempts++;
      },
    );
    let point0ReadAttempts: number = 0;
    point0ReadAttempts++;
    const start: AutoMovieVector3Tuple = original.axis.at(rail).origin;
    point0ReadAttempts++;
    const end: AutoMovieVector3Tuple = original.axis.at(tip).origin;
    const projection: number = Math.hypot(
      ...AutoMovieEngineSolidVector.sub(end, start),
    );
    if (Math.abs(projection) === Infinity || projection <= 0)
      throw new Error(
        "Native projection original has no positive endpoint chord",
      );
    return {
      projection,
      calibration: { point0ReadAttempts, axis2ReadAttempts },
      project: (
        originalSource: IAutoMovieViewPart,
        currentQualifiedAxis: IAutoMovieViewAxis.IAxis,
        targetD: number,
        origin: number = rail,
        shift: AutoMovieVector3Tuple = [0, 0, 0],
      ): IAutoMovieHumanNativeProjectionPath.IPrepared => {
        if (originalSource !== original)
          throw new Error(
            "Native projection original source identity mismatch",
          );
        const actual: IAutoMovieViewAxisJet.IJet =
          currentQualifiedAxis === original.axis
            ? baseline
            : straight(currentQualifiedAxis, rail, tip);
        return path(
          currentQualifiedAxis,
          original,
          targetD / projection,
          origin,
          actual,
          shift,
        );
      },
    };
  }

  /*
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
  function path(
    currentAxis: IAutoMovieViewAxis.IAxis,
    original: IAutoMovieViewPart,
    lambda: number,
    origin: number,
    currentJet: IAutoMovieViewAxisJet.IJet,
    shift: AutoMovieVector3Tuple,
  ): IAutoMovieHumanNativeProjectionPath.IPrepared {
    const direction: AutoMovieVector3Tuple = currentJet.first.origin;
    const speed: number = Math.hypot(...direction);
    if (Math.abs(speed) === Infinity || speed <= 0)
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
    const first: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
      direction,
      lambda,
    );

    // An outward-rounded bound that lands on an integer N would let the sampler cut each interval into
    // exactly N rows, whose rounded spans exceed span/N by an ulp; the next float keeps it a strict bound.
    const rounded: number = AutoMovieEngineMath.adjacentFloat64(
      lambda * speed,
      true,
    );
    const maximumSpeed: number = Number.isInteger(rounded)
      ? AutoMovieEngineMath.adjacentFloat64(rounded, true)
      : rounded;
    if (
      ![...ends, ...first, maximumSpeed].every((value: number): boolean => Math.abs(value) !== Infinity) || ends[1]! <= ends[0]! || maximumSpeed <= 0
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
            origin: AutoMovieEngineSolidVector.add(frame.origin, shift),
          };
    }
    const axis: IAutoMovieViewAxis.IAxis = {
      at: placed,
      jet: (
        station: number,
        parameter?: IAutoMovieConstructionOutlineParameter,
      ): IAutoMovieViewAxisJet.IJet | null =>
        AutoMovieEngineViewAxisJet.parameter(
          AutoMovieEngineViewAxisJet.fixed(placed(station), first, zero),
          parameter,
          station,
        ),
    };
    return { axis, maximumSpeed, materialBreaks: [] };
  }

  /*
   * Read actual available station2 at the rail, midpoint and tip and reject
   * inconsistent constant-direction/frame premises. These finite checks are not
   * a global proof for arbitrary supplied callbacks. Foreign source exceptions
   * propagate, and unavailable derivatives never become zero.
   */
  function straight(
    original: IAutoMovieViewAxis.IAxis,
    rail: number,
    tip: number,
    onRead?: () => void,
  ): IAutoMovieViewAxisJet.IJet {
    if (original.jet === undefined)
      throw new Error(
        "Native projection path requires actual original axis2",
      );
    onRead?.();
    const baseline: IAutoMovieViewAxisJet.IJet | null = original.jet(rail);
    if (baseline === null)
      throw new Error(
        "Native projection path original rail axis2 is unavailable",
      );
    for (const station of [rail, rail + (tip - rail) / 2, tip]) {
      if (station !== rail) onRead?.();
      const jet: IAutoMovieViewAxisJet.IJet | null =
        station === rail ? baseline : original.jet(station);
      if (jet === null)
        throw new Error(
          "Native projection path original axis2 is unavailable at " +
            station,
        );
      for (const key of ["origin", "u", "v"] as const) {
        if (
          ![...jet.value[key], ...jet.first[key], ...jet.second[key]].every((value: number): boolean => Math.abs(value) !== Infinity) ||
          jet.second[key].some((x: number): boolean => x !== 0)
        )
          throw new Error(
            "Native projection path needs a straight constant-frame original",
          );
        for (let i: number = 0; i < 3; i++)
          if (
            key === "origin"
              ? jet.first[key][i] !== baseline.first[key][i]
              : jet.first[key][i] !== 0 ||
                jet.value[key][i] !== baseline.value[key][i]
          )
            throw new Error(
              "Native projection path original direction or frame varies",
            );
      }
    }
    return baseline;
  }
}
