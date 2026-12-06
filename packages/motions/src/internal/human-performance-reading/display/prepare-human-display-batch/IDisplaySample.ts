import type { IPersonSample } from "../IPersonSample";
import type { IPropSample } from "../IPropSample";

export interface IDisplaySample {
  readonly people: readonly (IPersonSample | undefined)[];
  readonly props: readonly (IPropSample | undefined)[];
}
