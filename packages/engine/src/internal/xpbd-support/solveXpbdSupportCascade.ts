import type { AutoMovieEngineXpbdSupportRows } from "../../physics/AutoMovieEngineXpbdSupportRows";
import { prepareXpbdSupportCascade } from "./prepareXpbdSupportCascade";

/** Solve the support priorities in order, relaxing incompatible holds once. */
export function solveXpbdSupportCascade(
  input: AutoMovieEngineXpbdSupportRows.IInput,
): number[] | null {
  const cascade: (relaxed: boolean) => number[] | null = prepareXpbdSupportCascade(
    input,
  );
  return cascade(false) ?? cascade(true);
}
