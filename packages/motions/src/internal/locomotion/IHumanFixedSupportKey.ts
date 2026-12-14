import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";
import type { IPrepareHumanKeyedSupportKey } from "./IPrepareHumanKeyedSupportKey";
import type { IPrepareHumanKeyedSupportPreferred } from "./IPrepareHumanKeyedSupportPreferred";

/** A stationary fit and the identity of every input that may change between keys. */
export interface IHumanFixedSupportKey {
  shape: IPrepareHumanKeyedSupportPreferred["posture"] | undefined;
  contacts: readonly IHumanKeyedSupportContact[];
  posture: IPrepareHumanKeyedSupportKey["posture"];
  root: IPrepareHumanKeyedSupportKey["root"];
}
