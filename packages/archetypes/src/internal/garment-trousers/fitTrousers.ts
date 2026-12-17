import type {
  AutoMovieHumanSide,
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieArchetypeTrousers as Trousers } from "../../garment/AutoMovieArchetypeTrousers";
import type { ITrouserStation } from "./ITrouserStation";
import { trouserError } from "./trouserError";

/**
 * Miter two circular sections in the angle bisector plane. A transverse
 * point at depth z moves along the incoming axis by -z tan(turn/2).
 * Refuse a turn that consumes the entire neighbouring section.
 */
export function fitTrousers(
  p: Trousers.IParams,
  stations: readonly ITrouserStation[],
  forks: Readonly<Record<AutoMovieHumanSide, number>>,
  pose: Trousers.IPose,
): IAutoMovieResult<Trousers.IFit, IAutoMovieError, null> {
  const errors: IAutoMovieError[] = [];
  const waist: Vector = pose.waist;
  const y: number = waist.y - p.rise;
  if (![waist.x, waist.y, waist.z, y].every(Number.isFinite))
    errors.push(trouserError("waist", waist, "Place the band at a finite support."));
  // The centre rise is shared. Its miter bisects the vertical and the
  // mean thigh direction, independent of which panel supplied the stitch.
  const shared: number = Math.tan(
    (pose.left.thigh + pose.right.thigh) * Math.PI / 720,
  );
  function leg(
    side: AutoMovieHumanSide,
  ): (
    height: number,
    depth: number,
    x: number,
    blend: number,
  ) => Vector {
    const cut: Trousers.ILeg = p[side];
    const bend: Trousers.IBend = pose[side];
    const sign: number = side === "left" ? 1 : -1;
    // The fork section is the widest the bend checks need. A tapered
    // section below it turns about the same axis with a smaller radius.
    const radius: number = forks[side] / (2 * Math.PI);
    const a: number = bend.thigh * Math.PI / 180;
    const b: number = bend.shin * Math.PI / 180;
    const ca: number = Math.cos(a);
    const sa: number = Math.sin(a);
    const cb: number = Math.cos(b);
    const sb: number = Math.sin(b);
    const hip: number = Math.tan(a / 2);
    const knee: number = cut.inseam > cut.knee ? Math.tan((b - a) / 2) : 0;
    if (!(bend.offset > radius && Number.isFinite(bend.offset)))
      errors.push(trouserError(side + ".offset", bend.offset, "Separate both leg openings from the centre plane."));
    if (!(Math.abs(a) < Math.PI && Math.abs(b - a) < Math.PI &&
          radius * Math.abs(hip) < p.rise - p.depth &&
          radius * (Math.abs(hip) +
            Math.abs(knee)) < Math.min(cut.knee, cut.inseam) &&
          (cut.inseam <= cut.knee ||
            radius * Math.abs(knee) < cut.inseam - cut.knee)))
      errors.push(trouserError(side, bend, "The leg bend would invert the seat, thigh or shin."));
    const origin: number = waist.x + sign * bend.offset;
    return (
      height: number,
      depth: number,
      x: number,
      blend: number,
    ): Vector => {
      if (height >= 0) {
        const fraction: number = (radius + sign * x) / (2 * radius);
        const miter: number = shared + fraction * (hip - shared);
        return {
          x: waist.x + sign * radius + x,
          y: y + height + blend * depth * miter,
          z: waist.z + depth,
        };
      }
      const thigh: number = Math.min(-height, cut.knee) -
        (-height === cut.knee ? depth * knee : 0);
      const shin: number = Math.max(0, -height - cut.knee);
      return {
        x: origin + x,
        y: y - thigh * ca - shin * cb + depth * (shin > 0 ? sb : sa),
        z: waist.z + thigh * sa + shin * sb + depth * (shin > 0 ? cb : ca),
      };
    };
  }
  const legs: Record<AutoMovieHumanSide, ReturnType<typeof leg>> = {
    left: leg("left"),
    right: leg("right"),
  };
  if (errors.length) return { success: false, value: null, errors };
  const positions: Float64Array = new Float64Array(3 * stations.length);
  for (const [id, s] of stations.entries()) {
    const at: Vector = legs[s.side](s.height, s.legZ, s.legX, s.blend);
    positions[3 * id] = (waist.x + s.seatX) * (1 - s.blend) + at.x * s.blend;
    positions[3 * id + 1] = at.y;
    positions[3 * id +
      2] =
      (waist.z +
      s.seatZ) * (1 -
      s.blend) + at.z * s.blend;
  }
  const left: Vector = legs.left(-p.left.inseam, 0, 0, 1);
  const right: Vector = legs.right(-p.right.inseam, 0, 0, 1);
  if (
    !positions.every(Number.isFinite) ||
    ![left.x, left.y, left.z, right.x, right.y, right.z].every(Number.isFinite)
  )
    return { success: false, value: null, errors: [trouserError("pose", pose, "The posed coordinates overflow.")] };
  return { success: true, value: { positions, left, right } };
}
