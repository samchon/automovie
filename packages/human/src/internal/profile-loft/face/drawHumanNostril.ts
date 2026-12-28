import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_NOSTRIL_DROP } from "./HUMAN_NOSTRIL_DROP";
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
  { half, long, place, nostril: { left, ahead, length, breadth, turned, rear, tilt } }: IHumanNose,
): IHumanSkinSketch {
  const [sin, cos]: [number, number] = [
    AutoMovieGeometryMath.sin(turned),
    AutoMovieGeometryMath.cos(turned),
  ];
  const row = ({ out: share, back, turn, size }: IPlace): AutoMovieVector3Tuple[] => {
    const out: number = share * long;
    const centre: number = humanNostrilCentre(left, out);
    const [rise, run]: [number, number] = [
      AutoMovieGeometryMath.sin(turn * Math.PI / 180),
      AutoMovieGeometryMath.cos(turn * Math.PI / 180),
    ];
    return HUMAN_NOSTRIL_DROP.map(([front, side]) => {
      const [along, across]: [number, number] = [
        size * length / 2 * front,
        size * breadth / 2 * side,
      ];
      const on: number = along * cos + across * sin;
      return place(
        centre - along * sin + across * cos,
        ahead - back * long + on * run,
        out - on * rise + tilt * (ahead + on - rear),
      );
    });
  };
  const middle = ({ out, back }: Pick<IPlace, "out" | "back">): AutoMovieVector3Tuple => place(
    humanNostrilCentre(left, out * long),
    ahead - back * long,
    out * long + tilt * (ahead - rear),
  );
  return {
    detail: Math.max(
      DETAIL_BOUNDS[0],
      Math.min(DETAIL_BOUNDS[1], DETAIL_SHARE * Math.min(length, breadth)),
    ),
    half,
    start: middle(ENDS.below),
    end: middle(ENDS.dome),
    rows: PASSAGE.map(row),
  };
}
