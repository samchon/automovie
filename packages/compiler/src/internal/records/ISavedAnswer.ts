import type { IAnswer } from "./IAnswer";
import type { IRead } from "./IRead";

/** An answer with everything in the declarations that it rests on. It holds no object of a session. */
export interface ISavedAnswer {
  readonly answer: IAnswer;
  readonly reads: readonly IRead[];
}
