import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedForm } from "../detail-forms/turnedForm";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";

/** A thin tube that slides in a wide one above its lock ring. */
const TELESCOPE: IDetailForm.Dress = turnedForm([
  [0.84, 0], [0.84, 0.36], [1.14, 0.36], [1.2, 0.364], [1.2, 0.392], [1.14, 0.396], [1, 0.396], [1, 1],
]);

/** What the pieces of a walking aid show at high detail, by their names. Design choices. */
export const AID_DRESSES: readonly IDetailForm.Row[] = [
  [/^(shaft|leg(Front|Back)(Left|Right))$/, TELESCOPE],
  [/^(handle|handgrip|(left|right)Grip)$/, ROUND_DRESSES.contouredGrip],
  [/^(left|right)Wheel$/, PROP_DRESSES.wheel],
];
