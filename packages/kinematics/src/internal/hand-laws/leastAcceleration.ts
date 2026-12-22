import { AutoMovieGeometryMath as M } from "@automovie/geometry";

/** A place on one axis and the speed there. */
interface IEnd {
  readonly at: number;
  readonly speed: number;
}

/**
 * Prepare the way between two places and speeds that takes the least acceleration
 * within a room.
 *
 * Without a limit the least integral of the squared acceleration is a cubic. One
 * that would leave the room only touches its border: with too much time it comes to
 * rest there without acceleration, `3 l / v` after a place `l` away with speed `v`,
 * and with less time it touches at the instant at which both sides have the same
 * acceleration (Bryson and Ho, Applied Optimal Control, 1975, section 3.11,
 * Breakwell's problem). At most one border of the room is met.
 *
 * @param seconds How long it takes, positive.
 * @param room The least and the greatest place.
 * @returns The place at a second from the start.
 */
export function leastAcceleration(
  from: IEnd,
  to: IEnd,
  seconds: number,
  room: readonly [number, number],
): (second: number) => number {
  const free = cubic(from, to, seconds);
  // The extrema of the cubic, where its speed is zero.
  const rate: number = (to.at - from.at) / seconds;
  const a: number = 3 * (from.speed + to.speed - 2 * rate);
  const b: number = 2 * (3 * rate - 2 * from.speed - to.speed);
  const root: number = Math.sqrt(Math.max(0, b * b - 4 * a * from.speed));
  // Both roots without cancellation.
  const q: number = -(b + (b < 0 ? -root : root)) / 2;
  const extremes: readonly number[] = [a === 0 ? -1 : q / a, q === 0 ? -1 : from.speed / q]
    .filter((share) => share > 0 && share < 1).map((share) => free(share * seconds));
  const border: number | undefined = extremes.some((at) => at < room[0]) ? room[0]
    : extremes.some((at) => at > room[1]) ? room[1] : undefined;
  if (border === undefined) return free;

  const sign: number = border === room[0] ? 1 : -1;
  const before: number = sign * (from.at - border);
  const after: number = sign * (to.at - border);
  // An end outside the room cannot be brought into it.
  if (before <= 0 || after <= 0) return free;
  const inward: number = -sign * from.speed;
  const outward: number = sign * to.speed;
  const arriving: number = inward > 0 ? 3 * before / inward : Infinity;
  const leaving: number = outward > 0 ? 3 * after / outward : Infinity;
  const rest: IEnd = { at: border, speed: 0 };
  let touch: number = arriving;
  let part: number = seconds - leaving;
  if (arriving + leaving > seconds) {
    const uneven = (t: number): number => {
      const s: number = seconds - t;
      return (6 * before - 2 * t * inward) * s * s - (6 * after - 2 * s * outward) * t * t;
    };
    touch = M.bracketedRoot(uneven, Math.max(0, seconds - leaving), Math.min(seconds, arriving), seconds * 1e-12);
    part = touch;
  }
  const down = cubic(from, rest, touch);
  const up = cubic(rest, to, seconds - part);
  return (second) => second < touch ? down(second) : second > part ? up(second - part) : border;
}

/** The cubic between two places and speeds. */
function cubic(from: IEnd, to: IEnd, seconds: number): (second: number) => number {
  return (second) => {
    const u: number = second / seconds;
    const w: number = 1 - u;
    return w * w * ((1 + 2 * u) * from.at + u * seconds * from.speed) +
      u * u * ((1 + 2 * w) * to.at - w * seconds * to.speed);
  };
}
