import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** The docked steps alone carry the transfer, decided at the trailing contact. The caller binds the dock cuts. */
export const prepareDockTransfer: ReturnType<typeof compileFittedSteps<"dock">> =
  compileFittedSteps("dock", {
    decisive: "trailContact",
    family: "supportTransfer",
  });
