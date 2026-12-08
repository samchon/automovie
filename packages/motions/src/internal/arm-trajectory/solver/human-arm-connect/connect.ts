import { HUMAN_RANDOM_SEEDS_DEFAULT_SEED } from "../../../deterministic-sampling/HUMAN_RANDOM_SEEDS_DEFAULT_SEED";
import type { IHumanRandomSeedsState } from "../../../deterministic-sampling/IHumanRandomSeedsState";
import { createHumanRandomSeeds } from "../../../deterministic-sampling/createHumanRandomSeeds";
import { nextHumanRandomSeed } from "../../../deterministic-sampling/nextHumanRandomSeed";
import type { IHumanMersenneTwisterState } from "../IHumanMersenneTwisterState";
import { humanMersenneTwisterCreate } from "../humanMersenneTwisterCreate";
import { prepareHumanArmPathCallLimit } from "../prepareHumanArmPathCallLimit";
import { prepareSmoothHumanArmPath } from "../prepareSmoothHumanArmPath";
import type { IGrowth as IHumanArmConnectGrowth } from "./IGrowth";
import type { IQuery as IHumanArmConnectQuery } from "./IQuery";
import type { ISampled as IHumanArmConnectSampled } from "./ISampled";
import type { ISpace as IHumanArmConnectSpace } from "./ISpace";
import { ITERATIONS } from "./ITERATIONS";
import type { ITree as IHumanArmConnectTree } from "./ITree";
import { branch as humanArmConnectBranch } from "./branch";
import { prepareGrow as humanArmConnectPrepareGrow } from "./prepareGrow";
import { prepareSpace as humanArmConnectPrepareSpace } from "./prepareSpace";
import { repair as humanArmConnectRepair } from "./repair";

/*
 * A valid path between two configurations of a time-indexed joint space:
 * EXOTica's time-indexed RRT-Connect (`OMPLTimeIndexedRRTConnect`,
 * github.com/ipab-slmc/exotica
 * exotations/solvers/exotica_time_indexed_rrt_connect_solver/src/time_indexed_rrt_connect.cpp
 * and
 * include/exotica_time_indexed_rrt_connect_solver/time_indexed_rrt_connect.h at
 * commit cb0124423e7e22c0018a6ff8d5bfb0b5feee7f97, BSD-3-Clause, Copyright (c)
 * 2018, University of Edinburgh), itself OMPL's RRT-Connect
 * (`ompl::geometric::RRTConnect`, github.com/ompl/ompl
 * src/ompl/geometric/planners/rrt/src/RRTConnect.cpp at commit
 * 340bd214be6e87fe758a75e04203d665429b020f, BSD-3-Clause, Copyright (c) 2008,
 * Willow Garage, Inc.; Kuffner and LaValle 2000, ICRA) over a compound space of
 * the joint coordinates and a time coordinate: the start tree reaches only
 * forward in time and the goal tree only backward (`reverseTimeDistance`,
 * `forwardTimeDistance`, `correctTime`); the trees swap each iteration, the one
 * grown toward a uniform sample, the other connected toward the state it added.
 * The space is OMPL's `CompoundStateSpace` of a `RealVectorStateSpace` and a
 * `TimeStateSpace`, each weighted 1: its distance the sum of the joint
 * coordinates' Euclidean distance in radians and the time's in seconds, a
 * tree's step EXOTica's default range (`RANGE`), and a motion checked by
 * `DiscreteMotionValidator::checkMotion`, the end state first, then the
 * midpoints of a queue of intervals, at a hundredth of each component's extent
 * (`longestValidSegmentFraction_`). The planner stops when OMPL's iteration
 * condition fires (`IterationTerminationCondition`, its count `ITERATIONS`),
 * asked as OMPL's planner asks it; its draws are OMPL's generators'
 * (`HumanMersenneTwister`), each seeded by OMPL's seed generator
 * (`createHumanRandomSeeds`) from its engine's default first seed. The path found is
 * smoothed as EXOTica smooths it (`prepareSmoothHumanArmPath`).
 *
 * An invalid start is repaired as MoveIt's start-state adapter repairs it
 * (`FixStartStateCollision`, `repair`), and the path leaves the start for the
 * repaired state, as the adapter prefixes it.
 */

