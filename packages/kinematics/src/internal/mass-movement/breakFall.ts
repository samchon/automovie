import type { IMassPoint } from "./IMassPoint";

/**
 * Find the key at which a height leaves its greatest fall, where one cubic would fall faster than that.
 *
 * A cubic over the way `D` in the time `T` between the rates `r` and `s` begins with `6 D / T² - (4 r + 2 s) / T`. Its
 * acceleration goes straight, so a short time lets it fall hard at first and brake as hard at its end. Instead the mass
 * falls with `-fall` at first, and one cubic that begins with the same acceleration brings it to the other key.
 *
 * Seen beside the free fall, that cubic goes the way `E = D - r T + fall T² / 2` and gains the rate `v = s - r + fall T`
 * from rest without an acceleration, so it takes `3 E / v`. Backwards in time the same holds for a height that
 * comes to its rest from below.
 *
 * @param from The key before, with its second.
 * @param to The key behind it.
 * @param fall Greatest downward acceleration, metres per second squared.
 * @param push Greatest upward acceleration, metres per second squared.
 * @returns The key between both, or `null` where one cubic will do or no such way fits.
 */
export function breakFall(
  from: IKey,
  to: IKey,
  fall: number,
  push: number,
): IKey | null {
  const time: number = to.second - from.second;
  const [way, leaves, comes]: readonly [number, number, number] = [
    to.place.y - from.place.y,
    from.rate.y,
    to.rate.y,
  ];
  const mean: number = (6 * way) / (time * time);
  // At the end the way is read backwards, which changes the sign of both rates and the order of the keys.
  const isEnd: boolean = (2 * leaves + 4 * comes) / time - mean < mean - (4 * leaves + 2 * comes) / time;
  const [rate, last]: readonly [number, number] = isEnd ? [-comes, -leaves] : [leaves, comes];
  const beside: number = (isEnd ? -way : way) - rate * time + (fall * time * time) / 2;
  const gained: number = last - rate + fall * time;
  if (!(beside > 0 && 3 * beside < gained * time)) return null;
  const brake: number = (3 * beside) / gained;
  if ((2 * gained) / brake - fall > push) return null;
  const falls: number = time - brake;
  const edge: IKey = isEnd ? to : from;
  return {
    second: isEnd ? to.second - falls : from.second + falls,
    place: { ...edge.place, y: edge.place.y + falls * (rate - (fall * falls) / 2) },
    rate: { ...edge.rate, y: (isEnd ? -1 : 1) * (rate - fall * falls) },
  };
}

/** Where the mass is at a second and how fast it goes. */
interface IKey extends IMassPoint {
  readonly second: number;
}
