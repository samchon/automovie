import type { IAutoMovieStagedRelation } from "@automovie/interface";

import { frameParts } from "./frameParts";

/** Bodies named by either side, even where a derived frame has no single anchor. */
export function forceBodies({ a, b }: Pick<IAutoMovieStagedRelation, "a" | "b">): readonly number[] {
  return [a, b].flatMap(frameParts).flatMap((part) =>
    part.type === "derived" ? [...part.bodies] : part.body < 0 ? [] : [part.body]);
}
