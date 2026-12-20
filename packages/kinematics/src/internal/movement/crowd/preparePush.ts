import { K } from "./K";
import { CAP } from "./CAP";
import type { IHit } from "./IHit";
import type { IPush } from "./IPush";

/**
 * A reader of the anticipatory push of one predicted contact, null where the
 * contact pushes nothing.
 */
export function preparePush(
  horizon: number,
): (hit: IHit | null) => IPush | null {
  const slope: number = 1 / horizon;
  return (hit: IHit | null): IPush | null => {
    if (hit === null) return null;
    const { time, nx, nz, ux, uz }: IHit = hit;
    // A present overlap is a time to collision of zero, the energy's singularity: the pair is pushed apart at the cap, as the power law's reference implementation treats a collision.
    if (time === 0)
      return { x: CAP * nx, z: CAP * nz };
    // The law is cut at its horizon: a contact predicted later than `horizon` pushes nothing.
    if (time > horizon) return null;
    const closing: number = -(nx * ux + nz * uz);
    if (closing <= 1e-9) return null;
    const tt: number = Math.max(time, 1e-3);
    const size: number = Math.min(
      CAP,
      (K * Math.exp(-tt / horizon) * (2 / tt + slope)) / (tt * tt * closing),
    );
    return { x: size * nx, z: size * nz };
  };
}
