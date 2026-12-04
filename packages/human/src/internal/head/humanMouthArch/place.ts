import type { IAutoMovieHumanMouthArch, IAutoMovieHumanMouthPrior, IAutoMovieHumanToothPlacement } from "@automovie/interface";
import { AutoMovieHumanMouthPrior } from "../../../generation/AutoMovieHumanMouthPrior";

import { beta } from "./beta";
import type { IStep } from "./IStep";
import { walk } from "./walk";

export function place(
  crowns: readonly IAutoMovieHumanMouthPrior.ITooth[],
  upper: IAutoMovieHumanMouthArch.IArch,
  inset: number,
  start: number,
  edge: IAutoMovieHumanMouthArch.PlaceEdge,
  cant: number,
  jaw: "upper" | "lower",
): IAutoMovieHumanToothPlacement[] {
  const out: IAutoMovieHumanToothPlacement[] = [];
  const front: number = beta(upper, 0);
  for (const side of [1, -1] as const) {
    let length: number = 0;
    crowns.forEach((crown: IAutoMovieHumanMouthPrior.ITooth): void => {
      // The lower cusp line is the upper's moved inward by the overjet, and
      // its teeth stand side by side along it from the midline. A crown's
      // centre lies a quarter of its depth inside the cusp line.
      const centre: IStep = walk(upper, length + crown.width / 2, inset);
      length += crown.width;
      const inside: number = crown.depth / 4;
      const lateral: number = centre.lateral - centre.out[0] * inside;
      const depth: number = centre.depth - centre.out[1] * inside;
      const x: number = start - (front - depth);

      // Upper tips sit on the occlusal plane through the incisal edge; lower
      // incisors overlap them by the overbite, fading to cusps meeting at
      // the premolars and molars.
      const overlap: number =
        crown.kind === "incisor" ? 1 : crown.kind === "canine" ? 0.5 : 0;
      const tip: number =
        edge[1] +
        cant * (edge[0] - x) +
        (jaw === "lower" ? AutoMovieHumanMouthPrior.OVERBITE * overlap : 0);
      const neck: number =
        jaw === "upper" ? tip + crown.height : tip - crown.height;
      out.push({
        name: `${jaw}.${side > 0 ? "left" : "right"}.${crown.name}`,
        crown,
        jaw,
        neck: [x, neck, side * lateral],
        axis: jaw === "upper" ? [0, -1, 0] : [0, 1, 0],
        along: unit([centre.along[1], 0, side * centre.along[0]]),
        out: unit([centre.out[1], 0, side * centre.out[0]]),
      });
    });
  }
  return out;
}

/*
 * A vector scaled to unit length; the zero vector stays zero.
 */
function unit(v: [number, number, number]): [number, number, number] {
  const l: number = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
