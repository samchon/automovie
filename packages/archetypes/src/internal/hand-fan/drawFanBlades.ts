import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeHandFan } from "../../models/props/equipment/AutoMovieArchetypeHandFan";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { outlineForm } from "../detail-forms/outlineForm";
import { HAND_FAN_BUILDS } from "./HAND_FAN_BUILDS";

type Dimension = AutoMovieArchetypeHandFan.Dimension;

/** The pierced lights of one blade: from where to where up it, and their half width by its foot's. */
const LIGHTS = [
  [0.12, 0.42, 0.45],
  [0.48, 0.8, 0.5],
  [0.86, 1.02, 0.55],
] as const;

/** The blades of a brisé fan with their edges eased and their sticks pierced. */
export function drawFanBlades(
  { ribs, build }: AutoMovieArchetypeHandFan.IFoldingParams,
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const { shoulder, corner } = { ...HAND_FAN_BUILDS.folding, ...build };
  const radius = quantity<Dimension>("radius");
  const stick = quantity<Dimension>("stickLength");
  const foot = scaled<Dimension>(0.5, quantity("ribWidth"));
  const tip = scaled<Dimension>(0.5, quantity("leafWidth"));
  const high = scaled<Dimension>(shoulder, radius);
  /** A place along the stick, past the rivet at 0. */
  const up = (share: number) => scaled<Dimension>(share, stick);
  const form = outlineForm<Dimension>(
    [
      {
        center: { x: 0, y: 0 },
        radii: { x: foot, y: foot },
        from: 180,
        to: 360,
      },
      { x: foot, y: stick },
      { x: tip, y: high },
      {
        center: { x: 0, y: high },
        radii: { x: tip, y: scaled(1 - shoulder, radius) },
        from: corner,
        to: 180 - corner,
      },
      { x: scaled(-1, tip), y: high },
      { x: scaled(-1, foot), y: stick },
    ],
    quantity("thickness"),
    [
      [0, 0.996],
      [0.3, 1],
      [0.7, 1],
      [1, 0.996],
    ],
    LIGHTS.map(([from, to, wide]) => [
      { x: 0, y: up(from) },
      { x: scaled(wide, foot), y: up(from + 0.06) },
      { x: scaled(wide, foot), y: up(to - 0.06) },
      { x: 0, y: up(to) },
      { x: scaled(-wide, foot), y: up(to - 0.06) },
      { x: scaled(-wide, foot), y: up(from + 0.06) },
    ]),
  );
  return ["rib0", ...(ribs > 2 ? ["rib"] : []), `rib${ribs - 1}`].map(
    (part) => ({ part, form }),
  );
}
