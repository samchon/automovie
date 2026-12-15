/**
 * Pure F1 specimen per-face chord tolerance preset (`#5146-C`, metres),
 * derived from the sagitta model `L ~ sqrt(8 * chord / kappa)` over each
 * region's characteristic principal radius of curvature:
 *
 * - `trunk`: `0.004 m` (torso radius ~150 mm; facial windows remain pinned by
 *   declared stations and localized display-grid windows).
 * - `arm`, `hand`, `leg` (`+.mirror`): `0.003 m` (limb radii ~40–80 mm; joint
 *   creases and relief windows remain pinned by declared marks).
 * - `breast`, `auricle` (`+.mirror`): `0.0015 m` (moderate curvature).
 * - `nose`, `nostril`, `eye.pocket`, `mouth.sac` (`+.mirror`): `0.001 m`
 *   (fine facial/ocular/oral floor).
 * - `finger.*`, `toe.*` (`+.mirror`): `0.0005 m` (small digit radii ~5–10 mm).
 *
 * Provisional status: single-specimen `ESTIMATE` calibrated for F1's surface
 * radii; operator faces (joins, port bands, split bands, continuations) are
 * count/rows-driven and ignore entries in this map.
 */
export const HUMAN_F1_CHORD_TABLE: ReadonlyMap<string, number> = new Map<
  string,
  number
>([
  ["trunk", 0.004],
  ["arm", 0.003],
  ["arm.mirror", 0.003],
  ["hand", 0.003],
  ["hand.mirror", 0.003],
  ["leg", 0.003],
  ["leg.mirror", 0.003],
  ["breast", 0.0015],
  ["breast.mirror", 0.0015],
  ["auricle", 0.0015],
  ["auricle.mirror", 0.0015],
  ["nose", 0.001],
  ["nostril", 0.001],
  ["nostril.mirror", 0.001],
  ["eye.pocket", 0.001],
  ["eye.pocket.mirror", 0.001],
  ["mouth.sac", 0.001],
  ["finger.thumb", 0.0005],
  ["finger.thumb.mirror", 0.0005],
  ["finger.index", 0.0005],
  ["finger.index.mirror", 0.0005],
  ["finger.middle", 0.0005],
  ["finger.middle.mirror", 0.0005],
  ["finger.ring", 0.0005],
  ["finger.ring.mirror", 0.0005],
  ["finger.pinky", 0.0005],
  ["finger.pinky.mirror", 0.0005],
  ["toe.big", 0.0005],
  ["toe.big.mirror", 0.0005],
  ["toe.index", 0.0005],
  ["toe.index.mirror", 0.0005],
  ["toe.middle", 0.0005],
  ["toe.middle.mirror", 0.0005],
  ["toe.ring", 0.0005],
  ["toe.ring.mirror", 0.0005],
  ["toe.little", 0.0005],
  ["toe.little.mirror", 0.0005],
]);
