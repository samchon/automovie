import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdSupportRows } from "../../physics/contact/AutoMovieCoreXpbdSupportRows";
import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { AutoMovieCoreXpbdWorld } from "../../physics/solver/AutoMovieCoreXpbdWorld";
import { add as addVector3 } from "../vectors/vector3/add";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { length as lengthVector3 } from "../vectors/vector3/length";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { readXpbdSupportImpulse } from "../xpbd-support/readXpbdSupportImpulse";
import { readXpbdSupportVelocity } from "../xpbd-support/readXpbdSupportVelocity";
import { solveXpbdSupportCascade } from "../xpbd-support/solveXpbdSupportCascade";
import type { ISolveXpbdArticulationTaskActuator } from "./ISolveXpbdArticulationTaskActuator";
import type { ISolveXpbdArticulationTaskHeld } from "./ISolveXpbdArticulationTaskHeld";
import type { ISolveXpbdArticulationTaskPatch } from "./ISolveXpbdArticulationTaskPatch";
import type { ISolveXpbdArticulationTaskRow } from "./ISolveXpbdArticulationTaskRow";
import type { ISolveXpbdArticulationTaskSet } from "./ISolveXpbdArticulationTaskSet";
import { combineXpbdArticulationContactResponse } from "./combineXpbdArticulationContactResponse";
import { membershipSolveXpbdArticulationTask } from "./membershipSolveXpbdArticulationTask";
import { prepareSolveXpbdArticulationTaskChain } from "./prepareSolveXpbdArticulationTaskChain";
import type { prepareXpbdArticulationPropagation } from "./prepareXpbdArticulationPropagation";
import { prepareXpbdSupportObjectiveRow } from "./prepareXpbdSupportObjectiveRow";
import { prepareXpbdSupportRoom } from "./prepareXpbdSupportRoom";

/*
 * One articulated tree's support task (`solveXpbdArticulationContacts`): the
 * cascade over its support rows and actuated axes, and the actuated chain
 * between a body and the tree's root.
 */

/**
 * The supports and the motors solved with the root's task, the whole-body
 * contact-wrench quadratic program of humanoid control (Herzog, Rotella,
 * Mason, Grimminger, Schaal and Righetti 2016, "Momentum control with
 * hierarchical inverse dynamics on a torque-controlled humanoid", eqs. 1 to
 * 4; Wensing and Orin 2013, "Generation of dynamic humanoid behaviors through
 * task-space control with conic optimization"), restricted to the root task
 * and solved in factored form: the operational-space responses come from unit
 * test impulses through the articulated-body factor, as Lilly and Orin's
 * direct use of the articulated-body algorithm and Mirtich 1996 compute them
 * (Wensing, Featherstone and Orin 2012 survey the family), not from the
 * joint-space mass matrix.
 *
 * The unknowns are the support rows' impulses and one joint impulse per
 * actuated axis between a pressed support, or a stance body the task names,
 * and the root, each within its motor's cap on either direction. The support
 * chains' own motor impulses leave the base response; what their PDs ask
 * becomes motion instead, each axis's rate after the substep at its servo's
 * speed, with the root's spin at the task's when it asks one. A bounded
 * group's patches give at most its force over the substep. The cascade first
 * brings the ground reaction, the contact passes' impulses plus the rows', as
 * near the task's wrench over the substep as the contacts, cones, caps and
 * bounds allow, then brings the motion as near its targets as it can without
 * giving any of that up (`solveXpbdSupportCascade`).
 * @returns The response with the impulses to record, or null when the cascade
 * has no feasible point.
 */
