import type { IReadFrame } from "./IReadFrame";
import type { IReadRate } from "./IReadRate";
import type { IBindFrame } from "./IBindFrame";

export interface IFrameBinding<Input> {
  at: IReadFrame<Input>;
  rate?: IReadRate<Input>;
  neighbor?: IBindFrame<Input>;
}
