import type { IHumanMouthCrownLaw } from "./IHumanMouthCrownLaw";

/**
 * Crown sketches by tooth kind, as shares of the crown's Wheeler width, depth
 * and height.
 *
 * Contact heights are measured: the middle of each maxillary proximal contact
 * area above the gingival zenith over the crown length, both sides averaged:
 * central incisor 0.61, lateral 0.57, canine 0.53, first premolar 0.46. The
 * incisor takes the central's and lateral's mean, and the lower teeth their
 * kind's upper value. No readable source gives a molar height in this
 * convention. Contacts lie farther gingivally from incisor to first molar,
 * which bounds the molar at or below the premolar. The molar takes the
 * premolar's height.
 *
 * ESTIMATE. The outlines and the lean are drawn from a description of each
 * permanent crown's form, not from a measured crown. Their
 * role is the visible shape and the room that the lips, the tongue and the
 * opposing teeth keep. Bounds: every crown reaches its whole Wheeler depth
 * between the neck and the contacts and its whole width at the contacts. No
 * share exceeds 0.5 of the depth or 1 of the half width. The faces converge
 * from the contacts to the edge. Labial and buccal faces are convex. The
 * lingual face of an incisor and a canine is hollow above its cingulum. The
 * lean turns the front crowns labially by less than 15 degrees.
 *
 * @reference Stappert, Tarnow, Tan and Chu 2010, Int J Periodontics Restorative
 *   Dent 30:471-477, Table 2: the contact heights.
 * @reference Sarig, Vardimon, Sussan et al. 2015, Am J Orthod Dentofacial Orthop
 *   147:435-444: the order of the contacts from incisor to first molar.
 * @reference H. Gray, Anatomy of the Human Body, 20th ed., 1918, section XI.2a:
 *   the form of each permanent crown.
 */
export const HUMAN_MOUTH_PRIOR_CROWN: Readonly<
  Record<"incisor" | "canine" | "premolar" | "molar", IHumanMouthCrownLaw>
> = {
  incisor: {
    contact: 0.59,
    lean: 0.2,
    sketches: [
      {
        at: 0,
        outline: [
          [0, 0.5],
          [0.68, 0.36],
          [1, 0],
          [0.66, -0.36],
          [0, -0.5],
        ],
      },
      {
        at: 0.3,
        outline: [
          [0, 0.5],
          [0.68, 0.38],
          [1, 0.02],
          [0.64, -0.34],
          [0, -0.42],
        ],
      },
      {
        at: 0.59,
        outline: [
          [0, 0.4],
          [0.64, 0.33],
          [1, 0.06],
          [0.66, -0.17],
          [0, -0.13],
        ],
      },
      {
        at: 0.93,
        outline: [
          [0, 0.17],
          [0.56, 0.15],
          [0.96, 0.02],
          [0.56, -0.12],
          [0, -0.11],
        ],
      },
      {
        at: 0.985,
        outline: [
          [0, 0.08],
          [0.5, 0.07],
          [0.9, 0],
          [0.5, -0.07],
          [0, -0.07],
        ],
      },
    ],
  },
  canine: {
    contact: 0.53,
    lean: 0.15,
    sketches: [
      {
        at: 0,
        outline: [
          [0, 0.5],
          [0.68, 0.37],
          [1, 0],
          [0.66, -0.37],
          [0, -0.5],
        ],
      },
      {
        at: 0.3,
        outline: [
          [0, 0.5],
          [0.68, 0.38],
          [1, 0.02],
          [0.64, -0.35],
          [0, -0.46],
        ],
      },
      {
        at: 0.53,
        outline: [
          [0, 0.43],
          [0.66, 0.33],
          [1, 0.04],
          [0.66, -0.22],
          [0, -0.2],
        ],
      },
      {
        at: 0.8,
        outline: [
          [0, 0.26],
          [0.5, 0.2],
          [0.8, 0.02],
          [0.5, -0.15],
          [0, -0.15],
        ],
      },
      {
        at: 0.96,
        outline: [
          [0, 0.1],
          [0.2, 0.08],
          [0.34, 0],
          [0.2, -0.07],
          [0, -0.08],
        ],
      },
    ],
  },
  premolar: {
    contact: 0.46,
    lean: 0,
    sketches: [
      {
        at: 0,
        outline: [
          [0, 0.46],
          [0.7, 0.35],
          [1, 0],
          [0.7, -0.35],
          [0, -0.46],
        ],
      },
      {
        at: 0.3,
        outline: [
          [0, 0.5],
          [0.71, 0.38],
          [1, 0],
          [0.71, -0.37],
          [0, -0.48],
        ],
      },
      {
        at: 0.46,
        outline: [
          [0, 0.48],
          [0.72, 0.37],
          [1, 0],
          [0.72, -0.38],
          [0, -0.5],
        ],
      },
      {
        at: 0.8,
        outline: [
          [0, 0.36],
          [0.64, 0.28],
          [0.9, 0],
          [0.64, -0.29],
          [0, -0.38],
        ],
      },
      {
        at: 0.95,
        outline: [
          [0, 0.22],
          [0.44, 0.17],
          [0.62, 0],
          [0.44, -0.17],
          [0, -0.23],
        ],
      },
    ],
  },
  molar: {
    contact: 0.46,
    lean: 0,
    sketches: [
      {
        at: 0,
        outline: [
          [0, 0.46],
          [0.74, 0.37],
          [1, 0],
          [0.74, -0.37],
          [0, -0.46],
        ],
      },
      {
        at: 0.3,
        outline: [
          [0, 0.5],
          [0.76, 0.4],
          [1, 0],
          [0.76, -0.39],
          [0, -0.48],
        ],
      },
      {
        at: 0.46,
        outline: [
          [0, 0.49],
          [0.77, 0.39],
          [1, 0],
          [0.77, -0.4],
          [0, -0.5],
        ],
      },
      {
        at: 0.8,
        outline: [
          [0, 0.41],
          [0.72, 0.33],
          [0.94, 0],
          [0.72, -0.34],
          [0, -0.42],
        ],
      },
      {
        at: 0.95,
        outline: [
          [0, 0.3],
          [0.56, 0.24],
          [0.76, 0],
          [0.56, -0.24],
          [0, -0.3],
        ],
      },
    ],
  },
};
