import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Anatomy that every person's digit of one name shares. It holds no length: the
 * end of the skin and the nail are shares of the last bone, the skin of the
 * girth of the hand or the foot.
 */
export interface IHumanDigitForm {
  /** Joints of the left digit from the hand or the foot outwards. */
  readonly joints: readonly string[];
  /** Turn of the digit's back from the back of the hand or the foot about its first bone, in degrees. */
  readonly roll: number;
  /** End of the skin from the last joint in the axes of the bone before it, as shares of that bone. */
  readonly tip: { readonly along: number; readonly side: number; readonly front: number };
  readonly nail: IHumanDigitForm.INail;
  /** Places count the joints of the digit from 0. The end of the skin follows the last one. */
  readonly skin: IHumanLimbForm;
  /** Number of the station where a ring sits, at which a person's own girth is taken. Without it the digit has none. */
  readonly ring?: number;
}

export namespace IHumanDigitForm {
  export interface INail {
    /** Ends of the plate, as shares of the way from the last joint to the end of the skin. */
    readonly from: number;
    readonly to: number;
    /** Widest place of the plate against the mean width of the skin at the last station. */
    readonly breadth: number;
  }
}
