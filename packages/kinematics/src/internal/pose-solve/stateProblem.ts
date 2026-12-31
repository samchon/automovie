import type {
  IAutoMovieResolvedFrameDerived,
  IAutoMovieRigMass,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { liveBodiesOfFrame } from "../frame-owners/liveBodiesOfFrame";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import { createGroundReuse } from "../statement-measuring/createGroundReuse";
import type { IGroundReuse } from "../statement-measuring/IGroundReuse";
import { prepareGround } from "../statement-measuring/prepareGround";
import { prepareSweepPlan } from "../statement-measuring/prepareSweepPlan";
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
 * What cannot be stated is left out, and the problem tells it beside its answer. A mass that had
 * to be assumed is told at its body in the staging, once for each body.
 */
export function stateProblem(
  question: AutoMovieKinematicsPoseSolve.IProps,
  layout?: typeof preparePoseRig,
  reuse: IGroundReuse = createGroundReuse(),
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
  const ground = prepareGround(props, [...statements, ...ties, ...additions], "solve", reuse);
  const assumed: Set<StagedFinding> = new Set();
  const weighBody = (body: number): readonly IAutoMovieRigMass[] => {
    const weighed = reuse.weigh(staging.bodies[body]!.rig);
    for (const finding of weighed.findings) {
      assumed.add(finding);
      findings.push({ ...finding, segments: ["bodies", body] });
    }
    return weighed.masses;
  };
  // The ground names a link by its number in its rig, which the staging has no place for.
  for (const body of ground.masses?.keys() ?? []) weighBody(body);
  findings.push(...ground.findings.filter((finding) => !assumed.has(finding)));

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
    reuse.questions,
  );
  const speeds: readonly IPoseProblem.ISpeed[] = [
    ...wished,
    ...askBegun(props, statements, next - wished.length, findings, reuse.questions?.holds),
  ];
  for (const { number, ask } of speeds) asks.set(number, [ask]);

  const declared: readonly number[] = ascending([
    ...statements.map((number: number): number => staging.statements[number]!.rank!),
    ...masses.map(({ rank }) => rank),
    ...(solids?.pairs ?? []).map(({ rank }) => rank),
  ]);
  const patches = pairedPatches(props, statements, asks);
  const ranks: readonly IPoseProblem.IRank[] = [
    { phase: 0, rank: 0 },
    ...(ties.length > 0 ? [{ phase: 0, rank: 1 }] : []),
    ...declared.map((rank: number): IPoseProblem.IRank => ({ phase: 1, rank })),
    ...(additions.length > 0 ? [{ phase: 2, rank: 0 }] : []),
    ...(moved.some(({ keeps }) => keeps === true) ? [{ phase: 2, rank: 1 }] : []),
    ...(patches ? [{ phase: 2, rank: 2 }] : []),
    ...(bends.length > 0 ? [{ phase: 3, rank: 0 }] : []),
    ...(masses.some(({ edges }) => edges.length > 0) ? [{ phase: 4, rank: 0 }] : []),
  ];
  // Extend the immutable precomputed link-mass table for any added common-mass centre frames.
  const massMap: Map<number, readonly IAutoMovieRigMass[]> = new Map(
    ground.masses ?? [],
  );
  for (const { bodies: group } of masses) {
    for (const body of group)
      if (!massMap.has(body)) massMap.set(body, weighBody(body));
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
    ...(patches && { patches }),
    joints,
    bends,
    limbs,
    lengths: new Map(),
    masses: centres,
    speeds,
    findings,
  };
}

/**
 * Patches pinned on separate branches of a body for the same hold can share
 * the load across their faces. Prefer that over balancing on their edges.
 * A branch on its own can roll through a step. A sliding or turning support
 * and patches released at different moments get no such preference.
 * Several pins on one branch already set its direction between them.
 * Giving its faces separate tilt goals would resist a shift of weight.
 */
function pairedPatches(
  { staging, seconds, second }: AutoMovieKinematicsPoseSolve.IProps,
  statements: readonly number[],
  asks: ReadonlyMap<number, readonly StatementAsk[]>,
): ReadonlySet<number> | undefined {
  if (statements.length < 2) return undefined;
  const groups = new Map<string, { readonly branches: Set<number>; readonly pins: number[] }>();
  for (const number of statements) {
    const { statement, from, to, cuts } = staging.statements[number]!;
    if (statement.type !== "relation" || from === to || cuts.length) continue;
    for (const ask of asks.get(number)!) {
      if (ask.type !== "hold" || ask.surfaces !== null ||
        ask.b.type !== "fixed" || ask.b.body < 0 || ask.b.link <= 0 || ask.b.site < 0)
        continue;
      const { body, link, site } = ask.b;
      const { rig } = staging.bodies[body]!;
      if (rig.rig.sites?.[site]?.surface.type !== "patch" ||
        !ask.directions.slice(0, 3).every((one) => one?.type === "range" && one.least === 0 && one.most === 0) ||
        !ask.directions.some((one, axis) => (axis === 3 || axis === 5) &&
          one?.type === "range" && one.most > 0 && one.least === -one.most && one.most < Infinity) ||
        liveBodiesOfFrame(ask.a, seconds, second).length)
        continue;
      let branch = link;
      while (rig.links[branch]!.parent > 0) branch = rig.links[branch]!.parent;
      // The pose can be read on a local clock where distinct moments both
      // have second zero. Group by their declared identities.
      const key = `${body}/${from}/${to}`;
      const group = groups.get(key);
      if (!group) groups.set(key, { branches: new Set([branch]), pins: [number] });
      else {
        group.branches.add(branch);
        group.pins.push(number);
      }
    }
  }
  let pairs: Set<number> | undefined;
  for (const { branches, pins } of groups.values())
    if (branches.size > 1 && branches.size === pins.length) {
      pairs ??= new Set();
      for (const pin of pins) pairs.add(pin);
    }
  return pairs;
}
