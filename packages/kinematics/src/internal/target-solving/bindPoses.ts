import type { IPasses } from "../leg-solving/IPasses";
import { numberBodies } from "./numberBodies";

/**
 * Bind the service that solves a pose so that the numbers of the bodies in the staging do not count.
 *
 * What asks it and what reads its answer use the numbers of the staging.
 */
export function bindPoses(
  { solvePose, prepareClearance }: Pick<IPasses, "solvePose" | "prepareClearance">,
): Pick<IPasses, "solvePose"> {
  return {
    solvePose: (unit, asked) => {
      const { props, widen } = numberBodies(asked, (rigs) => prepareClearance(unit, { rigs }).value!);
      const answer = solvePose(unit, props);
      return answer.value === null ? answer : { ...answer, value: widen(answer.value) };
    },
  };
}
