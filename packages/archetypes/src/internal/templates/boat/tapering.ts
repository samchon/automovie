import type { E } from "./E";
import { diff } from "./diff";
import { div } from "./div";
import { prod } from "./prod";
import { sum } from "./sum";

/** Linear taper of a side between two `[station, halfWidth]` stations. */
export function tapering(at: E, a: readonly [E, E], b: readonly [E, E]): E {
  return sum(a[1], prod(div(diff(at, a[0]), diff(b[0], a[0])), diff(b[1], a[1])));
}
