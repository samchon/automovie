import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftRimOffset } from "./ILoftRimOffset";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import { findLoftInterval } from "./findLoftInterval";
import type { prepareLoftSlide } from "./prepareLoftSlide";
import { readLoftTable } from "./readLoftTable";

/**
 * Tell where the vertices beside a rim stand once the rim has moved over the skin of a part.
 *
 * A vertex stands a little off the rim, on the side of its own part. Where a level rim becomes the
 * steep side of a loop, that side is no longer below it but beside it. So a vertex keeps its place
 * in the frame of the rim at its share of the way, which the rim before and the rim now give by the
 * same rule. Beside a bend of the rim the direction at the crossing would lead it across the loop.
 * A rim that has not moved leaves every vertex where it is, however it bends, and one that has
 * moved a little moves them a little.
 *
 * @param slide The part.
 * @param samples The rim before, by its feet on the part.
 * @param facing Sign that turns the slopes up to the left of the rim over most of its way.
 * @param lines Place of each crossing on the part before, a station along it and a turn.
 * @param at Places on the part beside a way along the rim before, and the share from the one to the other, where the rim is now.
 * @param near Way along the rim before, to either side, over which its direction is taken. Where the rim is longer now, it is as much shorter.
 * @param stretch How many times as long the rim is now.
 * @returns For each crossing the place of a vertex now by its place before, both told from the line of the crossing.
 */
