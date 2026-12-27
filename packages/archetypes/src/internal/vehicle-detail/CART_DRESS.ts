import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { crowned } from "../detail-forms/crowned";
import { framed } from "../detail-forms/framed";
import { ringForm } from "../detail-forms/ringForm";
import { softPad } from "../detail-forms/softPad";
import { BODY_DRESS } from "./BODY_DRESS";
import { TIMBER_DRESS } from "./TIMBER_DRESS";
import { WHEEL_DRESS } from "./WHEEL_DRESS";

/** A barrow's pressed wheel: a boss, a swaged web and the seat of the tyre. */
const pressed: IDetailForm.Dress = ringForm([
  [0.2, 0],
  [0.24, 0.36],
  [0.5, 0.46],
  [0.84, 0.36],
  [0.88, 0],
  [1, 0],
  [1, 1],
  [0.88, 1],
  [0.84, 0.56],
  [0.5, 0.66],
  [0.24, 0.56],
  [0.2, 1],
  [0, 1],
  [0, 0],
]);

/**
 * What carts, carriages, barrows and trolleys show in high detail. Tubes, wires, iron rods
 * and the barrow's thin tray are what they are already.
 */
export const CART_DRESS: readonly IDetailForm.Row[] = [
  [/^(front-|rear-)?wheel-(left|right)$/, ROUND_DRESSES.easedRing],
  [/^(front-|rear-)?wheel-(left|right)-rim$/, WHEEL_DRESS.collar],
  [/^(front-|rear-)?hub-(left|right)$/, TIMBER_DRESS.nave],
  [/^(front-|rear-)?spoke-(left|right)$/, TIMBER_DRESS.spoke],
  [/^wheel$/, WHEEL_DRESS.tyre],
  [/^wheelRim$/, pressed],
  [/^castor-/, WHEEL_DRESS.roller],
  [/^crown-/, ROUND_DRESSES.bar],
  [/^grip-/, WHEEL_DRESS.grip],
  [/^handle$/, WHEEL_DRESS.foam],
  [/^bed-(left|right)$/, TIMBER_DRESS.sideX],
  [/^bed-(front|rear)$/, TIMBER_DRESS.sideZ],
  [/^(bed-floor|body-floor|floor|footboard)$/, BODY_DRESS.grooved],
  [/^(bolster-.*|frame)$/, TIMBER_DRESS.beam],
  [/^(dash|siding-front|chest-(front|back))$/, framed("z", 0.08)],
  [/^(siding-(left|right)|chest-(left|right))$/, framed("x", 0.08)],
  [/^body-(front|back)$/, framed("z", 0.08, true, [1, 2])],
  [/^body-(left|right)-/, framed("x", 0.12, true)],
  [/^body-roof$/, crowned("z", [-0.3, 0, 0.3])],
  [/^(seat-box|box|boot)$/, TIMBER_DRESS.moulded],
  [/^chest-lid$/, TIMBER_DRESS.lid],
  [/^cushion$/, softPad("y")],
  [/^backrest$/, softPad("z")],
  [/^seat$/, TIMBER_DRESS.bench],
  [/^pole$/, TIMBER_DRESS.pole],
  [/^shaft-/, TIMBER_DRESS.shaft],
  [/^single-tree$/, TIMBER_DRESS.tree],
  [/^(king-post|pintle)$/, ROUND_DRESSES.bar],
];
