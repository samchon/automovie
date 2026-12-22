import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

/** Radians. A trunk under a metre long is then placed within a picometre. */
const FINE: number = 1e-12;

/**
 * Find how far a seated trunk leans to bring the centre of mass where it is wanted.
 *
 * The trunk bends at several joints, so each part turns by its own share of the
 * lean. A part whose moment lies `up` above and `ahead` of its joint lies
 * `up sin(share a) + ahead cos(share a)` ahead after a lean of `a`. Every part
 * goes further ahead until the first of them lies level, so one lean at most
 * answers before that.
 *
 * @param parts Metres, each weighed by its share of the body's mass.
 * @param wanted Metres ahead that the parts add up to.
 * @returns Degrees, negative backward, at most the lean at which the first part lies level.
 */
export function leanOver(parts: readonly leanOver.IPart[], wanted: number): number {
  const now: number = parts.reduce((sum, { ahead }) => sum + ahead, 0);
  // A lean backward is one forward seen from the other side.
  const way: number = wanted < now ? -1 : 1;
  const level: number = Math.max(0, Math.min(...parts.map(({ share, up, ahead }) => Math.atan2(up, way * ahead) / share)));
  function lacks(angle: number): number {
    return parts.reduce((sum, { share, up, ahead }) =>
      sum + up * Math.sin(share * angle) + way * ahead * Math.cos(share * angle), -way * wanted);
  }
  if (lacks(0) >= 0) return 0;
  const lean: number = lacks(level) <= 0 ? level : Math3.bracketedRoot(lacks, 0, level, FINE);
  return way * lean * 180 / Math.PI;
}

/** Companion types of {@link leanOver}. */
export namespace leanOver {
  export interface IPart {
    /** The share of the lean that turns the part, above zero. */
    share: number;
    up: number;
    ahead: number;
  }
}
