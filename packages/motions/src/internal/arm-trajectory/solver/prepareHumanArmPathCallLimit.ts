/**
 * Prepare OMPL's iteration termination condition.
 *
 * Ported from `ompl::base::IterationTerminationCondition`
 * (src/ompl/base/terminationconditions/src/IterationTerminationCondition.cpp
 * at commit 340bd214be6e87fe758a75e04203d665429b020f).
 *
 * @param max How many asks it answers no to (`maxCalls_`).
 * @returns The reader of whether the planner must stop, at how many times it
 *   has been asked, this ask included (`timesCalled_`).
 */
export function prepareHumanArmPathCallLimit(
  max: number,
): (
  calls: number,
) => boolean {
  return (calls: number): boolean => calls > max;
}
