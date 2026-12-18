import type { IAutoMovieModelElement } from "@automovie/interface";

import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";

/** A paddle's blade along X, from its shoulder on the shaft outward. */
interface IBlade {
  /** The blade's id; its two halves are `<id>-left` and `<id>-right`. */
  id: string;

  /** The shoulder's place along X, metres. */
  shoulder: number;

  /** The way the blade points along X. */
  direction: -1 | 1;

  length: number;
  width: number;

  /** The centre ridge's height over the blade's edges, metres. */
  ridge: number;
  color: string;
}

/**
 * The two halves of a blade, which meet at a centre ridge. The 9 mm thickness
 * and the outline, stated as shares of the length, the width and the ridge, are
 * authored.
 */
export function declarePaddleBlade({
  id,
  shoulder,
  direction,
  length,
  width,
  ridge,
  color,
}: IBlade): IAutoMovieModelElement[] {
  const thickness: number = 0.009;
  const outline = [
    { along: 0, half: 0.022, rise: 0 },
    { along: 0.31, half: sumArchetypeTerms([0.5, width]), rise: ridge },
    { along: 0.84, half: sumArchetypeTerms([0.47, width]), rise: ridge * 0.82 },
    { along: 1, half: sumArchetypeTerms([0.33, width]), rise: ridge * 0.18 },
  ];
  return (
    [
      ["left", -1],
      ["right", 1],
    ] as const
  ).map(([side, sign]) => ({
    id: `${id}-${side}`,
    shape: {
      type: "loft",
      outer: outline.map(({ along, half, rise }) => {
        const x: number = sumArchetypeTerms(
          [1, shoulder],
          [direction * along, length],
        );
        return [
          { x, y: rise, z: 0 },
          { x, y: 0, z: sumArchetypeTerms([sign, half]) },
          { x, y: -thickness, z: sumArchetypeTerms([sign, half]) },
          { x, y: rise - thickness, z: 0 },
        ];
      }),
    },
    color,
  }));
}
