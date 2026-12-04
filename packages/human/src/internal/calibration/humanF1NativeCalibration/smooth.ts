import "../../../generation/AutoMovieHumanF1NativeSites";

export function smooth(t: number): number {
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (10 + t * (-15 + 6 * t));
}
