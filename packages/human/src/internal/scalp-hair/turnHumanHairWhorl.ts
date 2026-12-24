import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Turn of short hair about the whorl at the back of the crown.
 *
 * Without it the combs of the crown and the sides cancel at places where every
 * hair leaves its neighbours, and the scalp shows bare there.
 *
 * @reference charbaby src/charbaby/hair/qc_artist_grooms.py at 047e164d (MIT),
 *   the whorl of `build_qc_artist_textured_crop`. The source writes its height
 *   for a vertex 0.1 m over the centre.
 *
 * @param from Follicle from the centre of the head: forward, up, right, metres.
 * @param normal Unit outward skin normal there.
 * @param height Vertex over the centre of the head, metres.
 * @returns Push along the skin, 0.35 at the whorl, beside a rise of one.
 */
export function turnHumanHairWhorl(
  from: Readonly<AutoMovieVector3Tuple>,
  normal: Readonly<AutoMovieVector3Tuple>,
  height: number,
): AutoMovieVector3Tuple {
  const x: number = from[0] - WHORL[0];
  const y: number = from[1] - WHORL[1] * height / 0.1;
  const z: number = from[2] - WHORL[2];
  const away: number = Math.max(1e-4, Math.hypot(x, y, z));
  const tx: number = normal[1] * z - normal[2] * y;
  const ty: number = normal[2] * x - normal[0] * z;
  const tz: number = normal[0] * y - normal[1] * x;
  const turn: number = 0.35 * Math.exp(-0.5 * (away / 0.045) ** 2) /
    Math.max(1e-6, Math.hypot(tx, ty, tz));
  return [turn * tx, turn * ty, turn * tz];
}

/** Whorl of the source from the centre of the head: forward, up, right, metres. */
const WHORL: Readonly<AutoMovieVector3Tuple> = [-0.052, 0.088, 0.012];
