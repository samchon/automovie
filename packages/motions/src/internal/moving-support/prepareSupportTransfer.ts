import { compileCarrierStance } from "../motion-compiler/composition/compileCarrierStance";

/** Board both feet onto the destination support, deciding once boarded. */
export const prepareSupportTransfer: ReturnType<typeof compileCarrierStance<"board">> = compileCarrierStance(
  "board",
  {
    family: "supportTransfer",
    decisive: "boarded",
  },
);
