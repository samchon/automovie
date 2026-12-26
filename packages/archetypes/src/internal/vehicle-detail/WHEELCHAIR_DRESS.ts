import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { softPad } from "../detail-forms/softPad";
import { BODY_DRESS } from "./BODY_DRESS";
import { WHEEL_DRESS } from "./WHEEL_DRESS";

/** What a wheelchair shows in high detail. Its frame, handrims and spokes are plain tubes and rods. */
export const WHEELCHAIR_DRESS: readonly IDetailForm.Row[] = [
  [/^wheel-(left|right)$/, WHEEL_DRESS.slick],
  [/^wheel-(left|right)-rim$/, WHEEL_DRESS.rim],
  [/^wheel-(left|right)-hub$/, WHEEL_DRESS.flanged],
  [/^castor-/, WHEEL_DRESS.roller],
  [/^crown-/, ROUND_DRESSES.bar],
  [/^seat$/, softPad("y")],
  [/^back$/, softPad("z")],
  [/^footplate-/, BODY_DRESS.treadle],
  [/^handle-/, WHEEL_DRESS.grip],
  [/^arm-(left|right)$/, WHEEL_DRESS.foam],
  [/^arm-collar-/, WHEEL_DRESS.eased],
  [/^arm-socket-/, WHEEL_DRESS.collar],
  [/^lock-shoe-/, ROUND_DRESSES.knurled],
  [/^lock-grip-/, WHEEL_DRESS.foam],
];
