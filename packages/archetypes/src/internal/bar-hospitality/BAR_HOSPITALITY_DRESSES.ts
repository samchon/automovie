import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { turnedForm } from "../detail-forms/turnedForm";

/** A steel face whose upper edge steps in to the collar of its knob. */
const TAMPER_FACE: IDetailForm.Row = [
  /^tamperFace$/,
  turnedForm([
    [0.94, 0],
    [1, 0.1],
    [1, 0.62],
    [0.96, 0.72],
    [0.7, 0.8],
    [0.52, 0.88],
    [0.48, 1],
  ]),
];

/** The visible forms of each kind's straight and round parts. */
export const BAR_HOSPITALITY_DRESSES: Readonly<
  Record<AutoMovieArchetypeBarHospitality.IParams["kind"], readonly IDetailForm.Row[]>
> = {
  cocktailShaker: [],
  shakerCap: [],
  tamper: [TAMPER_FACE],
  espressoMachine: [
    TAMPER_FACE,
    [/^(plinth|head)$/, roundedBox(0.13)],
    [/^column$/, roundedBox(0.08)],
    [/^tray$/, roundedBox(0.2)],
    // A heavy collar with the groove above its locking ring.
    [/^group$/, turnedForm([
      [0.9, 0], [1, 0.08], [1, 0.5], [0.93, 0.56], [0.93, 0.66], [1, 0.72], [1, 1],
    ])],
    // The mouth of a spout is hollow within its lip.
    [/^spout(Left|Right)$/, turnedForm([[0, 0.3], [0.66, 0.3], [0.74, 0], [0.9, 0], [1, 0.12], [1, 1]])],
    // Slim at the neck, full under the palm and round at the butt.
    [/^portafilterHandle$/, turnedForm([
      [0.5, 0], [0.64, 0, 0.12], [0.66, 0.05], [0.9, 0.09], [0.86, 0.2], [0.94, 0.32], [1, 0.42], [1, 0.62],
      [0.95, 0.78], [1, 0.89], [0.92, 0.96], [0.7, 0.99], [0.4, 1],
    ])],
    [/^brewButton$/, turnedForm([[1, 0], [1, 0.8], [0.96, 0.94], [0.88, 1], [0.78, 1], [0, 0.9]])],
  ],
};
