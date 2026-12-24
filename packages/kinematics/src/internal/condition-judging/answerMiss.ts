import type { IEnclosed } from "../motion-measuring/IEnclosed";

/**
 * Whether something is true over a span, by how much it is missed there, or `null` when
 * neither answer is known.
 *
 * Both comparisons count only when they are true, so a number that is not finite by a fault
 * answers nothing.
 */
export function answerMiss({ least, most }: IEnclosed): boolean | null {
  return most <= 1 ? true : least > 1 ? false : null;
}
