import { EXPRESSIONS } from "./EXPRESSIONS";
import { FACES } from "./FACES";
import type { IExpression } from "./IExpression";

/** Internal helpers for named facial expressions. */
export namespace expressionHelpers {
  /** A face that has a name. */
  export type Name = keyof typeof EXPRESSIONS | keyof typeof FACES;

  /** The face of a name. */
  export function named(name: Name): IExpression {
    return name in EXPRESSIONS
      ? EXPRESSIONS[name as keyof typeof EXPRESSIONS]
      : {
          intensity: 1,
          times: [0.3, 1.5, 0.5],
          shows: FACES[name as keyof typeof FACES],
        };
  }
}
