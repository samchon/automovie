
import { name as operateName } from "./operate/name";
import { balance as operateBalance } from "./operate/balance";
import { overlay as operateOverlay } from "./operate/overlay";
import { interrupts as operateInterrupts } from "./operate/interrupts";
import { plan as operatePlan } from "./operate/plan";

/** Register the shared mechanism operation with the stock cuts. */
export const operate = {
  name: operateName,
  balance: operateBalance,
  overlay: operateOverlay,
  interrupts: operateInterrupts,
  plan: operatePlan,
};
