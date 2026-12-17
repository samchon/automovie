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
        ? (u: number): number[] => {
            const u2: number = u ** 2;
            const u3: number = powBinary64(u, 3);
            return [
              2 * u3 - 3 * u2 + 1,
              u3 - 2 * u2 + u,
              -2 * u3 + 3 * u2,
              u3 - u2,
            ];
          }
        : order === 1
          ? (u: number): number[] => {
              const u2: number = u ** 2;
              return [
                6 * u2 - 6 * u,
                3 * u2 - 4 * u + 1,
                -6 * u2 + 6 * u,
                3 * u2 - 2 * u,
              ];
            }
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
      ? (u: number): number[] => {
          const u3: number = powBinary64(u, 3);
          const u4: number = powBinary64(u, 4);
          const u5: number = powBinary64(u, 5);
          return [
            1 - 10 * u3 + 15 * u4 - 6 * u5,
            u - 6 * u3 + 8 * u4 - 3 * u5,
            0.5 * u ** 2 - 1.5 * u3 + 1.5 * u4 - 0.5 * u5,
            0.5 * u3 - u4 + 0.5 * u5,
            -4 * u3 + 7 * u4 - 3 * u5,
            10 * u3 - 15 * u4 + 6 * u5,
          ];
        }
      : order === 1
        ? (u: number): number[] => {
            const u2: number = u ** 2;
            const u3: number = powBinary64(u, 3);
            const u4: number = powBinary64(u, 4);
            return [
              -30 * u2 + 60 * u3 - 30 * u4,
              1 - 18 * u2 + 32 * u3 - 15 * u4,
              u - 4.5 * u2 + 6 * u3 - 2.5 * u4,
              1.5 * u2 - 4 * u3 + 2.5 * u4,
              -12 * u2 + 28 * u3 - 15 * u4,
              30 * u2 - 60 * u3 + 30 * u4,
            ];
          }
        : (u: number): number[] => {
            const u2: number = u ** 2;
            const u3: number = powBinary64(u, 3);
            return [
              -60 * u + 180 * u2 - 120 * u3,
              -36 * u + 96 * u2 - 60 * u3,
              1 - 9 * u + 18 * u2 - 10 * u3,
              3 * u - 12 * u2 + 10 * u3,
              -24 * u + 84 * u2 - 60 * u3,
              60 * u - 180 * u2 + 120 * u3,
            ];
          };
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
