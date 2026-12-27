import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import type { prepareLoftSlide } from "./prepareLoftSlide";

/**
 * Tell where the vertices beside a rim stand once the rim has moved over the skin of a part.
 *
 * A vertex stands a little off the rim, on the side of its own part. Where a level rim becomes the
 * steep side of a loop, that side is no longer below it but beside it. So a vertex keeps its share
 * of the way along the rim, and stands as far off it there, squarely to the rim at that place.
 * Beside a bend of the rim the direction at the crossing would lead it across the loop.
 *
 * @param slide The part.
 * @param lines Place of each crossing on the part before, a station along it and a turn.
 * @param at Places on the part beside a way along the rim before, and the share from the one to the other, where the rim is now.
 * @param near Way along the rim before, to either side, over which its direction is taken. It gives the direction now over that over `stretch`.
 * @param stretch How many times as long the rim is now.
 * @returns For each crossing the place of a vertex now by its place before, both told from the line of the crossing.
 */
export function turnLoftRim({ rim: { ways, closed }, slide, lines, at, near, stretch }: {
  readonly rim: Pick<ILoftSkinNet.IRim, "ways" | "closed">;
  readonly slide: Pick<ReturnType<typeof prepareLoftSlide>, "slide" | "girth" | "between">;
  readonly lines: readonly { readonly station: number; readonly turn: number }[];
  readonly at: (
    way: number,
  ) => { readonly low: ILoftPlace; readonly high: ILoftPlace; readonly share: number };
  readonly near: number;
  readonly stretch: number;
}): readonly ((way: Way) => Way)[] {
  const count: number = lines.length;
  const whole: number = ways[ways.length - 1]!;
  const before: readonly ILoftPlace[] = lines.map(({ station, turn }) =>
    slide.slide(station, turn, 0, 0),
  );
  /** The first crossing in a direction that is not too near, or the last one there. */
  const beside = (i: number, step: 1 | -1): number => {
    let gone: number = 0;
    let last: number = i;
    for (let k: number = 1; k < count && gone < near; ++k) {
      const next: number = last + step;
      if (!closed && (next < 0 || next >= count)) break;
      const wrapped: number = (next + count) % count;
      const gap: number = Math.abs(ways[wrapped]! - ways[last]!);
      gone += Math.abs(wrapped - last) === 1 ? gap : whole - gap;
      last = wrapped;
    }
    return last;
  };
  const hold = (way: number): number => (closed
    ? way
    : Math.min(whole, Math.max(0, way)));
  const step: number = near / Math.max(1, stretch);
  return lines.map(({ station, turn }, i) => {
    const girth: number = slide.girth(station);
    const between = (from: Way, to: Way): Way => [to[0] - from[0], to[1] - from[1] - Math.round(to[1] - from[1])];
    /** Direction of a way, both sides of it as lengths, or another one where it has none. */
    const direct = ([length, share]: Way, other: Way): Way => {
      const size: number = hypotBinary64(length, girth * share);
      return size > 0 ? [length / size, girth * share / size] : other;
    };
    const told = (place: ILoftPlace): Way => slide.between(station, turn, place);
    const placeAt = (way: number): Way => {
      const { low, high, share } = at(hold(way));
      const from: Way = told(low);
      const [length, round]: Way = between(from, told(high));
      return [from[0] + share * length, from[1] + share * round];
    };
    const [p, q]: Way = direct(between(told(before[beside(i, -1)]!), told(before[beside(i, 1)]!)), [0, 1]);
    return ([length, share]) => {
      const [on, off]: [number, number] = [length * p + girth * share * q, girth * share * p - length * q];
      const way: number = ways[i]! + on;
      const held: number = hold(way);
      const [along, round]: Way = placeAt(held);
      const [r, s]: Way = direct(between(placeAt(held - step), placeAt(held + step)), [p, q]);
      // Past the end of an open rim it goes straight on.
      const rest: number = way - held;
      return [along + rest * r - off * s, round + (rest * s + off * r) / girth];
    };
  });
}

/** A length along the part and a share round it, from the line of a crossing. */
type Way = readonly [length: number, share: number];
