import {
  type AutoMovieEngineMotionKeyChannels as Channels,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
} from "../../law/AutoMovieMotionHumanRefusal";

/** Carry an engine admission refusal through the human command's diagnostic boundary. */
export function requireHumanKeyCurve<T>(
  result:
    | IAutoMovieMotionPreparationSuccess<T>
    | IAutoMovieEngineRefusal<Channels.RefusalKind | "channel">,
): T {
  if (result.success) return result.value;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: result.axis,
    value: result.value,
    feasible:
      result.feasible === null
        ? null
        : {
            kind: "range",
            minimum: result.feasible.minimum,
            maximum: result.feasible.maximum,
            unit: result.feasible.unit,
          },
    reason: {
      velocity: "the declared tangent turns the curve back between keys",
      times: "key seconds must be strictly increasing",
      domain: "the numeric domain cannot represent this key curve",
      count: "the entries must align with the key seconds",
      channel: "the read must select an available channel",
    }[result.type],
    fix: result.fix,
  });
}
