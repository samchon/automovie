import type { IBodyMember } from "./IBodyMember";
import type { prepareBody } from "./prepareBody";
import type { prepareBodyDemand } from "./prepareBodyDemand";
import type { prepareBodyMove } from "./prepareBodyMove";

/** A member of a solve whose body has a measure. */
export interface IBodyActor {
  readonly member: IBodyMember;
  /** Which of the members it is. */
  readonly m: number;
  readonly tools: ReturnType<typeof prepareBody>;
  readonly move: ReturnType<typeof prepareBodyMove>;
  readonly demand: ReturnType<typeof prepareBodyDemand>;
}
