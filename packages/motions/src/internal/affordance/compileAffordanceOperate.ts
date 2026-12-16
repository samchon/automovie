import { overlay as operateOverlay } from "../arm-targeting/operate/overlay";
import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The operated hand as admitted support on its own clock, with the shared operate cuts and balance bound per occurrence. */
export const compileAffordanceOperate: ReturnType<typeof compileFittedSteps<"operate">> =
  compileFittedSteps("operate", { overlay: operateOverlay });
