import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieInstantReference,
} from "@automovie/interface";

import type { IDrawOrigin } from "./IDrawOrigin";
import type { ReadOperand } from "./ReadOperand";

/**
 * Write numeric offsets and shares before looking up a moment. A pass after
 * this one names its end through the cycle, preserving the last-pass clamp.
 *
 * @returns `null` when one of its numbers has none, with the finding of that number.
 */
export function readMoment(
  reference: IAutoMovieInstantReference,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  read: ReadOperand,
): AutoMovieResolvedNumbers<IAutoMovieInstantReference> | null {
  const origin: IDrawOrigin = { moment: reference, depth: segments.length };
  if (reference.type !== "between") {
    if (typeof reference.offset !== "object")
      return reference as AutoMovieResolvedNumbers<typeof reference>;
    const offset: number | null = read(
      reference.offset,
      [...segments, "offset"],
      origin,
    );
    return offset === null ? null : { ...reference, offset };
  }
  const { passed, of } = reference;
  const part: number | null = read(
    reference.share,
    [...segments, "share"],
    origin,
  );
  const whole: number | null = of === undefined
    ? 1
    : read(of, [...segments, "of"], origin);
  const first = readMoment(reference.from, [...segments, "from"], read);
  const last = readMoment(reference.to, [...segments, "to"], read);
  if (part === null || whole === null || first === null || last === null)
    return null;
  // Keep an invalid total at its own field until the owner reports it.
  if (whole <= 0)
    return { type: "between", from: first, to: last, share: part, of: whole };
  const share: number = of === undefined ? part : part / whole;
  if (passed !== undefined && passed !== "cycle" && share > 1) {
    const pass: number = Math.floor(share);
    const end = (later: number): typeof last => later === 0
      ? last
      : { type: "instant", id: passed.id, later };
    const from = end(pass - 1);
    return share === pass
      ? from
      : { type: "between", from, to: end(pass), share: share - pass };
  }
  return {
    type: "between",
    from: first,
    to: last,
    share,
    ...(passed === "cycle" && share > 1 ? { passed } : {}),
  };
}
