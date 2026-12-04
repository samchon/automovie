import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ITemplate } from "./ITemplate";
import type { IReading } from "./IReading";
import { height } from "./height";
import { read } from "./read";
import { smoothstep } from "./smoothstep";

export function union(templates: readonly ITemplate[], p: AutoMovieVector3Tuple, normal?: AutoMovieVector3Tuple): number {
  let field: number = 0;
  templates.forEach((template: ITemplate, i: number): void => {
    const reading: IReading = read(template, p, normal);
    const h: number = height(template, reading.x, reading.y);
    if (template.joins === undefined) {
      field += h;
      return;
    }
    const joined: ITemplate | undefined = templates.slice(0, i).find(
      (other: ITemplate): boolean => other.name === template.joins!.template,
    );
    if (joined === undefined) throw new Error("feature template: " + template.name + " joins " + template.joins.template + ", which is not listed before it");
    if (Math.sign(joined.height) !== Math.sign(template.height)) throw new Error("feature template: " + template.name + " and the template it joins stand to opposite sides");
    const sign: number = Math.sign(template.height);
    const k: number = template.joins.blend;
    field += sign * above(sign * (h - field), k) * smoothstep((sign * h) / k);
  });
  return field;
}

/*
 * The part of the cubic smooth maximum `max(a, b) + (k - |a - b|)^3 / (6 k^2)` above `a`, as a function of `d = b - a`.
 */
function above(d: number, k: number): number {
  if (d >= k) return d;
  if (d <= -k) return 0;
  return Math.max(d, 0) + (k - Math.abs(d)) ** 3 / (6 * k * k);
}