/**
 * The path from the start to the goal.
 * Parameter query: The query.
 * Returns: The path's states from the start to the goal, or `null` when the
 * goal is invalid, the start is invalid and no draw repairs it, or the
 * trees did not meet before the iteration condition fired.
 */
export function connect<State>(query: IHumanArmConnectQuery<State>): number[][] | null {
  const space: IHumanArmConnectSpace = humanArmConnectPrepareSpace(query);
  const grow: ReturnType<typeof humanArmConnectPrepareGrow> = humanArmConnectPrepareGrow(
    space,
  );

  // Each generator draws its own local seed from OMPL's seed generator,
  // in the order a MoveIt request creates them: the simplifier with the
  // planning context, the start repair before planning, the planner's
  // sampler when it solves (`RNG::RNG`, `RNGSeedGenerator::nextSeed`).
  const seeds: IHumanRandomSeedsState = createHumanRandomSeeds(
    HUMAN_RANDOM_SEEDS_DEFAULT_SEED,
  );
  const first: ReturnType<typeof nextHumanRandomSeed> =
    nextHumanRandomSeed(seeds);
  const second: ReturnType<typeof nextHumanRandomSeed> =
    nextHumanRandomSeed(first.state);
  const third: ReturnType<typeof nextHumanRandomSeed> =
    nextHumanRandomSeed(second.state);
  const simplifying: IHumanMersenneTwisterState = humanMersenneTwisterCreate(
    first.value,
  );
  const repairing: IHumanMersenneTwisterState = humanMersenneTwisterCreate(
    second.value,
  );
  let sampling: IHumanMersenneTwisterState = humanMersenneTwisterCreate(
    third.value,
  );
  const fired: ReturnType<typeof prepareHumanArmPathCallLimit> =
    prepareHumanArmPathCallLimit(ITERATIONS);
  const smooth: ReturnType<typeof prepareSmoothHumanArmPath> =
    prepareSmoothHumanArmPath(space, fired);
  let calls: number = 0;
  if (!query.valid(query.goal)) return null;
  const repaired: boolean = !query.valid(query.start);
  const root: number[] | null = repaired
    ? humanArmConnectRepair(query, repairing)
    : [...query.start];
  if (root === null) return null;

  const start: IHumanArmConnectTree = {
    nodes: [{ q: root, parent: -1 }],
    forward: true,
  };
  const goal: IHumanArmConnectTree = { nodes: [], forward: false };
  let startTree: boolean = true;
  while (!fired(++calls)) {
    const tree: IHumanArmConnectTree = startTree ? start : goal;
    startTree = !startTree;
    const other: IHumanArmConnectTree = startTree ? start : goal;

    // The goal state joins its tree at the first iteration, a valid goal
    // sampled without asking the condition (`PlannerInputStates::nextGoal`).
    if (goal.nodes.length === 0)
      goal.nodes.push({ q: [...query.goal], parent: -1 });

    // Grow toward a uniform sample, then connect the other tree toward the
    // state added.
    const drawn: IHumanArmConnectSampled = space.sample(sampling);
    sampling = drawn.state;
    const sample: number[] = drawn.sample;
    const grown: IHumanArmConnectGrowth = grow(tree, sample, false);
    if (grown.node === undefined) continue;
    tree.nodes.push(grown.node);
    const target: number[] = [...grown.node.q];
    let connected: IHumanArmConnectGrowth = { state: "advanced" };
    while (!fired(++calls) && connected.state === "advanced") {
      connected = grow(other, target, true);
      if (connected.node !== undefined) other.nodes.push(connected.node);
    }
    if (connected.state !== "reached") continue;

    // The path: the start tree's branch, then the goal tree's, the joined
    // state once (the reaching tree's own copy dropped).
    const startEnd: number = start.nodes.length - 1;
    const goalEnd: number = goal.nodes.length - 1;
    const before: number = start.nodes[startEnd]!.parent;
    const path: number[][] = smooth(
      [
        ...humanArmConnectBranch(start, before >= 0 ? before : startEnd).reverse(),
        ...humanArmConnectBranch(goal, before >= 0 ? goalEnd : goal.nodes[goalEnd]!.parent),
      ],
      simplifying,
      calls,
    );
    return repaired ? [[...query.start], ...path] : path;
  }
  return null;
}
