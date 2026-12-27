import type { IDetailForm } from "../detail-forms/IDetailForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { slabForm } from "../detail-forms/slabForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** The round butt of a pole, above the length that the hands hold. */
const BUTT: IDetailForm.Meridian = [
  [1, 1, -1],
  [0.97, 1, -0.6],
  [0.85, 1, -0.22],
  [0.6, 1, -0.04],
  [0.4, 1],
];

/** A pole in a short socket with a rolled mouth. */
const SOCKETED: IDetailForm.Dress = turnedForm([
  [1.12, 0],
  [1.2, 0, 0.15],
  [1.2, 0, 2.2],
  [1.26, 0, 2.3],
  [1.26, 0, 2.6],
  [1.12, 0, 2.7],
  [1, 0, 2.7],
  ...BUTT,
]);

/** The visible forms of the tools that stand on their working end. */
export const GROUND_TOOL_DRESSES = {
  broom: [
    // Flat where the tufts are set, with a rounded back and drawn-in ends.
    [/^head$/, slabForm("x", [
      [-1, -1], [0.1, -1], [0.62, -0.86], [0.92, -0.5], [1, -0.2], [1, 0.2], [0.92, 0.5], [0.62, 0.86], [0.1, 1], [-1, 1],
    ], [[0, 0.8, 0.7], [0.015, 0.94, 0.88], [0.04, 1], [0.96, 1], [0.985, 0.94, 0.88], [1, 0.8, 0.7]])],
    // Tied at the root, and spread by use at the floor.
    [/^tuft/, turnedForm([[0.9, 0], [1, 0.04], [0.9, 0.35], [0.8, 0.75], [0.78, 1]])],
    [/^shaft$/, SOCKETED],
  ],
  mop: [
    [/^head$/, roundedBox(0.35, { corner: 0.9 })],
    [/^foot$/, roundedBox(0.25)],
    [/^cross$/, roundedBox(0.2)],
    [/^shaft$/, SOCKETED],
  ],
  rake: [
    [/^head$/, roundedBox(0.2, { along: "x" })],
  ],
  shovel: [
    [/^tread$/, roundedBox(0.4, { along: "x" })],
    // The long socket of the blade, drawn down onto the wood.
    [/^shaft$/, turnedForm([[1.3, 0], [1.3, 0, 1], [1.08, 0, 8], [1, 0, 8.1], [1, 1]])],
    [/^grip$/, turnedForm([[0.7, 0], [0.8, 0.02], [0.86, 0.12], [0.96, 0.3], [1, 0.5], [0.96, 0.7], [0.86, 0.88], [0.8, 0.98], [0.7, 1]])],
  ],
  /** The handle of a rake or a hoe above its head. */
  pole: SOCKETED,
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[] | IDetailForm.Dress>>;
