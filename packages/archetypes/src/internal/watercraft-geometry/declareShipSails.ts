import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { declareBars } from "../vehicle-structures/declareBars";

/**
 * Three masts from aft to fore, each with two yards and the filled sail that
 * hangs from each yard.
 */
export function declareShipSails(
  d: Readonly<Record<AutoMovieArchetypeScenicShip.Dimension, number>>,
): IAutoMovieModelElement[] {
  const spar = { color: "#604331" };
  // Each mast's place along the hull, as a share of its length, and its height
  // in beams.
  return (
    [
      [-0.17, 1.25],
      [0.035, 1.65],
      [0.25, 1.45],
    ] as const
  ).flatMap(([share, beams], mast) => {
    const z: number = share * d.length;
    const height: number = beams * d.beam;
    const at = (x: number, y: number): IAutoMovieModelAnchor => ({
      part: null,
      offset: { x, y, z },
    });
    return [
      ...declareBars([
        {
          id: `mast-${mast}`,
          radius: 0.12,
          from: at(0, d.freeboard),
          to: at(0, (d.freeboard + height)),
          ...spar,
        },
      ]),
      ...[0, 1].flatMap((tier): IAutoMovieModelElement[] => {
        const y: number = d.freeboard + (0.57 + tier * 0.31) * height;
        const half: number = ((0.95 - tier * 0.26) / 2) * d.beam;
        return [
          ...declareBars([
            {
              id: `yard-${mast}-${tier}`,
              radius: 0.055,
              from: at(-half, y),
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
                    0.86 * half,
                    (y - 0.24 * height),
                    (z + 0.38),
                  ],
                ] as const
              ).map(([x, up, fore]) => {
                const left: number = -x;
                const front: number = (fore - 0.035);
                const back: number = (fore + 0.035);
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
      }),
    ];
  });
}
