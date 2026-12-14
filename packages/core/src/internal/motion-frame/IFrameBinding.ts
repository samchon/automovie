import type { IBindFrame } from "./IBindFrame";
import type { IReadFrame } from "./IReadFrame";
import type { IReadRate } from "./IReadRate";

export interface IFrameBinding<Input> {
  at: IReadFrame<Input>;
  rate?: IReadRate<Input>;
  neighbor?: IBindFrame<Input>;
}
