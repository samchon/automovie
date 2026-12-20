import { powBinary64 } from "../binary64/binary64Operations";
import { cubicHermiteBasis } from "../interpolation/interpolation/cubicHermiteBasis";
import { quinticHermiteBasis } from "../interpolation/interpolation/quinticHermiteBasis";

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
  if (!quintic)
    return (u: number): number[] => {
      const [h00, h10, h01, h11] = cubicHermiteBasis(u, order);
      return [
        h00 * scale,
        h10 * H * scale,
        0,
        0,
        h11 * H * scale,
        h01 * scale,
      ];
    };
  return (u: number): number[] => {
    // Realized construction skins are pinned to the bits of these powers.
    const q: number[] = quinticHermiteBasis(
      u,
      order,
      powBinary64(u, 3),
      order < 2 ? powBinary64(u, 4) : 0,
      order === 0 ? powBinary64(u, 5) : 0,
    );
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
