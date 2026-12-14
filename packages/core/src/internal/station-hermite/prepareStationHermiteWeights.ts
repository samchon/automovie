import { powBinary64 } from "../binary64/binary64Operations";

/**
 * Prepare the `[f_a, f'_a, f''_a, f''_b, f'_b, f_b]` weights of a cubic or
 * quintic Hermite interval of width H for a fixed derivative order; slope and
 * curvature weights include H and H^2, and derivatives the chain rule's
 * `1 / H^order`.
 */
export function prepareStationHermiteWeights(
  H: number,
  order: 0 | 1 | 2,
  quintic: boolean,
): (u: number) => number[] {
  const scale: number = 1 / powBinary64(H, order);
  if (!quintic) {
    const basis: (u: number) => number[] =
      order === 0
        ? (u: number): number[] => [
            2 * powBinary64(u, 3) - 3 * u ** 2 + 1,
            powBinary64(u, 3) - 2 * u ** 2 + u,
            -2 * powBinary64(u, 3) + 3 * u ** 2,
            powBinary64(u, 3) - u ** 2,
          ]
        : order === 1
          ? (u: number): number[] => [
              6 * u ** 2 - 6 * u,
              3 * u ** 2 - 4 * u + 1,
              -6 * u ** 2 + 6 * u,
              3 * u ** 2 - 2 * u,
            ]
          : (u: number): number[] => [
              12 * u - 6,
              6 * u - 4,
              -12 * u + 6,
              6 * u - 2,
            ];
    return (u: number): number[] => {
      const c: number[] = basis(u);
      return [
        c[0]! * scale,
        c[1]! * H * scale,
        0,
        0,
        c[3]! * H * scale,
        c[2]! * scale,
      ];
    };
  }
  const basis: (u: number) => number[] =
    order === 0
      ? (u: number): number[] => [
          1 - 10 * powBinary64(u, 3) + 15 * powBinary64(u, 4) - 6 * powBinary64(u, 5),
          u - 6 * powBinary64(u, 3) + 8 * powBinary64(u, 4) - 3 * powBinary64(u, 5),
          0.5 * u ** 2 - 1.5 * powBinary64(u, 3) + 1.5 * powBinary64(u, 4) - 0.5 * powBinary64(u, 5),
          0.5 * powBinary64(u, 3) - powBinary64(u, 4) + 0.5 * powBinary64(u, 5),
          -4 * powBinary64(u, 3) + 7 * powBinary64(u, 4) - 3 * powBinary64(u, 5),
          10 * powBinary64(u, 3) - 15 * powBinary64(u, 4) + 6 * powBinary64(u, 5),
        ]
      : order === 1
        ? (u: number): number[] => [
            -30 * u ** 2 + 60 * powBinary64(u, 3) - 30 * powBinary64(u, 4),
            1 - 18 * u ** 2 + 32 * powBinary64(u, 3) - 15 * powBinary64(u, 4),
            u - 4.5 * u ** 2 + 6 * powBinary64(u, 3) - 2.5 * powBinary64(u, 4),
            1.5 * u ** 2 - 4 * powBinary64(u, 3) + 2.5 * powBinary64(u, 4),
            -12 * u ** 2 + 28 * powBinary64(u, 3) - 15 * powBinary64(u, 4),
            30 * u ** 2 - 60 * powBinary64(u, 3) + 30 * powBinary64(u, 4),
          ]
        : (u: number): number[] => [
            -60 * u + 180 * u ** 2 - 120 * powBinary64(u, 3),
            -36 * u + 96 * u ** 2 - 60 * powBinary64(u, 3),
            1 - 9 * u + 18 * u ** 2 - 10 * powBinary64(u, 3),
            3 * u - 12 * u ** 2 + 10 * powBinary64(u, 3),
            -24 * u + 84 * u ** 2 - 60 * powBinary64(u, 3),
            60 * u - 180 * u ** 2 + 120 * powBinary64(u, 3),
          ];
  return (u: number): number[] => {
    const q: number[] = basis(u);
    return [
      q[0]! * scale,
      q[1]! * H * scale,
      q[2]! * H * H * scale,
      q[3]! * H * H * scale,
      q[4]! * H * scale,
      q[5]! * scale,
    ];
  };
}
