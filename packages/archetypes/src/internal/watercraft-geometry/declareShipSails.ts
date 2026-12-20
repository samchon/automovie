import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { declareBars } from "../vehicle-structures/declareBars";

type Dimension = AutoMovieArchetypeScenicShip.Dimension;
type Expr =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
type ShipAnchor = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelAnchor,
  Dimension
>;

const scale = (factor: number, right: Expr): Expr => ({
  operator: "*",
  left: factor,
  right,
});

const add = (left: Expr, right: Expr): Expr => ({
  operator: "+",
  left,
  right,
});

/**
 * Three masts from aft to fore, each with two yards and the filled sail that
 * hangs from each yard.
 */
export function declareShipSails(): IAutoMovieModelDeclaration.INode<
  IAutoMovieModelElement,
  Dimension
>[] {
  const spar = { color: "#604331" };
  const length: Expr = { dimension: "length" };
  const beam: Expr = { dimension: "beam" };
  const freeboard: Expr = { dimension: "freeboard" };
  // Each mast's place along the hull, as a share of its length, and its height
  // in beams.
  return (
    [
      [-0.17, 1.25],
      [0.035, 1.65],
      [0.25, 1.45],
    ] as const
  ).flatMap(([share, beams], mast) => {
    const z: Expr = scale(share, length);
    const height: Expr = scale(beams, beam);
    const at = (x: Expr, y: Expr): ShipAnchor => ({
      part: null,
      offset: { x, y, z },
    });
    return [
      ...declareBars<Dimension>([
        {
          id: `mast-${mast}`,
          radius: 0.12,
          from: at(0, freeboard),
          to: at(0, add(freeboard, height)),
          ...spar,
        },
      ]),
      ...[0, 1].flatMap(
        (
          tier,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        >[] => {
          const y: Expr = add(freeboard, scale(0.57 + tier * 0.31, height));
          const halfFactor: number = (0.95 - tier * 0.26) / 2;
          const half: Expr = scale(halfFactor, beam);
          const negHalf: Expr = scale(-halfFactor, beam);
          return [
            ...declareBars<Dimension>([
              {
                id: `yard-${mast}-${tier}`,
                radius: 0.055,
                from: at(negHalf, y),
                to: at(half, y),
                ...spar,
              },
            ]),
            {
              id: `sail-${mast}-${tier}`,
              shape: {
                type: "loft",
                // The head on the yard, then the foot the wind carries forward.
                outer: (
                  [
                    [half, y, z],
                    [
                      scale(0.86 * halfFactor, beam),
                      { operator: "-", left: y, right: scale(0.24, height) },
                      add(z, 0.38),
                    ],
                  ] as const
                ).map(([x, up, fore]) => {
                  const left: Expr = scale(-1, x);
                  const front: Expr = { operator: "-", left: fore, right: 0.035 };
                  const back: Expr = add(fore, 0.035);
                  return [
                    { x: left, y: up, z: front },
                    { x, y: up, z: front },
                    { x, y: up, z: back },
                    { x: left, y: up, z: back },
                  ];
                }),
              },
              color: "#e5d5b7",
            },
          ];
        },
      ),
    ];
  });
}
