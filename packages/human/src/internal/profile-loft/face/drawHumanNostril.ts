import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_JOINS } from "../HUMAN_SKIN_JOINS";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanNose } from "./IHumanNose";
import { humanNostrilCentre } from "./humanNostrilCentre";

/** Finest cell as a share of the narrower axis of the opening (0.38 mm at 6 mm breadth) so curved nostril rims stay smooth without stepping. */
const DETAIL_SHARE: number = 0.38 / 6;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.3, 0.5];
/**
 * Sketches of the passage from below the nose up into its cavity: how far out of the
 * underside each lies and how far behind the opening, as shares of the length of the underside, the
 * degrees by which it has turned back there, and its size against the opening. The second one is the opening itself.
 *
 * The vestibule rises steeply inside the wing without pinching at the rim, then turns deeply back
 * into the nasal cavity behind the valve so neither front nor basal views expose a bright shallow bowl.
 * Below the opening the cut leans forward, away from the upper lip, which stands before the sill on most faces.
 *
 * ESTIMATE: rises smoothly through the rim and curves 80 degrees back over ~19 mm depth on an 18 mm underside.
 */
const PASSAGE: readonly IPlace[] = [
  { out: 0.12, back: -0.06, turn: 0, size: 0.94 },
  { out: 0, back: 0, turn: 0, size: 1 },
  { out: -0.1, back: 0, turn: 0, size: 0.92 },
  { out: -0.25, back: 0, turn: 6, size: 0.91 },
  { out: -0.45, back: 0.08, turn: 24, size: 0.88 },
  { out: -0.68, back: 0.25, turn: 48, size: 0.78 },
  { out: -0.82, back: 0.44, turn: 62, size: 0.7 },
  { out: -0.94, back: 0.64, turn: 73, size: 0.62 },
  { out: -1.02, back: 0.85, turn: 80, size: 0.55 },
];
const ENDS: Readonly<Record<"below" | "dome", Pick<IPlace, "out" | "back">>> = {
  below: { out: 0.24, back: -0.12 }, dome: { out: -1.06, back: 1.02 },
};
interface IPlace {
  readonly out: number;
  readonly back: number;
  readonly turn: number;
  readonly size: number;
}

/**
 * Draw the passage of the left nostril. Its opening is a drop on the underside of the
 * nose, between the columella and the wing, and never reaches back to the upper lip. Its plane
 * turns about the rear end, and the passage behind it leads up and back.
 */
export function drawHumanNostril(
  { half, long, place, nostril: { left, ahead, length, breadth, profile, rear, tilt } }: IHumanNose,
  drawing?: "pocket",
): IHumanSkinSketch {
  const inner = Math.min(...profile.map(([, x]) => x));
  const elevation = tilt * (ahead - rear);
  // The cut must run through the underside even on a short, broad
  // nose. Count the round normal to the tilted plane of the opening.
  // The pole stays another full exterior span beyond that first ring.
  const clearance = 2 * HUMAN_SKIN_JOINS.nostrilCut.share * half * Math.sqrt(1 + tilt * tilt);
  const outside = drawing ? PASSAGE[0]!.out * long : Math.max(
    PASSAGE[0]!.out * long,
    clearance - PASSAGE[0]!.back * long * tilt,
  );
  // Keep the medial wall at least as far from the septal plane as
  // the measured rim. Only the reduction of the drop frees lateral
  // space for the passage to lean towards the midline.
  const axis = (out: number, size: number): number =>
    drawing ? humanNostrilCentre(left, out) : Math.max(humanNostrilCentre(left, out), left + (1 - size) * inner);
  const row = ({ out: share, back, turn, size }: IPlace): AutoMovieVector3Tuple[] => {
    const out: number = share > 0 ? outside : share * long;
    const centre: number = axis(out, size);
    // The three stations crossing the rim all lie parallel to the
    // opening. The two axes and the retreat are fixed within a ring.
    const angle = turn * Math.PI / 180;
    const rise = turn === 0 ? 0 : AutoMovieGeometryMath.sin(angle);
    const run = turn === 0 ? 1 : AutoMovieGeometryMath.cos(angle);
    const base = ahead - back * long;
    // The stitched pocket follows the tilted opening into the throat.
    // Its axial offset is measured from the rear of the original rim.
    if (drawing) return profile.map(([on, x]) => place(
      centre + size * x,
      base + size * on * run,
      out - size * on * rise + tilt * (ahead + size * on - rear),
    ));
    // Turn the entire tilted section about its transverse axis.
    // Rotating only its flat component shears the valve on the bend.
    const forward = size * (run + tilt * rise);
    const down = size * (tilt * run - rise);
    return profile.map(([on, x]) => place(
      centre + size * x,
      base + on * forward,
      out + elevation + on * down,
    ));
  };
  const middle = ({ out, back }: Pick<IPlace, "out" | "back">): AutoMovieVector3Tuple => {
    const offset = out > 0 ? outside * out / PASSAGE[0]!.out : out * long;
    return place(axis(offset, 0), ahead - back * long, offset + elevation);
  };
  // The final regular course is the narrowest one. Keep a cell
  // on either side of its axis even for a small measured passage.
  const narrow: number = Math.min(length, breadth);
  const last: number = PASSAGE.at(-1)!.size * narrow;
  return {
    detail: Math.min(
      last / 2,
      DETAIL_BOUNDS[1],
      Math.max(DETAIL_BOUNDS[0], DETAIL_SHARE * narrow),
    ),
    half,
    start: middle(ENDS.below),
    end: middle(ENDS.dome),
    rows: PASSAGE.map(row),
  };
}