export function turnLoftRim({ rim: { ways, closed }, samples, facing = 1, slide, lines, at, near, stretch, precision }: {
  readonly rim: Pick<ILoftSkinNet.IRim, "ways" | "closed">;
  readonly samples: readonly ISample[];
  readonly facing?: 1 | -1;
  readonly slide: Pick<ReturnType<typeof prepareLoftSlide>, "slide" | "girth" | "between">;
  readonly lines: readonly { readonly station: number; readonly turn: number }[];
  readonly at: (way: number, transverse?: boolean) => IBeside;
  /** Precision of each meeting, in lengths. */
  readonly precision?: number;
  readonly near: number;
  readonly stretch: number;
}): readonly ((way: Way, observe?: (reading: ILoftRimOffset) => void) => Way)[] {
  const before: readonly ILoftPlace[] = samples.map(({ station, turn }) =>
    slide.slide(station, turn, 0, 0),
  );
  // The samples already ride the resized part. Measure the rim through them
  // in the same units as a neighbour's offset. The meeting table takes distances
  // on the original rim and applies the change of length itself.
  const original: Float64Array = Float64Array.from(samples, ({ way }) => way);
  const resized: Float64Array = new Float64Array(samples.length);
  for (let i: number = 1; i < samples.length; ++i) {
    const { station, turn } = samples[i - 1]!;
    const [length, share] = slide.between(station, turn, before[i]!);
    const girth: number = (slide.girth(station) + slide.girth(samples[i]!.station)) / 2;
    resized[i] = resized[i - 1]! + hypotBinary64(length, girth * share);
  }
  const whole: number = original[original.length - 1]!;
  const span: number = resized[resized.length - 1]!;
  const hold = (way: number): number => (closed
    ? way
    : Math.min(whole, Math.max(0, way)));
  const wrap = (way: number, all: number): number => (closed && all > 0
    ? way - all * Math.floor(way / all)
    : Math.min(all, Math.max(0, way)));
  /** The rim before, beside a way along it. */
  const wasAt = (way: number): IBeside => {
    if (samples.length === 1)
      return { low: before[0]!, high: before[0]!, share: 0, across: samples[0]!.slope };
    const held: number = wrap(way, whole);
    const i: number = findLoftInterval(original, held);
    const gap: number = original[i + 1]! - original[i]!;
    const share: number = gap > 0 ? (held - original[i]!) / gap : 0;
    const [a, b] = [samples[i]!.slope, samples[i + 1]!.slope];
    return {
      low: before[i]!, high: before[i + 1]!, share,
      across: a && b && [a[0] + share * (b[0] - a[0]), a[1] + share * (b[1] - a[1])],
    };
  };
  const step: number = closed && whole > 0
    ? Math.min(near / Math.max(1, stretch), whole / 4)
    : near / Math.max(1, stretch);
  return lines.map(({ station, turn }, i) => {
    const girth: number = slide.girth(station);
    const between = (from: Way, to: Way): Way => [to[0] - from[0], to[1] - from[1] - Math.round(to[1] - from[1])];
    /** Direction of a way, both sides of it as lengths, or another one where it has none. */
    const direct = ([length, share]: Way, other: Way): Way => {
      const size: number = hypotBinary64(length, girth * share);
      return size > 0 ? [length / size, girth * share / size] : other;
    };
    const told = (place: ILoftPlace): Way => slide.between(station, turn, place);
    const placeAt = ({ low, high, share }: IBeside): Way => {
      const from: Way = told(low);
      const [length, round]: Way = between(from, told(high));
      return [from[0] + share * length, from[1] + share * round];
    };
    const tangent = (of: typeof wasAt, way: number, other: Way): Way =>
      direct(between(placeAt(of(hold(way - step))), placeAt(of(hold(way + step)))), other);
    const from: number = ways[i]!;
    const start: number = samples.length > 1 ? readLoftTable(original, resized, from) : 0;
    const [p, q]: Way = tangent(wasAt, from, [0, 1]);
    return (offset, observe) => {
      const on: number = offset[0] * p + girth * offset[1] * q;
      const source: number = on === 0 || span === 0
        ? from
        : readLoftTable(resized, original, wrap(start + on, span));
      const was: IBeside = wasAt(source);
      const [x, y]: Way = tangent(wasAt, source, [p, q]);
      const [length, share]: Way = between(placeAt(was), offset);
      const ahead: number = length * x + girth * share * y;
      const off: number = girth * share * x - length * y;
      const base: IBeside = at(hold(source), off !== 0);
      const [along, round]: Way = placeAt(base);
      const [r, s]: Way = tangent(at, source, [x, y]);
      let [u, v]: [number, number] = [-s, r];
      if (base.across && off !== 0) {
        // The chord can run backwards over the same exit. Preserve its
        // tangential component and reflect only the reversed transverse
        // one, unless it ran backwards there before as well. Two uncertain
        // endpoints cannot resolve a slope below twice their precision over
        // one cell. At tangency it vanishes.
        const least: number = 2 * (precision ?? 0) / near;
        const rose: number = was.across
          ? facing * (was.across[1] / girth * x - was.across[0] * y)
          : 0;
        const sense: number = rose < -least ? -facing : facing;
        const [a, b]: Way = [sense * base.across[0], sense * base.across[1] / girth];
        const before: number = a * u + b * v;
        if (before < 0) {
          const undo: number = 2 * before / Math.max(a * a + b * b, least * least);
          u -= undo * a;
          v -= undo * b;
        }
        if (observe) {
          // The wider secant and the actual bracket at the destination
          // can point in opposite directions on a folded rim.
          const [c, d]: Way = direct(between(told(base.low), told(base.high)), [0, 0]);
          observe({
            on, off, along, round, across: [a, b], before, after: a * u + b * v,
            size: hypotBinary64(u, v), chordArea: r * v - s * u,
            localArea: c === 0 && d === 0 ? null : c * v - d * u,
          });
        }
      }
      // What stands before or behind its place on the rim does so now too, also past the end of an open one.
      return [along + ahead * r + off * u, round + (ahead * s + off * v) / girth];
    };
  });
}

/** A length along the part and a share round it, from the line of a crossing. */
type Way = readonly [length: number, share: number];

/** A foot of the rim before. */
interface ISample {
  readonly way: number;
  readonly station: number;
  readonly turn: number;
  readonly slope?: Way | undefined;
}

/** Two places beside a way along a rim. */
interface IBeside {
  readonly low: ILoftPlace;
  readonly high: ILoftPlace;
  readonly share: number;
  /** Rise over the other skin per length along and per turn, up to the sign of the rim. */
  readonly across?: Way | undefined;
}
