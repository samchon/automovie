import type { IRatio } from "./IRatio";
import { ratio } from "./ratio";

export function subtractTime(a: IRatio, b: IRatio): IRatio {
  return ratio(a.n * b.d - b.n * a.d, a.d * b.d);
}
