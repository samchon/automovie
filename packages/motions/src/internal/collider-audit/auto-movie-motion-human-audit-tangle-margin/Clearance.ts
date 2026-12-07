import { prepareHumanLinkCertificatePair } from "../../limb-chain-placement/prepareHumanLinkCertificatePair";

/** A link certificate read at two placed segments. */
export type Clearance = ReturnType<typeof prepareHumanLinkCertificatePair>;
