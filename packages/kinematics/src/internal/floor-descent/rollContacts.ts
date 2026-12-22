import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { rollEnvelope } from "./rollEnvelope";

const TURN: number = 2 * Math.PI;

/** One turn of a rolling body, eased from rest to rest. */
interface ITurn {
  start: number;
  end: number;

  /** Radians since the roll began. */
  from: number;
  to: number;
}

/**
 * State which part of a rolling body bears, and when.
 *
 * The line that touches passes from one part to the next at the angles that the
 * envelope gives. Smoothstep has the inverse `1/2 + sin(asin(2 s - 1) / 3)`, so
 * the seconds are exact.
 */
export function rollContacts(
  spans: ReturnType<typeof rollEnvelope>["spans"], turn: ITurn,
): { part: Reader.IContact["part"]; start: number; end: number }[] {
  const { start, end, from, to } = turn;
  const low: number = Math.min(from, to), high: number = Math.max(from, to);
  const angles: number[] = [];
  for (let whole: number = Math.floor(low / TURN); whole * TURN < high; ++whole)
    for (const span of spans) {
      const angle: number = whole * TURN + span.end;
      if (low < angle && angle < high) angles.push(angle);
    }
  const edges: readonly number[] = [low, ...angles, high];
  const pieces = edges.slice(1).map((edge: number, i: number) => {
    const middle: number = (edges[i]! + edge) / 2;
    const rest: number = middle - Math.floor(middle / TURN) * TURN;
    const own: number = spans.findIndex((span): boolean => rest <= span.end);
    return { from: edges[i]!, to: edge, part: spans.at(own)!.point.part };
  });
  function when(angle: number): number {
    if (angle === from) return start;
    if (angle === to) return end;
    const share: number = (angle - from) / (to - from);
    return start + (end - start) * (0.5 + Math.sin(Math.asin(2 * share - 1) / 3));
  }
  const contacts: { part: Reader.IContact["part"]; start: number; end: number }[] = [];
  for (const piece of from < to ? pieces : pieces.reverse()) {
    const a: number = when(from < to ? piece.from : piece.to), b: number = when(from < to ? piece.to : piece.from);
    const last = contacts.at(-1);
    if (last?.part === piece.part) last.end = b;
    else contacts.push({ part: piece.part, start: a, end: b });
  }
  return contacts;
}
