import { EXPRESSIONS } from "./EXPRESSIONS";
import { FACES } from "./FACES";
import type { IExpression } from "./IExpression";

/** Internal helpers for named facial expressions and blink durations. */
export namespace expressionHelpers {
  /** A face that has a name. */
  export type Name = keyof typeof EXPRESSIONS | keyof typeof FACES;

  /** The face of a name. */
  export function named(name: Name): IExpression {
    return name in EXPRESSIONS ? EXPRESSIONS[name as keyof typeof EXPRESSIONS] : { intensity: 1, times: [0.3, 1.5, 0.5], shows: FACES[name as keyof typeof FACES] };
  }

  /** Seconds of a face with its own times. */
  export function lasts(face: Name | IExpression): number {
    const { times: [rise, hold, leave], follow, blinks }: IExpression = typeof face === "string" ? named(face) : face;
    return rise + (follow?.lag ?? 0) + hold + blinksLast(blinks) + leave + (follow?.linger ?? 0);
  }

  /** Seconds of all blinks. */
  export function blinksLast(blinks: IExpression.IBlinks | undefined): number {
    if (blinks === undefined) return 0;
    const { count, gap, close, dwell, open } = blinks;
    return count * (close + dwell + open) + (count - 1) * gap;
  }
}
