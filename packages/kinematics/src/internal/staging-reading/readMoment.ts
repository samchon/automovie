import type {
  AutoMovieResolvedNumbers,
  IAutoMovieInstantReference,
} from "@automovie/interface";

import { readSum } from "./readSum";

/**
 * Write numeric offsets and shares before looking up a moment. A pass after
 * this one names its end through the cycle, preserving the last-pass clamp.
 */
export function readMoment(
  reference: IAutoMovieInstantReference,
): AutoMovieResolvedNumbers<IAutoMovieInstantReference> {
  if (reference.type !== "between") {
    if (typeof reference.offset !== "object")
      return reference as AutoMovieResolvedNumbers<typeof reference>;
    return { ...reference, offset: readSum(reference.offset) };
  }
  const { passed, of } = reference;
  const part: number = readSum(reference.share);
  const whole: number = of === undefined ? 1 : readSum(of);
  // Keep an invalid total at its own field until the owner reports it.
  if (whole <= 0)
    return { type: "between", from: readMoment(reference.from), to: readMoment(reference.to), share: part, of: whole };
  const share: number = of === undefined ? part : part / whole;
  if (passed !== undefined && passed !== "cycle" && share > 1) {
    const pass: number = Math.floor(share);
    const end = (later: number): ReturnType<typeof readMoment> => later === 0
      ? readMoment(reference.to)
      : { type: "instant", id: passed.id, later };
    const from = end(pass - 1);
    return share === pass
      ? from
      : { type: "between", from, to: end(pass), share: share - pass };
  }
  return {
    type: "between",
    from: readMoment(reference.from),
    to: readMoment(reference.to),
    share,
    ...(passed === "cycle" && share > 1 ? { passed } : {}),
  };
}
