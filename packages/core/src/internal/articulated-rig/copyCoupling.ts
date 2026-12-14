import type { IAutoMovieJointCoupling } from "@automovie/interface";

/* Copy a coupling, refusing one that cannot be read or reversed. */
export function copyCoupling(
  coupling: IAutoMovieJointCoupling,
  label: string,
): IAutoMovieJointCoupling {
  if (coupling.type === "ratio") {
    if (coupling.reversible === true && coupling.ratio === 0)
      throw new RangeError(`Articulated ${label} reverses a zero ratio`);
    return { ...coupling };
  }
  if (coupling.type === "crankSlider") {
    if (coupling.crank <= 0)
      throw new RangeError(`Articulated ${label} needs a positive crank`);
    if (coupling.rod <= coupling.crank + Math.abs(coupling.offset ?? 0))
      throw new RangeError(
        `Articulated ${label} needs a rod longer than its crank and offset`,
      );
    return { ...coupling };
  }
  if (coupling.points.length < 2)
    throw new RangeError(`Articulated ${label} needs two table points`);
  for (let i: number = 1; i < coupling.points.length; i++) {
    if (coupling.points[i]!.leader <= coupling.points[i - 1]!.leader)
      throw new RangeError(`Articulated ${label} table leaders must increase`);
    if (coupling.reversible === true) {
      const rising: boolean =
        coupling.points[1]!.follower > coupling.points[0]!.follower;
      const step: number =
        coupling.points[i]!.follower - coupling.points[i - 1]!.follower;
      if (step === 0 || step > 0 !== rising)
        throw new RangeError(
          `Articulated ${label} reverses a table that is not strictly monotone`,
        );
    }
  }
  return {
    ...coupling,
    points: coupling.points.map(
      (
        point: IAutoMovieJointCoupling.IPoint,
      ): IAutoMovieJointCoupling.IPoint => ({
        ...point,
      }),
    ),
  };
}
