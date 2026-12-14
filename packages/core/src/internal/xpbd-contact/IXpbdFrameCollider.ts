import type { IXpbdFrameBody } from "./IXpbdFrameBody";

/** A collider and the state of its body that bounds its motion. */
export interface IXpbdFrameCollider {
  readonly body: IXpbdFrameBody;
}
