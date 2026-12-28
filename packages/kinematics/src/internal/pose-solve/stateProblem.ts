import type {
  IAutoMovieResolvedFrameDerived,
  IAutoMovieRigMass,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import { prepareGround } from "../statement-measuring/prepareGround";
import { prepareSweepPlan } from "../statement-measuring/prepareSweepPlan";
import { weighLinks } from "../tree-sweep/weighLinks";
import type { IPoseProblem } from "./IPoseProblem";
import { askBegun } from "./askBegun";
import { askSpeeds } from "./askSpeeds";
import { bendFrames } from "./bendFrames";
import { chooseBends } from "./chooseBends";
import { findJoints } from "./findJoints";
import { keepLinks } from "./keepLinks";
import { listFreedoms } from "./listFreedoms";
import { prepareLimbs } from "./prepareLimbs";
import type { preparePoseRig } from "./preparePoseRig";
import { readFrames } from "./readFrames";
import { settleQuestion } from "./settleQuestion";

/**
 * Gather once what stays while the pose is searched: the unknowns, what the statements ask at
 * this second, what the rigs keep, and the ranks.
 *
 * Statements stand in the order of their numbers, whatever order the part lists them in. What
 * the rigs keep, the common masses and the wanted speeds get numbers below 0, so that one
 * sweep of a pose serves everything that is read there.
 *
 * What cannot be stated is left out, and the problem tells it beside its answer.
 */
export function stateProblem(
  question: AutoMovieKinematicsPoseSolve.IProps,
  layout?: typeof preparePoseRig,
): IPoseProblem {
  const findings: StagedFinding[] = [];
  const props: AutoMovieKinematicsPoseSolve.IProps = settleQuestion(
    question,
    findings,
  );
  const { staging, part, masses, moved, solids } = props;
  const ascending = (numbers: readonly number[]): readonly number[] => [...new Set(numbers)].sort(
    (a: number, b: number): number => a - b,
  );
  const { bodies, bodyIndex, freedoms, layouts } = listFreedoms(props, layout);
  const statements: readonly number[] = ascending(
    [...part.statements].filter(
      (number: number): boolean => staging.statements[number]!.rank !== null,
    ),
  );
  const additions: readonly number[] = ascending(
    moved.map(({ statement }) => statement),
  );
  const ties: readonly number[] = ascending(
    [...part.statements].filter(
      (number: number): boolean => staging.statements[number]!.statement.type === "coupling",
    ),
  );
  const ground = prepareGround(props, [...statements, ...ties, ...additions]);
  findings.push(...ground.findings);

  const asks: Map<number, readonly StatementAsk[]> = new Map(ground.asks);
  const wanted: readonly (readonly StatementAsk[])[] = statements.map(
    (number: number) => asks.get(number)!,
  );
  let next: number = -1;
  const centres: readonly number[] = masses.map(({ bodies: group }): number => {
    const mass: IAutoMovieResolvedFrameDerived = {
      type: "derived",
      rule: {
        type: "mass",
        bodies: Array.from(
          group,
          (body: number): string => staging.bodies[body]!.id,
        ),
      },
      of: [],
      bodies: group,
      statements: new Int32Array(),
      moment: -1,
    };
    asks.set(next, [readFrames(mass)]);
    return next--;
  });
  const closed: readonly IPoseProblem.IKeptFrames[] = findJoints(
    bodies,
    staging.staging.tolerance,
    next,
    findings,
    layouts,
  );
  const joints: readonly IPoseProblem.IKeptFrames[] = [
    ...closed,
    ...keepLinks(props, bodies, next - closed.length, findings),
  ];
  for (const { number, ask } of joints) asks.set(number, [ask]);
  next -= joints.length;
  const bends: readonly IPoseProblem.IBend[] = chooseBends(
    bodies,
    freedoms,
    wanted,
    next,
  );
  for (const { number, body, end } of bends) {
    const { root, joint, site, from } = bendFrames(bodies[body]!, end);
    asks.set(number, [readFrames(root, joint)]);
    asks.set(number - 1, [readFrames(site, from)]);
  }
  next -= 2 * bends.length;
  const limbs: IPoseProblem["limbs"] = prepareLimbs(
    bodies,
    [...joints.map(({ number }) => number), ...statements, ...additions].flatMap(
      (number) => asks.get(number)!,
    ),
  );
  // The sweep of a pose for everything else tells how their first joints move too.
  for (const { from, placed } of limbs.values())
    asks.set(next--, [readFrames(from, placed.b)]);
  const wished: readonly IPoseProblem.ISpeed[] = askSpeeds(
    props,
    statements,
    next,
    findings,
  );
  const speeds: readonly IPoseProblem.ISpeed[] = [
    ...wished,
    ...askBegun(props, statements, next - wished.length, findings),
  ];
  for (const { number, ask } of speeds) asks.set(number, [ask]);

  const declared: readonly number[] = ascending([
    ...statements.map((number: number): number => staging.statements[number]!.rank!),
    ...masses.map(({ rank }) => rank),
    ...(solids?.pairs ?? []).map(({ rank }) => rank),
  ]);
  const ranks: readonly IPoseProblem.IRank[] = [
    { phase: 0, rank: 0 },
    ...(ties.length > 0 ? [{ phase: 0, rank: 1 }] : []),
    ...declared.map((rank: number): IPoseProblem.IRank => ({ phase: 1, rank })),
    ...(additions.length > 0 ? [{ phase: 2, rank: 0 }] : []),
    ...(moved.some(({ keeps }) => keeps === true) ? [{ phase: 2, rank: 1 }] : []),
    ...(bends.length > 0 ? [{ phase: 3, rank: 0 }] : []),
    ...(masses.some(({ edges }) => edges.length > 0) ? [{ phase: 4, rank: 0 }] : []),
  ];
  // Extend the immutable precomputed link-mass table for any added common-mass centre frames.
  const massMap: Map<number, readonly IAutoMovieRigMass[]> = new Map(
    ground.masses ?? [],
  );
  for (const { bodies: group } of masses) {
    for (const body of group) {
      if (!massMap.has(body)) {
        const weighed = weighLinks(staging.bodies[body]!.rig);
        massMap.set(body, weighed.masses);
        findings.push(...weighed.findings);
      }
    }
  }
  return {
    props,
    ground: {
      ...ground,
      asks,
      masses: massMap,
      sweepPlan: prepareSweepPlan(ground, asks),
      paths: { unknowns: part.unknowns, bodies: new Map() },
      ...(ground.kept.size === 0 ? {} : { heldValues: new Map() }),
    },
    statements,
    ties,
    additions,
    freedoms,
    bodies,
    bodyIndex,
    ranks,
    joints,
    bends,
    limbs,
    lengths: new Map(),
    masses: centres,
    speeds,
    findings,
  };
}
