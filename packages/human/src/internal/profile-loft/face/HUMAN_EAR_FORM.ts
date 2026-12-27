/**
 * Auricle of the left ear on the axes of its plate. The plate swings out from
 * the head at the tragion, so its breadth is the hypotenuse of the ear's breadth
 * and its protrusion. Places across the plate, heights over it and thicknesses
 * are shares of that breadth, places up shares of the ear's length.
 *
 * Every line round the ear is one smooth curve through its values at twelve places
 * round the middle of the concha, a twelfth of a turn apart: the lobule at the lowest
 * ray, then up its back edge, at the tail of the helix, low and high on the back, the
 * tubercle, the top, the front of the helix, its root, the crus, the tragus and the
 * intertragic notch. A
 * swelling is a named place where the line leaves that curve: its turn, how far it
 * goes and over which part of a turn that falls to 37 %.
 *
 * ESTIMATE: fitted to the ear of one woman. The shares stand for every adult
 * until more ears are read. Outline, concha, furrows, helix and thickness follow
 * their own measures where a person has them.
 */
export const HUMAN_EAR_FORM = {
  /** The long axis leans back from the vertical by this angle in degrees. */
  lean: 11,
  /**
   * How far the top of the ear stands off the head as a share of the protrusion at the tragion: 7.6 and 10.3 mm of 17.3 and 19.6,
   * women and men of 20 to 29 (Cho et al. 2025), and 8.4 and 9.8 of 17.2 and 19.5 (PMC12148551). ESTIMATE: the plate turns back to
   * the head as much at the lobe as at the top.
   */
  top: 0.49,
  /**
   * Lowest place of the ear and its farthest one back, from the tragion, which is the upper end of the tragus. The ear reaches 31.1 of
   * 59.8 mm under it on women and 32.8 of 64.7 on men (Gordon et al. 1989).
   */
  from: -0.515,
  breadth: 0.9103,
  /** Middle of the concha back from the tragion, and the depth of its floor there. */
  middle: 0.3468,
  floor: -0.3654,
  /** Thickness of the plate, breadth of the helix, and how far the shell of the concha narrows for its way to the head. */
  thickness: 0.157,
  helix: 0.0895,
  narrow: 0.3941,
  /**
   * Outline, against an ellipse as long and as broad as the ear, and the crest of the helix. The skin of the head before the ear has the line in front.
   * The edge lies 33.8 mm from the tragion straight behind it, 39.1 obliquely over that and 33.5 obliquely under it. ESTIMATE: the lobe meets the
   * cheek 1 to 3 mm before the tragion, 24 to 28 under it.
   */
  edge: {
    reach: { places: [1.04, 0.955, 0.98, 1.095, 1.22, 1.24, 1.225, 1.15, 0.83, 0.85, 0.95, 1.02] },
    // Shares of plate breadth `wide` above the ear plate (adults of both sexes).
    // The superior helix forms a gentle C-curve (peaking near 0.135 * wide so the
    // plate swing in `shapeHumanEar` matches Cho et al. 2025's 8.4 / 9.8 mm top
    // protrusion without saturating into a lateral point); the front of the lobe
    // sinks towards the cheek by ~2 mm so it does not stand out as a plate.
    height: { places: [-0.03, 0.022, 0.044, 0.067, 0.095, 0.125, 0.135, 0.11, 0.065, 0.02, -0.06, -0.085] },
  },
  /** Upper end of the wall round the concha: the antihelix behind, the antitragus below, the tragus in front and the lower crus above. The intertragic notch parts the two tragi. */
  rim: {
    reach: { places: [0.205, 0.2, 0.36, 0.469, 0.5, 0.49, 0.425, 0.5, 0.33, 0.443, 0.43, 0.28],
      swellings: { notch: { at: 0.83, height: 0.17, wide: 0.05 }, tragus: { at: 0.75, height: -0.18, wide: 0.05 } },
    },
    height: { places: [0.007, -0.022, 0.104, 0.163, 0.173, 0.159, 0.022, -0.004, -0.071, -0.039, 0.09, 0.067],
      // The tragus is a flap that stands back over the opening, 9 to 11 mm long from the tragion to the notch and 3 higher than the skin before it.
      swellings: { notch: { at: 0.845, height: -0.1517, wide: 0.05 }, tragus: { at: 0.75, height: 0.09, wide: 0.05 } },
    },
  },
  /** Foot of that wall as a share of the way to its rim, and its height. The crus of the helix comes over it, and where it reaches the rim there is no wall. */
  foot: {
    reach: { places: [1.188, 1.137, 0.896, 0.843, 0.764, 0.783, 1.078, 1.092, 0.979, 1.207, 1.26, 1.103] },
    height: { places: [-0.336, -0.278, -0.202, -0.278, -0.361, -0.343, -0.242, -0.142, -0.178, -0.245, -0.212, -0.244] },
  },
  /** Crus of the helix: a ridge over the floor of the concha, from this turn of the rim to a place from the middle, where it has run out, with its height at the rim and half its breadth. */
  crus: { turn: 0.67, back: 0.1705, up: 0.1456, height: 0.1356, breadth: 0.16 },
  /** Scapha and triangular fossa as a share of the way from the rim to the edge, and their height. */
  furrow: {
    reach: { places: [0.623, 0.394, 0.547, 0.808, 0.837, 0.807, 0.862, 0.725, 0.351, 0.235, 0.573, 0.824] },
    height: { places: [-0.154, -0.117, 0.011, 0.044, 0.023, 0.035, 0.045, -0.049, -0.222, -0.187, -0.051, -0.06] },
  },
  /** Place where the back of the plate turns into the shell of the concha, as a share of the way from the rim to the edge, and the thickness there. */
  behind: {
    reach: { places: [0.391, 0.391, 0.348, 0.257, 0.182, 0.272, 0.497, 0.587, 0.41, 0.191, 0.177, 0.307] },
    depth: { places: [0.343, 0.429, 0.622, 0.668, 0.667, 0.941, 1.619, 2.405, 2.769, 2.409, 1.538, 0.706] },
  },
  /** The tail of the helix starts over the lobule at this turn. */
  tail: { turn: 0.087, ease: 0.2489 },
  /**
   * The edge is free from a turn at the front of the lobule to one at the front of the helix. Between both 0.82 of the ear's length is attached (Cho et al. 2025).
   * The front edge of a lobe lies on the cheek down to there, however free the lobe hangs below. ESTIMATE: it leaves the cheek slowly, over 20 mm of the edge. Over 8 it would end in a hook.
   */
  root: { helix: 0.5861, lobule: 0.9, ease: 0.1027, free: 0.12 },
} as const;
