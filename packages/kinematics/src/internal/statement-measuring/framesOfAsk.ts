import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { StatementAsk } from "./StatementAsk";

/** The frames from which the numbers of a statement are read. */
export function framesOfAsk(
  ask: StatementAsk,
): readonly IAutoMovieResolvedFrame[] {
  if (ask.type === "hold") return [ask.a, ask.b];
  if (ask.type === "place") return [ask.frame, ask.in];
  if (ask.type === "tie")
    return ask.holds.flatMap((one) => framesOfAsk(one.ask));
  if (ask.type === "seen")
    return [ask.base, ...ask.parts.map(({ frame }) => frame)];
  return ask.type === "measure" && ask.reader.type !== "coordinate"
    ? [ask.reader.from, ask.reader.to]
    : [];
}
