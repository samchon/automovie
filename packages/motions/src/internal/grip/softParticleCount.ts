import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

/** The number of physical particles a soft prop's domain declares, or undefined. */
export function softParticleCount(
  soft: IAutoMovieMotionHumanProp.ISoftDomain,
): number | undefined {
  if ("lattice" in soft) {
    const { columns, rows } = soft.lattice;
    return positiveInteger(columns) && positiveInteger(rows)
      ? columns * rows
      : undefined;
  }
  if ("rest" in soft) {
    const particles = soft.rest.length / 3;
    return Number.isInteger(particles) && particles > 0 &&
        soft.mass.length === particles
      ? particles
      : undefined;
  }
  if (soft.type === "textile") {
    return positiveInteger(soft.columns) && positiveInteger(soft.rows)
      ? soft.columns * soft.rows
      : undefined;
  }
  if (soft.type === "cord")
    return positiveInteger(soft.links) ? soft.links + 1 : undefined;
  return undefined;
}

function positiveInteger(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}
