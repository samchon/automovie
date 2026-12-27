import type { IAutoMovieEnvironmentPlanPoint } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { roundSegments } from "../model-form/roundSegments";
import type { IPassageLine } from "./IPassageLine";
import type { IWayPiece } from "./IWayPiece";
import type { IWayTurn } from "./IWayTurn";

/**
 * Lay one leg of a way between two of its places: the second half of the bend at the
 * first, a straight part, and the first half of the bend at the second.
 *
 * The axes of the leg start at its first place, with +Z toward the second. Lengths
 * run along the middle of the way. A bend is laid in flat pieces that keep the film's
 * refinement at its outer border, and a step of a flight is bounded by two lines
 * square to the way.
 *
 * @param run Distance between both places on the plan, metres.
 */
export function prepareWayLeg(run: number, start: IWayTurn, end: IWayTurn): {
  /** Metres along the middle of the way. */
  readonly length: number;
  /** Metres along it that may climb. */
  readonly climb: number;
  /**
   * Cut the leg from one height and half width to others, in steps where the heights are
   * given at which these begin and end, from `low` to `high`.
   */
  readonly pieces: (props: {
    readonly near: number;
    readonly far: number;
    readonly low: number;
    readonly high: number;
    readonly steps: readonly number[] | null;
  }) => IWayPiece[];
} {
  const straight: number = Math.max(0, run - start.tangent - end.tangent);
  const opening: number = start.radius * start.angle;
  const closing: number = end.radius * end.angle;
  const bend: number = opening + straight;
  const length: number = bend + closing;
  const [first, last]: [number, number] = [start.level, length - end.level];
  return { length, climb: last - first, pieces };

  /** Place and direction of the middle of the way. */
  function at(
    s: number,
  ): { x: number; z: number; to: IAutoMovieEnvironmentPlanPoint } {
    if (s < opening) {
      const angle: number = (opening - s) / start.radius;
      return {
        x: start.side * start.radius * (1 - cosBinary64(angle)),
        z: start.tangent - start.radius * sinBinary64(angle),
        to: { x: -start.side * sinBinary64(angle), z: cosBinary64(angle) },
      };
    }
    if (s > bend) {
      const angle: number = (s - bend) / end.radius;
      return {
        x: end.side * end.radius * (1 - cosBinary64(angle)),
        z: run - end.tangent + end.radius * sinBinary64(angle),
        to: { x: end.side * sinBinary64(angle), z: cosBinary64(angle) },
      };
    }
    return { x: 0, z: start.tangent + (s - opening), to: { x: 0, z: 1 } };
  }

  function pieces(
    { near, far, low, high, steps }: Parameters<ReturnType<typeof prepareWayLeg>["pieces"]>[0],
  ): IWayPiece[] {
    const share = (s: number): number => s <= first
      ? 0
      : s >= last
        ? 1
        : (s - first) / (last - first);
    const line = (s: number, y: number): IPassageLine => {
      const done: number = share(s);
      const half: number = done === 1 ? far : near + (far - near) * done;
      const { x, z, to } = at(s);
      const skew: number = s === 0 ? -start.skew : s === length ? end.skew : 0;
      return {
        half,
        y,
        left: { x: x - to.z * half, z: z + to.x * half + skew },
        right: { x: x + to.z * half, z: z - to.x * half - skew },
      };
    };
    const rows: IWayPiece[] = [];
    const lay = (
      part: IWayPiece["part"],
      from: number,
      to: number,
      height: (s: number) => number,
    ): void => {
      const marks: number[] = joints(from, to, Math.max(near, far));
      for (let i: number = 1; i < marks.length; ++i)
        rows.push({ part, index: i, count: marks.length - 1,
          near: line(marks[i - 1]!, height(marks[i - 1]!)), far: line(marks[i]!, height(marks[i]!)) });
    };
    if (first > 0) lay("start", 0, first, () => low);
    if (steps) {
      const count: number = steps.length - 1;
      const mark = (k: number): number => k === count
        ? last
        : first + (last - first) * k / count;
      for (let k: number = 0; k < count; ++k) {
        const tread: [number, number] = [steps[k]!, steps[k + 1]!];
        const y: number = Math.max(...tread);
        rows.push({
          part: "climb",
          index: k + 1,
          count,
          tread,
          near: line(mark(k), y),
          far: line(mark(k + 1), y),
        });
      }
    } else
      lay("climb", first, last, (s) => s >= last ? high : low + (high - low) * share(s));
    if (last < length) lay("end", last, length, () => high);
    return rows;
  }

  /** Both ends of a part, and where a bend begins, ends or turns to its next flat piece. */
  function joints(from: number, to: number, half: number): number[] {
    const marks: number[] = [opening, bend];
    for (
      const [turn, size, offset] of
      [
        [start, opening, 0],
        [end, closing, bend],
      ] as const
    ) {
      if (!size) continue;
      const count: number = roundSegments(
        turn.radius + half,
        turn.angle * 180 / Math.PI,
      );
      for (let k: number = 1; k < count; ++k)
        marks.push(offset + size * k / count);
    }
    // Two marks that rounding alone holds apart are one.
    const least: number = weldDistance(length);
    const inner: number[] = marks.filter((s) => s > from + least && s < to - least).sort(
      (a, b) => a - b,
    );
    return [
      from,
      ...inner.filter((s, i) => !i || s > inner[i - 1]! + least),
      to,
    ];
  }
}
