/**
 * The care items' affordance ids: `grip`, where the hand holds the item;
 * `face`, its working face (a tissue's or toothbrush's top, a comb's teeth, a
 * razor's cartridge, a lipstick's or tube's tip); `cap`, a tube's turning cap or
 * a lipstick's that is drawn off, held at `capGrip`; `twist`, the ring that turns
 * a lipstick's `bullet` in; and `pivot`, a razor's tilting cartridge.
 */
export type GroomingPropDrawAffordance =
  | "grip"
  | "face"
  | "cap"
  | "capGrip"
  | "twist"
  | "bullet"
  | "pivot";
