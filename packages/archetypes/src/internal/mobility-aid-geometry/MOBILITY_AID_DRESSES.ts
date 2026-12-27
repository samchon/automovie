import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { piecedForm } from "../detail-forms/piecedForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";

/** What shows on the frames, grips and wheels that a person walks with. Design choices. */
export const MOBILITY_AID_DRESSES = {
  /** A tube that is set to its height on a rubber ferrule, and the moulded grip on its end. */
  cane: [
    [/^shaft$/, PROP_DRESSES.telescopicPole],
    [/^handle$/, ROUND_DRESSES.contouredGrip],
  ],

  /** Cast legs that taper to their castors, the lock of the sliding tube and the tips of the hooks. */
  infusionStand: [
    [/^leg$/, turnedForm([[1, 0], [1, 0.3], [0.8, 1, -0.4], [0.6, 1]])],
    [/^castor$/, PROP_DRESSES.castor],
    [/^outerTube$/, ringForm([
      [1, 0], [1, 0.95], [2.2, 0.953], [2.5, 0.958], [2.5, 0.988], [2.2, 0.993], [1, 1], [0, 1], [0, 0],
    ])],
    [/^hookTip$/, turnedForm([
      [1, 0], [1, 1, -2.4], [1.5, 1, -1.9], [1.7, 1, -1.2], [1.5, 1, -0.5], [0.9, 1],
    ])],
  ],

  /** Tubes set to their height: the front ones on small wheels, the rear ones on ferrules. */
  walker: [
    [/^legFront(Left|Right)$/, turnedForm([
      [0.84, 0], [0.84, 0.36], [1.14, 0.36], [1.2, 0.364], [1.2, 0.392], [1.14, 0.396], [1, 0.396], [1, 1],
    ])],
    [/^legBack(Left|Right)$/, PROP_DRESSES.telescopicPole],
    [/^(left|right)Grip$/, ROUND_DRESSES.contouredGrip],
    [/Wheel$/, PROP_DRESSES.wheel],
  ],

  /** Moulded grips over brake levers with ball ends, spoked wheels and domed fork crowns. */
  rollator: [
    [/Grip$/, PROP_DRESSES.gripSleeve],
    [/^lever(Left|Right)$/, turnedForm([
      [0.8, 0], [1, 0, 0.2], [1, 0.3], [1.15, 0.6], [1.1, 1, -2.4], [1.5, 1, -1.9], [1.6, 1, -1.2], [1.4, 1, -0.4],
      [0.8, 1],
    ])],
    [/^crown(Left|Right)$/, turnedForm([[0.9, 0], [1, 0.08], [1, 0.6], [0.92, 0.82], [0.7, 0.96], [0.5, 1]])],
    [/WheelRim$/, piecedForm(
      { dress: ringForm([[0, 0], [0.9, 0], [1, 0.1], [1, 0.9], [0.9, 1], [0, 1]], 0.86), size: [0.99, 1, 0.99] },
      { dress: ROUND_DRESSES.bar, size: [0.26, 1, 0.26] },
      { dress: PROP_DRESSES.timberX, size: [0.36, 0.5, 0.1], at: [0.28, 0, 0], round: [5] },
    )],
    [/Wheel$/, ringForm([
      [0, 0.12], [0.35, 0.04], [0.55, 0], [0.8, 0.08], [0.95, 0.25], [1, 0.42], [1, 0.58], [0.95, 0.75],
      [0.8, 0.92], [0.55, 1], [0.35, 0.96], [0, 0.88],
    ])],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
