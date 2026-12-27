import type { IPoseBox } from "./IPoseBox";
import type { IPoseProblem } from "./IPoseProblem";

/** Whether a body passes a limit with one rate, so that it can only touch the line. */
export function passesLine(
  { props, freedoms, bodies }: IPoseProblem,
  { terms, limit }: IPoseBox.ILine,
): boolean {
  return limit.field !== "speed" && terms.every(([unknown]) =>
    props.passing?.includes(bodies[freedoms[unknown]!.body]!.body) === true);
}
