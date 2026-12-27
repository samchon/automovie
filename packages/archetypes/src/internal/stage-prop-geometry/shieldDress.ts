import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { easedForm } from "../detail-forms/easedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** A bar that keeps its bearing depth while its sides narrow for the fingers. */
const GRIP: IDetailForm.Row = [
  /^grip$/,
  carvedForm("y", [
    [0, 1, 1],
    [0.1, 0.9, 1],
    [0.24, 0.8, 1],
    [0.5, 0.94, 1],
    [0.76, 0.8, 1],
    [0.9, 0.9, 1],
    [1, 1, 1],
  ]),
];

/** A leather edge held by clamps that reach over both faces. */
const BINDING: IDetailForm.Row = [
  /^binding$/,
  piecedForm(
    {
      dress: ringForm([
        [0, 0],
        [0.55, 0],
        [0.9, 0.1],
        [1, 0.3],
        [1, 0.7],
        [0.9, 0.9],
        [0.55, 1],
        [0, 1],
      ]),
      size: [1, 0.9, 1],
    },
    {
      dress: easedForm(0.2),
      size: [0.02, 1, 0.008],
      at: [0.4915, 0, 0],
      round: [24],
    },
  ),
];

/** A sheet whose rolled edge and two beaten ridges run round the boss. */
const SHEET: IDetailForm.Row = [
  /^board$/,
  ringForm([
    [0, 0],
    [1, 0],
    [1, 1],
    [0.988, 1, 0.014],
    [0.964, 1, 0.014],
    [0.95, 1],
    [0.72, 1],
    [0.706, 1, 0.012],
    [0.688, 1, 0.012],
    [0.674, 1],
    [0.44, 1],
    [0.426, 1, 0.012],
    [0.408, 1, 0.012],
    [0.394, 1],
    [0, 1],
  ]),
];

/** A cast foam board with a round edge. */
const FOAM: IDetailForm.Row = [
  /^board$/,
  turnedForm([
    [0, 0],
    [0.97, 0],
    [0.989, 0, 0.007],
    [1, 0, 0.026],
    [1, 1, -0.026],
    [0.989, 1, -0.007],
    [0.97, 1],
    [0, 1],
  ]),
];

/** What a shield of this build shows. A wooden board is drawn by its planks. */
export const shieldDress = (
  { hold, material, acoustic }: Readonly<AutoMovieArchetypeShield.IForm>,
): readonly IDetailForm.Row[] => [
  GRIP,
  BINDING,
  ...(hold === "strapped" || material === "foam" ? [FOAM] : acoustic === "metal" ? [SHEET] : []),
  [/^grip-/, easedForm(0.15)],
  [/strap/, easedForm(0.3)],
];
