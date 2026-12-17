import { compileCarrierStance } from "../motion-compiler/composition/compileCarrierStance";

/** Stand both feet on the named moving carrier, deciding while riding. */
export const prepareRide: ReturnType<typeof compileCarrierStance<"ride">> = compileCarrierStance(
  "ride",
  {
    family: "rideMovingSupport",
    decisive: "riding",
  },
);