export function prepareSolveXpbdArticulationTask(
  h: number,
): (
  tree: AutoMovieCoreXpbdArticulation.ITree,
  factored: AutoMovieCoreXpbdArticulation.IFactor,
  base: AutoMovieCoreXpbdArticulation.IResponse,
  set: ISolveXpbdArticulationTaskSet,
  task: AutoMovieCoreXpbdWorld.IRootTask,
  warm: AutoMovieCoreXpbdSupportRows.IWarm,
  propagate: ReturnType<typeof prepareXpbdArticulationPropagation>,
) => ISolveXpbdArticulationTaskHeld | null {
  const chain: ReturnType<typeof prepareSolveXpbdArticulationTaskChain> = prepareSolveXpbdArticulationTaskChain(
    h,
  );
  const room: ReturnType<typeof prepareXpbdSupportRoom> =
    prepareXpbdSupportRoom(h);
  return (tree, factored, base, set, task, warm, propagate) => {
    const actuators: ISolveXpbdArticulationTaskActuator[] = chain(
      tree,
      set,
      task.stance ?? [],
    );
    const responses: AutoMovieCoreXpbdArticulation.IResponse[] = [
      ...set.rows.map(
        (
          row: ISolveXpbdArticulationTaskRow,
        ): AutoMovieCoreXpbdArticulation.IResponse =>
          propagate({
            state: row.state,
            impulse: readXpbdSupportImpulse(row),
          }),
      ),
      ...actuators.map(
        (
          actuator: ISolveXpbdArticulationTaskActuator,
        ): AutoMovieCoreXpbdArticulation.IResponse =>
          propagate(undefined, {
            edge: actuator.edge,
            axis: actuator.axis,
            impulse: 1,
          }),
      ),
    ];
    // The support chains' own motor impulses leave the base response and
    // become the program's unknowns, tracked as its posture objective.
    const drive: number[] = actuators.map(
      (actuator: ISolveXpbdArticulationTaskActuator): number =>
        factored.edges[actuator.edge]!.impulse[actuator.axis]!,
    );
    const free: AutoMovieCoreXpbdArticulation.IResponse =
      combineXpbdArticulationContactResponse(
        base,
        responses.slice(set.rows.length),
        drive.map((value: number): number => -value),
        { rows: [], patches: [] },
      ).response;
    const k: number[][] = set.rows.map(
      (row: ISolveXpbdArticulationTaskRow): number[] =>
        responses.map(
          (response: AutoMovieCoreXpbdArticulation.IResponse): number =>
            readXpbdSupportVelocity(row, response),
        ),
    );
    const u: number[] = set.rows.map(
      (row: ISolveXpbdArticulationTaskRow): number =>
        readXpbdSupportVelocity(row, free),
    );
    // The ground reaction's rows: force, then moment about the task's
    // origin over the longest lever, so both read in newton seconds.
    const levers: IAutoMovieVector3[] = set.rows.map(
      (row: ISolveXpbdArticulationTaskRow): IAutoMovieVector3 =>
        subtractVector3(addVector3(row.point, tree.origin), task.origin),
    );
    const length: number = Math.max(
      Number.EPSILON,
      ...levers.map((lever: IAutoMovieVector3): number =>
        lengthVector3(lever),
      ),
    );
    const perLength: number = 1 / length;
    function wrench(
      row: ISolveXpbdArticulationTaskRow,
      lever: IAutoMovieVector3,
    ): number[] {
      if (row.moment === true)
        return [
          0,
          0,
          0,
          row.direction.x / length,
          row.direction.y / length,
          row.direction.z / length,
        ];
      const force: IAutoMovieVector3 = row.direction;
      const moment: IAutoMovieVector3 = scaleVector3(
        crossVector3(lever, row.direction),
        perLength,
      );
      return [force.x, force.y, force.z, moment.x, moment.y, moment.z];
    }
    // With IHMC's objective, the rows are its tasks instead (`objective`):
    // the force, the yaw moment about the centre of mass when selected, and
    // the moment about the desired centre of pressure over its body's rows.
    const objective: AutoMovieCoreXpbdWorld.IObjective | undefined =
      task.objective;
    const objectiveRow = objective === undefined
      ? undefined
      : prepareXpbdSupportObjectiveRow(objective);
    const pressureMembers: boolean[] | undefined =
      objective?.pressure?.bodies === undefined
        ? undefined
        : membershipSolveXpbdArticulationTask(tree, objective.pressure.bodies);
    const width: number = objective
      ? 3 + (objective.yaw ? 1 : 0) + (objective.pressure ? 2 : 0)
      : 6;
    const columns: number[][] = responses.map(
      (_: AutoMovieCoreXpbdArticulation.IResponse, s: number): number[] =>
        s >= set.rows.length
          ? new Array<number>(width).fill(0)
          : objectiveRow
            ? objectiveRow(
                set.rows[s]!,
                addVector3(set.rows[s]!.point, tree.origin),
                pressureMembers === undefined ||
                  pressureMembers[set.rows[s]!.state] === true,
              )
            : wrench(set.rows[s]!, levers[s]!),
    );
    // The contact passes already gave each pressed point its normal impulse
    // and each patch its friction; the task asks the total.
    const givenAt: number[] = set.rows.map((row) =>
      row.lower === undefined ? 0 : -row.lower,
    );
    for (const patch of set.patches) {
      const [first, second] = patch.tangents;
      if (first !== undefined && set.rows[first]!.lower === undefined)
        givenAt[first]! += patch.prior.first;
      if (
        second !== undefined &&
        second !== first &&
        set.rows[second]!.lower === undefined
      )
        givenAt[second]! += patch.prior.second;
    }
    let prior: number[] = new Array<number>(width).fill(0);
    givenAt.forEach((given, r) => {
      prior = prior.map(
        (value: number, m: number): number => value + given * columns[r]![m]!,
      );
    });
    // IHMC's tasks ask the force, a yaw moment of zero and a moment of zero
    // about the desired centre of pressure, each weighted by its command.
    const target: number[] = (
      objective
        ? [
            task.force.x * h,
            task.force.y * h,
            task.force.z * h,
            ...(objective.yaw ? [0] : []),
            ...(objective.pressure ? [0, 0] : []),
          ]
        : [
            task.force.x * h,
            task.force.y * h,
            task.force.z * h,
            (task.torque.x * h) / length,
            (task.torque.y * h) / length,
            (task.torque.z * h) / length,
          ]
    ).map((value: number, m: number): number => value - prior[m]!);
    const weights: number[] | undefined = objective
      ? [
          objective.force.x,
          objective.force.y,
          objective.force.z,
          ...(objective.yaw ? [objective.yaw.weight] : []),
          ...(objective.pressure
            ? [objective.pressure.weight, objective.pressure.weight]
            : []),
        ]
      : undefined;
    // A bounded group's normal rows add at most the room its bound leaves
    // (`room`).
    const bounds: AutoMovieCoreXpbdSupportRows.IBound[] = (
      task.bounds ?? []
    ).map(
      (
        bound: AutoMovieCoreXpbdWorld.IBound,
      ): AutoMovieCoreXpbdSupportRows.IBound => {
        const members: boolean[] = membershipSolveXpbdArticulationTask(tree, bound.bodies);
        const patches: ISolveXpbdArticulationTaskPatch[] = set.patches.filter(
          (patch: ISolveXpbdArticulationTaskPatch): boolean =>
            members[set.rows[patch.normals[0]!]!.state] === true,
        );
        return {
          rows: patches.flatMap((
            patch: ISolveXpbdArticulationTaskPatch,
          ): number[] => patch.normals),
          impulse: room({
            force: bound.force,
            given: patches.reduce(
              (sum: number, patch: ISolveXpbdArticulationTaskPatch): number => sum + patch.normal,
              0,
            ),
          }),
        };
      },
    );
    // The posture as motion: each support-chain axis's rate after the step
    // should be what its servo asks, and the root's spin what the task asks.
    const motion: AutoMovieCoreXpbdSupportRows.IMotion[] = [
      ...actuators.map(
        (
          actuator: ISolveXpbdArticulationTaskActuator,
        ): AutoMovieCoreXpbdSupportRows.IMotion => {
          const axis: AutoMovieCoreXpbdArticulation.IAxis =
            tree.edges[actuator.edge]!.axes[actuator.axis]!;
          return {
            weights: responses.map(
              (response: AutoMovieCoreXpbdArticulation.IResponse): number =>
                response.rates[actuator.edge]![actuator.axis]!,
            ),
            value:
              (axis.motor!.target ?? axis.motor!.speed) -
              axis.present -
              free.rates[actuator.edge]![actuator.axis]!,
          };
        },
      ),
      ...(task.spin === undefined
        ? []
        : (["x", "y", "z"] as const).map(
            (
              name: "x" | "y" | "z",
              m: number,
            ): AutoMovieCoreXpbdSupportRows.IMotion => ({
              weights: responses.map(
                (response: AutoMovieCoreXpbdArticulation.IResponse): number =>
                  response.change[0]![m]!,
              ),
              value:
                task.spin![name] -
                tree.states[0]!.body.angularVelocity[name] -
                free.change[0]![m]!,
            }),
          )),
    ];
    const x: number[] | null = solveXpbdSupportCascade({
      k,
      u,
      columns,
      target,
      ...(weights ? { weights } : {}),
      set,
      actuators,
      motion,
      bounds: bounds.filter(
        (bound: AutoMovieCoreXpbdSupportRows.IBound): boolean =>
          bound.rows.length > 0,
      ),
      warm,
    });
    if (x === null) return null;
    return combineXpbdArticulationContactResponse(free, responses, x, set);
  };
}
