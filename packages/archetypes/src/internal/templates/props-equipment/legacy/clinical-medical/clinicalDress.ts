import type { AutoMovieArchetypeClinicalMedical } from "../../../../../templates/props/AutoMovieArchetypeClinicalMedical";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { carvedForm } from "../detail-forms/carvedForm";
import { ribbedForm } from "../detail-forms/ribbedForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";

type Kind = AutoMovieArchetypeClinicalMedical.IParams["kind"];

/** What shows on the equipment of an examination and of first aid. Design choices. */
export const clinicalDress = {
  stethoscope: [
    // The membrane lies within the ring that clamps it.
    [/^diaphragm$/, turnedForm([[0, 0.3], [0.84, 0.3], [0.86, 0], [0.96, 0], [1, 0.3], [1, 1]])],
    // Soft mushroom tips, their openings away from the tubes.
    [/^(left|right)Earpiece$/, carvedForm("z", [
      [0, 0.44, 0.44], [0.04, 0.6, 0.6], [0.16, 0.86, 0.86], [0.34, 1, 1], [0.5, 0.94, 0.94], [0.62, 0.7, 0.7],
      [0.7, 0.58, 0.58], [1, 0.58, 0.58],
    ])],
  ],
  syringe: [
    [/^flange$/, ROUND_DRESSES.easedRing],
    // The hub's fins, and the taper that takes the needle.
    [/^hub$/, ribbedForm(8, [[0, 0], [0.3, 0], [0.4, 1], [0.6, 1]], [
      [0, 0.84, 1], [0.5, 0.84, 1], [0.54, 0.7, 0.7], [0.94, 0.52, 0.52], [1, 0.4, 0.4],
    ])],
    // A cannula ground to a point on one side.
    [/^needle$/, carvedForm("y", [[0, 1, 1], [0.94, 1, 1], [0.97, 0.94, 0.5, 2, 0, -0.5], [1, 0.16, 0.06, 2, 0, -0.94]])],
    // The two lips of a rubber stopper.
    [/^seal$/, turnedForm([[0.93, 0], [1, 0.08], [1, 0.26], [0.88, 0.36], [0.88, 0.64], [1, 0.74], [1, 0.92], [0.93, 1]])],
    // Rings for the thumb on the side that it presses.
    [/^thumbRest$/, turnedForm([
      [0, 0.2], [0.24, 0.2], [0.28, 0], [0.4, 0], [0.44, 0.2], [0.56, 0.2], [0.6, 0], [0.72, 0], [0.76, 0.2],
      [0.88, 0.2], [0.92, 0], [0.97, 0], [1, 0.25], [1, 0.75], [0.94, 1],
    ])],
  ],
  needleCap: [
    // A collar at the open end, then flutes that the fingers turn it by.
    [/^wall$/, ribbedForm(8, [[0, 0], [0.4, 0], [0.5, 1], [0.7, 1]], [
      [0, 1, 1], [0.1, 1, 1], [0.12, 0.88, 0.97], [0.94, 0.86, 0.94], [0.97, 0.9, 0.9], [1, 0.9, 0.9],
    ])],
    [/^end$/, turnedForm([[0.9, 0], [0.88, 0.35], [0.78, 0.68], [0.56, 0.92], [0.3, 1]])],
  ],
  medicalThermometer: [
    [/^probe$/, turnedForm([[1, 0], [1, 1, -1], [0.87, 1, -0.5], [0.5, 1, -0.134], [0, 1]])],
    [/^key$/, PROP_DRESSES.button],
    // The cover looks out along its own -Z.
    [/^cover$/, workedEdge("x", [[0, 0.0075], [0.3, 0], [1, 0]])],
  ],
  bandageRoll: [],
  stretcher: [
    [/HandleGrip$/, PROP_DRESSES.gripSleeve],
    [/HandleFoot$/, PROP_DRESSES.ferruledPole],
  ],
} as const satisfies Readonly<Record<Kind, readonly IDetailForm.Row[]>>;
