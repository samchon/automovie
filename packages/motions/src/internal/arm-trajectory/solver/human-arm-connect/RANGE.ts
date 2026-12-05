/**
 * A tree's step (`maxDistance_`): EXOTica's default `Range` "1"
 * (exotations/solvers/exotica_time_indexed_rrt_connect_solver/init/time_indexed_rrt_connect.in
 * at the same commit), which the solver sets before the planner's setup
 * (time_indexed_rrt_connect.cpp line 127), so OMPL's automatic range
 * (`SelfConfig::configurePlannerRange`) keeps it. The metric is EXOTica's,
 * joint radians plus time seconds.
 */
export const RANGE: number = 1;
