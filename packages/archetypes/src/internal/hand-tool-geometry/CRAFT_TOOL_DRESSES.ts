import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";

// A round knob on the butt, as a stick's cork or the stop of a needle.
const KNOB: IDetailForm.Row = [
  /^knob$/,
  ringForm([
    [0, 0],
    [0.42, 0.02],
    [0.76, 0.12],
    [0.96, 0.3],
    [1, 0.5],
    [0.96, 0.7],
    [0.76, 0.88],
    [0.42, 0.98],
    [0, 1],
  ]),
];

/** The visible forms of a craft tool by what its working end is. */
export const CRAFT_TOOL_DRESSES: Readonly<
  Record<AutoMovieArchetypeCraftTool.IForm["end"], readonly IDetailForm.Row[]>
> = {
  hairs: [
    // A long handle that is slender between the fingers and its ferrule.
    [/^shaft$/, turnedForm([
      [0, 0], [0.5, 0, 0.13], [0.87, 0, 0.5], [1, 0, 1], [1, 0.36], [0.78, 0.62], [0.84, 0.8], [1, 0.92], [1, 1],
    ])],
    // The ferrule is crimped twice.
    [/^ferrule$/, turnedForm([
      [0.96, 0], [1, 0.02], [1, 0.22], [0.92, 0.26], [0.92, 0.3], [1, 0.34], [1, 0.44], [0.92, 0.48], [0.92, 0.52], [1, 0.56], [1, 1],
    ])],
    KNOB,
  ],
  loop: [
    // A turned handle and the ferrule that holds the two ends of the wire.
    [/^shaft$/, turnedForm([
      [0, 0], [0.5, 0, 0.13], [0.87, 0, 0.5], [1, 0, 1], [1, 0.62], [0.82, 0.76], [0.84, 0.84], [0.9, 0.845], [0.9, 0.98], [0.5, 1],
    ])],
    KNOB,
  ],
  point: [KNOB],
};
