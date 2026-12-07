import type { IAutoMovieResolvedBones } from "@automovie/interface";
import type { ContactPoint } from "../ContactPoint";
import type { ISupportSample } from "../ISupportSample";
import type { PlacedContact } from "../PlacedContact";

import type { IDisplaySample } from "./IDisplaySample";

export interface IBoundContact {
  readonly window: PlacedContact;
  readonly person: number;
  readonly supportPerson: number;
  readonly supportProp: number;
  readonly supportSite?: number;
  readonly effector: (bones: IAutoMovieResolvedBones) => ContactPoint;
  readonly support: (sample: IDisplaySample) => ISupportSample;
}
