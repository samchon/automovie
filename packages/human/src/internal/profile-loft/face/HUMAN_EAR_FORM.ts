/**
 * Auricle of the left ear on the axes of its plate. The plate swings out from
 * the head at the tragion, so its breadth is the hypotenuse of the ear's breadth
 * and its protrusion. Places across the plate, heights over it and thicknesses
 * are shares of that breadth, places up shares of the ear's length.
 *
 * Every line round the ear is a closed wave over one turn round the middle of
 * the concha: its mean, and cosine and sine of once, twice and more times the
 * turn. A turn starts at the lowest ray and runs up the back. A swelling is a
 * named place where the line leaves its waves: its turn, how far it goes and
 * over which part of a turn that falls to 37 %.
 *
 * ESTIMATE: fitted to the ear of one woman. The shares stand for every adult
 * until more ears are read. Outline, concha, furrows, helix and thickness follow
 * their own measures where a person has them.
 */
export const HUMAN_EAR_FORM = {
  /** The long axis leans back from the vertical by this angle in degrees. */
  lean: 11,
  /** Lowest place of the ear and its farthest one back, from the tragion. */
  from: -0.397,
  breadth: 0.9103,
  /** Middle of the concha back from the tragion, and the depth of its floor there. */
  middle: 0.3468,
  floor: -0.3654,
  /** Thickness of the plate, breadth of the helix, and how far the shell of the concha narrows for its way to the head. */
  thickness: 0.157,
  helix: 0.0895,
  narrow: 0.3941,
  /** Outline, against an ellipse as long and as broad as the ear, and the crest of the helix. The skin of the head before the ear has the line in front. */
  edge: {
    reach: { mean: 1.0375, waves: [[-0.0136, -0.0686], [0.0547, -0.2652], [-0.0906, -0.0246], [-0.0448, 0.0459], [0.0129, 0.0031]] },
    height: { mean: 0.1107, waves: [[-0.1509, 0.0114], [0.0588, 0.0293], [-0.0033, -0.0039]] },
  },
  /** Upper end of the wall round the concha: the antihelix behind, the antitragus below, the tragus in front and the lower crus above. The intertragic notch parts the two tragi. */
  rim: {
    reach: { mean: 0.386, waves: [[-0.0239, 0.0116], [-0.0575, -0.0462], [-0.0259, -0.0194], [-0.0002, 0.0232], [0.0261, -0.0155], [-0.0126, -0.0099]],
      swellings: { notch: { at: 0.8729, height: 0.2878, wide: 0.055 } },
    },
    height: { mean: 0.0541, waves: [[-0.0106, 0.0771], [-0.0239, -0.0692], [-0.0176, -0.0211], [-0.015, -0.0028], [0.0177, 0.0022]],
      swellings: { notch: { at: 0.889, height: -0.1517, wide: 0.055 } },
    },
  },
  /** Foot of that wall as a share of the way to its rim, and its height. The crus of the helix comes over it, and where it reaches the rim there is no wall. */
  foot: {
    reach: { mean: 1.0276, waves: [[0.1054, -0.167], [0.0538, 0.0281], [-0.0496, 0.0144], [0.0482, 0.0667]] },
    height: { mean: -0.2551, waves: [[-0.0107, -0.0499], [-0.0136, 0.0519], [-0.036, -0.0332], [-0.0189, -0.0035]] },
  },
  /** Crus of the helix: a ridge over the floor of the concha, from this turn of the rim to a place from the middle, with its height and half its breadth. */
  crus: { turn: 0.69, back: 0.1705, up: 0.1456, height: 0.1356, breadth: 0.16 },
  /** Scapha and triangular fossa as a share of the way from the rim to the edge, and their height. */
  furrow: {
    reach: { mean: 0.6323, waves: [[-0.0909, 0.133], [0.1103, -0.1475], [-0.0282, -0.1513]] },
    height: { mean: -0.0483, waves: [[-0.0596, 0.0888], [0.0232, -0.053], [-0.0684, -0.0263]] },
  },
  /** Place where the back of the plate turns into the shell of the concha, as a share of the way from the rim to the edge, and the thickness there. */
  behind: {
    reach: { mean: 0.3341, waves: [[-0.0465, -0.0164], [0.1099, 0.115], [-0.0065, -0.049]] },
    depth: { mean: 1.2597, waves: [[-0.6382, -0.8708], [-0.2782, 0.3418]] },
  },
  /** The tail of the helix starts over the lobule at this turn. */
  tail: { turn: 0.087, ease: 0.2489 },
  /** The edge is free from a turn at the lobule to one at the front of the helix. From there the mound of its root widens over this part of a turn. */
  root: { helix: 0.5861, lobule: 0.8811, ease: 0.1027, mound: 0.06 },
} as const;
