import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftRimOffset } from "./ILoftRimOffset";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import type { prepareLoftSlide } from "./prepareLoftSlide";
import { readLoftTable } from "./readLoftTable";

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
export function turnLoftRim({ rim: { ways, closed }, slide, lines, at, near, stretch, precision }: {
  readonly rim: Pick<ILoftSkinNet.IRim, "ways" | "closed">;
  readonly slide: Pick<ReturnType<typeof prepareLoftSlide>, "slide" | "girth" | "between">;
  readonly lines: readonly { readonly station: number; readonly turn: number }[];
  readonly at: (
    way: number, transverse?: boolean,
  ) => {
    readonly low: ILoftPlace; readonly high: ILoftPlace; readonly share: number;
    /** Signed separation per length along and per turn, positive to the left of the rim. */
    readonly across?: readonly [number, number] | undefined;
  };
  /** Precision of each meeting, in lengths. */
  readonly precision?: number;
  readonly near: number;
  readonly stretch: number;
}): readonly ((way: Way, observe?: (reading: ILoftRimOffset) => void) => Way)[] {
  const count: number = lines.length;
  const whole: number = ways[ways.length - 1]!;
  const before: readonly ILoftPlace[] = lines.map(({ station, turn }) =>
    slide.slide(station, turn, 0, 0),
  );
  // The lines already ride the resized part. Measure the rim through those lines
  // in the same units as a neighbour's offset. The meeting table takes distances
  // on the original rim and applies the change of length itself.
  const original = Float64Array.from(ways);
  const resized = new Float64Array(ways.length);
  for (let i = 1; i < ways.length; ++i) {
    const { station, turn } = lines[i - 1]!;
    const next = i % count;
    const [length, share] = slide.between(station, turn, before[next]!);
    const girth = (slide.girth(station) + slide.girth(lines[next]!.station)) / 2;
    resized[i] = resized[i - 1]! + hypotBinary64(length, girth * share);
  }
  const span = resized[resized.length - 1]!;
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
    const placeAt = ({ low, high, share }: ReturnType<typeof at>): Way => {
      const from: Way = told(low);
      const [length, round]: Way = between(from, told(high));
      return [from[0] + share * length, from[1] + share * round];
    };
    const [p, q]: Way = direct(between(told(before[beside(i, -1)]!), told(before[beside(i, 1)]!)), [0, 1]);
    return ([length, share], observe) => {
      const [on, off]: [number, number] = [length * p + girth * share * q, girth * share * p - length * q];
      const way: number = resized[i]! + on;
      const held: number = closed && span > 0
        ? way - span * Math.floor(way / span)
        : Math.min(span, Math.max(0, way));
      const source = on === 0 || span === 0 ? ways[i]! : readLoftTable(resized, original, held);
      const base = at(hold(source), off !== 0);
      const [along, round]: Way = placeAt(base);
      const [r, s]: Way = direct(between(placeAt(at(hold(source - step))), placeAt(at(hold(source + step)))), [p, q]);
      let [u, v]: [number, number] = [-s, r];
      if (base.across && off !== 0) {
        // The chord can run backwards over the same exit. Preserve its
        // tangential component and reflect only the reversed transverse
        // one. Two uncertain endpoints cannot resolve a slope below
        // twice their precision over one cell. At tangency it vanishes.
        const [a, turnSlope] = base.across;
        const b = turnSlope / girth;
        const before = a * u + b * v;
        if (before < 0) {
          const least = 2 * (precision ?? 0) / near;
          const undo = 2 * before / Math.max(a * a + b * b, least * least);
          u -= undo * a;
          v -= undo * b;
        }
        if (observe) {
          // The wider secant and the actual bracket at the destination
          // can point in opposite directions on a folded rim.
          const [x, y]: Way = direct(between(told(base.low), told(base.high)), [0, 0]);
          observe({
            on, off, along, round, across: [a, b], before, after: a * u + b * v,
            size: hypotBinary64(u, v), chordArea: r * v - s * u,
            localArea: x === 0 && y === 0 ? null : x * v - y * u,
          });
        }
      }
      // Past the end of an open rim it goes straight on.
      const rest: number = closed ? 0 : way - held;
      return [along + rest * r + off * u, round + (rest * s + off * v) / girth];
    };
  });
}

/** A length along the part and a share round it, from the line of a crossing. */
type Way = readonly [length: number, share: number];
