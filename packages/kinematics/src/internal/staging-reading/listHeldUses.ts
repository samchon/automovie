import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { IHeldUse } from "./IHeldUse";
import { framePlacers } from "./framePlacers";

/** Find every part of a frame that is read at a moment of its own. */
export function listHeldUses(
  frame: IAutoMovieResolvedFrame,
): readonly IHeldUse[] {
  if (frame.type !== "derived") return [];
  const inner: readonly IHeldUse[] = frame.of.flatMap(listHeldUses);
  if (frame.rule.type !== "held") return inner;
  const placers = frame.of.map((one: IAutoMovieResolvedFrame) =>
    framePlacers(one),
  );
  return [
    {
      moment: frame.moment,
      bodies: placers.flatMap(({ bodies }) => bodies),
      bases: placers.flatMap(({ bases }) => bases),
    },
    ...inner,
  ];
}
