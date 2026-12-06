/**
 * The iteration condition's count: OMPL's own deterministic test of a
 * time-indexed RRT bounds its planner by `IterationTerminationCondition
 * itc(1000)` (tests/geometric/spacetime/STRRTstar_test.cpp line 142 at the same
 * commit), the form MoveIt exposes as `termination_condition: Iteration[n]`
 * (moveit/moveit2 moveit_planners/ompl/ompl_interface/src/
 * model_based_planning_context.cpp lines 571-584 at commit
 * 8c99e523bc23149d24a61990c64d53c9c7d2905f, BSD-3-Clause).
 */
export const ITERATIONS: number = 1000;
