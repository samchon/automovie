import type { IRatio } from "./IRatio";
import { ratio } from "./ratio";

export function scaleTime(a: IRatio, b: IRatio): IRatio {
  return ratio(a.n * b.n, a.d * b.d);
}
