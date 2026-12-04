import type { IAutoMovieHumanDigitSection } from "@automovie/interface";

import type { IHalf } from "./IHalf";
import { half } from "./half";

export function girth(shape: IAutoMovieHumanDigitSection.IShape): number {
  const w: number = shape.width;
  const lambda: number = Math.sqrt(w / (shape.side / w));
  const palmar: IHalf = half(
    shape.palmar,
    w,
    lambda,
    shape.palmarApex,
    "palmar",
  );
  const dorsal: IHalf = half(
    shape.dorsal,
    w,
    lambda,
    shape.dorsalApex,
    "dorsal",
  );
  let sum: number = 0;
  let last: number[] | null = null;
  const steps: number = 256;
  for (let i: number = 0; i <= steps; i++) {
    const t: number = (2 * Math.PI * i) / steps;
    const p: number[] =
      t <= Math.PI ? palmar.jet(t, 1)[0] : dorsal.jet(t - Math.PI, -1)[0];
    if (last !== null) sum += Math.hypot(p[0]! - last[0]!, p[1]! - last[1]!);
    last = p;
  }
  return sum;
}
