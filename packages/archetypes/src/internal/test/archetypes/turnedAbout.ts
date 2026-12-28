import type { IPartFixture } from "./IPartFixture";

type Triple = IPartFixture.Triple;

/**
 * How far a place goes in a turn about a line, by Rodrigues' formula.
 *
 * @param place The place before the turn.
 * @param through Any place on the line.
 * @param axis The way of the line, one metre long.
 * @param degrees The turn by the right-hand rule.
 */
export function turnedAbout(
  place: Triple,
  through: Triple,
  axis: Triple,
  degrees: number,
): Triple {
  const angle: number = (degrees * Math.PI) / 180;
  const [x, y, z] = [place[0] - through[0], place[1] - through[1], place[2] - through[2]];
  const [a, b, c] = axis;
  const [less, sine] = [Math.cos(angle) - 1, Math.sin(angle)];
  const along: number = a * x + b * y + c * z;
  return [
    (x - a * along) * less + (b * z - c * y) * sine,
    (y - b * along) * less + (c * x - a * z) * sine,
    (z - c * along) * less + (a * y - b * x) * sine,
  ];
}
