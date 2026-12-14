import type { IHumanMouthCrownLaw } from "./IHumanMouthCrownLaw";

/**
 * Crown sections by tooth kind, as shares of the crown's Wheeler width and
 * depth at shares of its visible top from the gum (0) to the edge (1).
 *
 * Gray 1918, XI.2a, describes each permanent crown from its neck to its
 * cutting edge or cusps (docs/sources/birkholz-2013-vocal-tract.md).
 * Here four sections give its width and its labial and lingual reaches
 * as shares of Wheeler's crown dimensions.
 *
 * Own. The shares come from MetaHuman's teeth mesh (Ada, LOD 0), read
 * locally under Epic's licence. No mesh data is kept. The recovery package
 * cut each visible crown with horizontal planes 0.5 mm apart from the gum
 * line to the edge or cusps. Measurements in the frame of the arch's tangent
 * and outward normal were averaged over each kind of tooth. The
 * neck's section is not a share: its width is Wheeler's cervical diameter
 * (`IAutoMovieHumanMouthPrior.ITooth.neck`), since the gum covers MetaHuman's
 * cervical third, and its depth the crown's, centred, where MetaHuman's
 * crowns are deepest.
 *
 * MetaHuman's crowns show only their top above the gum, 2.0 to 5.5 mm, from
 * the saddle each meets its neighbours at to the edge or cusps. The shares
 * are read over that top, which `visible` places at the top of the crown,
 * not stretched over Wheeler's height, where the cusps' taper spread over the
 * whole crown and made a cone. Each kind's `visible` is the mean over both
 * arches of each top's height over its Wheeler height, scaled by the arch's
 * summed MetaHuman widths over Wheeler's (upper 1.062, lower 1.019): upper
 * incisor 0.512, canine 0.507, premolar 0.498, molar 0.468; lower 0.434,
 * 0.395, 0.367, 0.313. Below the top the crown keeps its whole width down to
 * its contacts.
 *
 * ESTIMATE. `visible` assumes MetaHuman's crowns are Wheeler-proportioned at
 * each arch's width scale. The lower gum covers more of each crown than the
 * upper, so one mean per kind blends two tops 0.078 (incisor) to 0.155
 * (molar) apart. The tops were measured along the vertical, so a leaning
 * kind's reads short by its lean's cosine: 2.1% (incisor), 4.5% (canine).
 * Immature: MetaHuman's crowns are low-polygon, and the
 * lingual fossa's concavity and the cusps' separate tips are smoothed into
 * one convex section per height. The lean is the upper teeth's, whose crowns
 * are tracked over their whole visible height.
 *
 * The contact heights are measured, not MetaHuman's: Stappert, Tarnow, Tan
 * and Chu 2010, Int J Periodontics Restorative Dent 30:471-477, Table 2,
 * the middle of each maxillary proximal contact area above the gingival
 * zenith over the crown length, both sides averaged: central incisor 0.61,
 * lateral 0.57, canine 0.53, first premolar 0.46. The incisor takes the
 * central's and lateral's mean, the premolar the first's, and the lower
 * teeth their kind's upper value. No readable source gives a molar height
 * in this convention: Sarig, Vardimon, Sussan et al. 2015, Am J Orthod
 * Dentofacial Orthop 147:435-444, measured the first molar's contacts but
 * only report that from incisor to first molar they lie farther gingivally,
 * which bounds the molar at or below the premolar. The molar takes the
 * premolar's height, the nearest measured kind, as the lower teeth take
 * their upper kind's. Below the contacts the gingival embrasure opens, so
 * the widths MetaHuman shows there, under its gum line, are not read
 * (`IHumanMouthCrownLaw.width`).
 */
export const HUMAN_MOUTH_PRIOR_CROWN: Readonly<
  Record<"incisor" | "canine" | "premolar" | "molar", IHumanMouthCrownLaw>
> = {
  incisor: {
    shares: [0.25, 0.5, 0.75, 0.9],
    visible: 0.473,
    width: [0.99, 0.985, 0.95, 0.88],
    labial: [0.44, 0.37, 0.27, 0.21],
    lingual: [0.38, 0.25, 0.17, 0.13],
    shoulder: 0.45,
    lean: 0.21,
    contact: 0.59,
  },
  canine: {
    shares: [0.25, 0.5, 0.75, 0.9],
    visible: 0.451,
    width: [0.99, 0.96, 0.86, 0.72],
    labial: [0.42, 0.34, 0.23, 0.18],
    lingual: [0.38, 0.25, 0.16, 0.13],
    shoulder: 0.42,
    lean: 0.31,
    contact: 0.53,
  },
  premolar: {
    shares: [0.25, 0.5, 0.75, 0.9],
    visible: 0.433,
    width: [0.986, 0.928, 0.756, 0.514],
    labial: [0.408, 0.305, 0.199, 0.116],
    lingual: [0.524, 0.408, 0.191, 0.11],
    shoulder: 0.45,
    lean: 0,
    contact: 0.46,
  },
  molar: {
    shares: [0.25, 0.5, 0.75, 0.9],
    visible: 0.391,
    width: [1, 0.98, 0.9, 0.75],
    labial: [0.47, 0.45, 0.4, 0.3],
    lingual: [0.48, 0.46, 0.4, 0.3],
    shoulder: 0.55,
    lean: 0,
    contact: 0.46,
  },
};
