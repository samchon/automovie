import type { IHumanMouthTongueLaw } from "./IHumanMouthTongueLaw";

/**
 * The resting tongue's sections.
 *
 * Own. The levels, widths, shoulders, tip and clearance come from one
 * MetaHuman tongue (Ada.dna, LOD 0), read locally under Epic's licence.
 * No mesh data is kept. The section planes are square to its
 * length at each share between its root (the root of
 * `HUMAN_MOUTH_PRIOR_CAVITY`, where the dorsum drops into the pharynx) and its
 * tip, 45.05 mm. Each cut is chained and walked from the dorsum's midline down
 * each side to the sulcus, where the mouth floor's sheet leaves the tongue.
 * The walk's widest point gives the level and half width, and its crossing of
 * each quarter's box diagonal the conic shoulder.
 * Dorsal and margin heights are shares of the dorsum's height over the tongue's floor
 * (22.25 mm), widths of its half width beside the lower first molars
 * (16.2 mm), and the tip's point stands 0.49 of the height up.
 *
 * Own. The underside comes from one MakeHuman Community CC0 tongue01.obj
 * proxy measured at the same length shares. Each minimum rises from the floor
 * as a fraction of the height to the tip. The proxy's underside is free
 * of the surrounding mouth floor (docs/sources/makehuman-oral-proxies.md).
 *
 * Both measurements are provisional. ESTIMATE. Behind share 0.11 the root closes as
 * a rounded end where MetaHuman's descends into the pharynx, and the lower
 * shoulders at shares 0.11 and 0.17 hold the one at 0.23, as the sides there
 * meet the floor's sheet above the tongue's floor.
 *
 * The margins' clearance is their median distance inside the nearest
 * lateral teeth or gum, 1.3 mm (1 to 1.7 mm along the arch).
 *
 * The dorsum extends Birkholz 2013, Figure 7, to an elliptical body
 * (docs/sources/birkholz-2013-vocal-tract.md). Its parameters are fitted
 * by least squares to the cuts' tops above, which it
 * meets within 0.08 mm rms and 0.14 mm at most: the body's ellipse centred on
 * the floor 19.6 mm from the root, 26.2 mm long and 22.6 mm high in radius,
 * the blade's control point 40.9 mm along and 16.7 mm up, and a tip circle of
 * 1.93 mm. Source construction with provisional Own parameters.
 */
export const HUMAN_MOUTH_PRIOR_TONGUE: IHumanMouthTongueLaw = {
  shares: [
    0.11, 0.17, 0.23, 0.29, 0.35, 0.41, 0.47, 0.53, 0.59, 0.65, 0.71, 0.77, 0.83,
    0.89, 0.94, 0.98,
  ],
  outline: {
    body: [0.434, 0, 0.581, 1.014],
    blade: [0.908, 0.749],
    tip: 0.043,
  },
  bottom: [
    0.321259, 0.10462, 0.045536, 0.193688, 0.280964, 0.355525, 0.439084, 0.522644,
    0.656531, 0.860359, 0.949606, 0.986437, 0.977318, 0.931789, 0.87137, 0.862954,
  ],
  // Measured across all 16 shares over Ada.dna's full 28.34 mm floor-to-dorsum
  // span: `centre` is the exact widest-margin level beside the lower arch, and
  // `shoulderUp` is the chained free-dorsal conic fit (u <= 0.75, excluding the
  // concave mouth-floor sulcus flare; avoids both boxy >0.5 and gabled <0.28).
  centre: [
    0.455, 0.478, 0.549, 0.581, 0.592, 0.577, 0.557, 0.534, 0.517, 0.499, 0.482,
    0.471, 0.461, 0.452, 0.454, 0.459,
  ],
  width: [
    1.01, 1.065, 1.098, 1.111, 1.096, 1.071, 1.038, 0.997, 0.951, 0.901, 0.845,
    0.782, 0.701, 0.596, 0.471, 0.309,
  ],
  shoulderUp: [
    0.305, 0.31, 0.295, 0.285, 0.285, 0.31, 0.33, 0.335, 0.35, 0.375, 0.415,
    0.405, 0.43, 0.46, 0.465, 0.46,
  ],
  shoulderDown: [
    0.137, 0.137, 0.137, 0.058, 0.036, 0.058, 0.105, 0.152, 0.136, 0.144, 0.436,
    0.441, 0.451, 0.461, 0.55, 0.558,
  ],
  tip: 0.452,
  clearance: 1.3,
};
