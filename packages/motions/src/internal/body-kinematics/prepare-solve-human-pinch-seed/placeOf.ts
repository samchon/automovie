import type { IVariable } from "./IVariable";

/** The place of a joint's axis among the variables; -1 where it is not free. */
export function placeOf(
  variables: readonly IVariable[],
  digit: number,
  axis: IVariable["axis"],
): number {
  return variables.findIndex(
    (v: IVariable): boolean => v.digit === digit && v.axis === axis,
  );
}
