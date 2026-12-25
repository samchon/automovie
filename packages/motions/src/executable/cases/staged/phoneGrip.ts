import { AXES } from "./AXES";
import type { fingerBends } from "./fingerBends";

/** How a hand holds a phone. */
export namespace phoneGrip {
  /** The back of the phone lies on the fingers of the right hand, and the thumb stays free. */
  export const ON_BACK = { at: { x: 0, y: 0.06, z: 0 }, out: AXES.back, fingers: { x: -0.5, y: 0.8660254, z: 0 }, before: { y: 0.02, z: 0.03 } } as const;

  /** The fingers beside the phone, with the thumb free over the display. */
  export const FINGERS: fingerBends.IFingers = { Index: [15, 25, 15], Middle: [20, 30, 20], Ring: [20, 30, 20], Little: [20, 30, 20] };
}
