import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IPaddleBlade } from "./IPaddleBlade";

/**
 * The two halves of a blade of even thickness, which meet at a centre ridge.
 */
export function declarePaddleBlade<D extends string>({
  id,
  outline,
  shoulder,
  direction,
  length,
  width,
  thickness,
  shaft,
  ridge,
  color,
}: IBlade<D>): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[] {
  const stations: {
    along: number;
    half: IAutoMovieModelDeclaration.IBind<number, D>;
    rise: IAutoMovieModelDeclaration.IBind<number, D>;
  }[] = [
    { along: 0, half: scaled(outline.root, shaft), rise: 0 },
    ...[outline.shoulder, outline.round, { along: 1, ...outline.tip }].map(
      ({ along, half, rise }) => ({
        along,
        half: scaled(half, width),
        rise: scaled(rise, ridge),
      }),
    ),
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
      outer: stations.map(({ along, half, rise }) => {
        const x = sum(shoulder, scaled(direction * along, length));
        const z = scaled(sign, half);
        return [
          { x, y: rise, z: 0 },
          { x, y: 0, z },
          { x, y: scaled(-1, thickness), z },
          { x, y: difference(rise, thickness), z: 0 },
        ];
      }),
    },
    color,
  }));
}

/** A paddle's blade along X, from its shoulder on the shaft outward. */
interface IBlade<D extends string> {
  /** The blade's id; its two halves are `<id>-left` and `<id>-right`. */
  id: string;

  /** Its outline. */
  outline: IPaddleBlade;

  /** The place along X where it grows out of the shaft, metres. */
  shoulder: IAutoMovieModelDeclaration.IBind<number, D>;

  /** The way the blade points along X. */
  direction: -1 | 1;

  length: IAutoMovieModelDeclaration.IBind<number, D>;
  width: IAutoMovieModelDeclaration.IBind<number, D>;
  thickness: IAutoMovieModelDeclaration.IBind<number, D>;

  /** Diameter of the shaft that the blade's root grows out of. */
  shaft: IAutoMovieModelDeclaration.IBind<number, D>;

  /** The centre ridge's height over the blade's edges, metres. */
  ridge: IAutoMovieModelDeclaration.IBind<number, D>;
  color: string;
}
