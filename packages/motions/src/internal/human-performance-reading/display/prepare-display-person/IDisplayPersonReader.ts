import type { IAutoMovieResolvedBones } from "@automovie/interface";

import type { ContactEvent } from "../ContactEvent";
import type { DisplayedContact } from "../DisplayedContact";
import type { IPersonSample } from "../IPersonSample";
import type { DisplayedFrame } from "./DisplayedFrame";

export interface IDisplayPersonReader {
  sample(time: number, contacts: boolean): IPersonSample;
  carrier(
    time: number,
    bone: number,
    sample: IPersonSample,
  ): IAutoMovieResolvedBones | undefined;
  project(
    time: number,
    sample: IPersonSample,
    active: readonly DisplayedContact[],
    events: readonly ContactEvent[],
  ): DisplayedFrame;
}
