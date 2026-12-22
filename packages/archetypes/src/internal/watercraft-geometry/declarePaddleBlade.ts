import type { IAutoMovieModelDeclaration, IAutoMovieModelElement } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** A paddle's blade along X, from its shoulder on the shaft outward. */
interface IBlade<D extends string> {
  /** The blade's id; its two halves are `<id>-left` and `<id>-right`. */
  id: string;

  /** The shoulder's place along X, metres. */
  shoulder: IAutoMovieModelDeclaration.IBind<number, D>;

  /** The way the blade points along X. */
  direction: -1 | 1;

  length: IAutoMovieModelDeclaration.IBind<number, D>;
  width: IAutoMovieModelDeclaration.IBind<number, D>;

  /** The centre ridge's height over the blade's edges, metres. */
  ridge: number;
  color: string;
}

/**
 * The two halves of a blade, which meet at a centre ridge. The 9 mm thickness
 * and the outline, stated as shares of the length, the width and the ridge, are
 * authored.
 */
export function declarePaddleBlade<D extends string>({
  id,
  shoulder,
  direction,
  length,
  width,
  ridge,
  color,
}: IBlade<D>): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[] {
  const thickness: number = 0.009;
  const outline: {
    along: number;
    half: IAutoMovieModelDeclaration.IBind<number, D>;
    rise: number;
  }[] = [
    { along: 0, half: 0.022, rise: 0 },
    { along: 0.31, half: scaled(0.5, width), rise: ridge },
    { along: 0.84, half: scaled(0.47, width), rise: ridge * 0.82 },
    { along: 1, half: scaled(0.33, width), rise: ridge * 0.18 },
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
        const x = sum(shoulder, scaled(direction * along, length));
        const z = scaled(sign, half);
        return [
          { x, y: rise, z: 0 },
          { x, y: 0, z },
          { x, y: -thickness, z },
          { x, y: rise - thickness, z: 0 },
        ];
      }),
    },
    color,
  }));
}
