import type { CarrierBones } from "../../CarrierBones";
import type { IPropSample } from "../IPropSample";

import type { DisplayedProp } from "./DisplayedProp";

export interface IDisplayPropReader {
  sample(
    time: number,
    contactFrame: boolean,
    contactSites: readonly boolean[] | undefined,
    carrierBones: CarrierBones | undefined,
  ): IPropSample;
  project(sample: IPropSample): DisplayedProp;
}
