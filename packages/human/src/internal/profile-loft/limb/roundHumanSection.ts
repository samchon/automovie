import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Outline of a section whose corners stand out of its ellipse by a share, or in where the share is negative.
 *
 * A section that stands out is a superellipse. It fills the corners of its box and never passes the box, so a
 * calliper reads the breadth and the depth of the axes however square the section is. One that stands in falls away
 * from its ellipse by a smooth wave, for such a superellipse would have an edge on each axis. The wave is deepest where
 * both axes count alike, so a broad and shallow section is the narrow one drawn out to the side.
 *
 * @param square The share where both axes count alike. The corner of the box stands out by 0.414, which no section reaches.
 * @returns Radius from the middle, for the cosine of a direction over the half breadth and its sine over the half depth on
 *   that side.
 */
export function roundHumanSection(
  square: number,
): (
  across: number,
  ahead: number,
) => number {
  if (square <= 0) return (across, ahead) => {
    const [x, y]: [number, number] = [across * across, ahead * ahead];
    return (1 + 4 * square * x * y / ((x + y) * (x + y))) / Math.sqrt(x + y);
  };
  const power: number = 1 /
    (1 / 2 -
    AutoMovieGeometryMath.log(1 + square) / Math.LN2);
  return (across, ahead) => {
    const [x, y]: [number, number] = [Math.abs(across), Math.abs(ahead)];
    const high: number = Math.max(x, y);
    return 1 /
      (high *
      AutoMovieGeometryMath.pow(1 + AutoMovieGeometryMath.pow(Math.min(x, y) / high, power), 1 / power));
  };
}
