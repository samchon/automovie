import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdArticulation } from "../AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdJoint } from "../AutoMovieEngineXpbdJoint";
import { readXpbdSupportImpulse } from "../../internal/xpbd-support/readXpbdSupportImpulse";
import { readXpbdSupportVelocity } from "../../internal/xpbd-support/readXpbdSupportVelocity";
import type { AutoMovieEngineXpbdSupportRows } from "../AutoMovieEngineXpbdSupportRows";
import type { AutoMovieEngineXpbdWorld } from "../AutoMovieEngineXpbdWorld";
import { combineXpbdArticulationContactResponse } from "../../internal/xpbd-articulation/combineXpbdArticulationContactResponse";
import { prepareXpbdSupportObjectiveRow } from "../../internal/xpbd-articulation/prepareXpbdSupportObjectiveRow";
import { prepareXpbdSupportRoom } from "../../internal/xpbd-articulation/prepareXpbdSupportRoom";
import type { prepareXpbdArticulationPropagation } from "../../internal/xpbd-articulation/prepareXpbdArticulationPropagation";
import { solveXpbdSupportCascade } from "../../internal/xpbd-support/solveXpbdSupportCascade";

/*
 * One articulated tree's support task (`solveXpbdArticulationContacts`): the
 * cascade over its support rows and actuated axes, and the actuated chain
 * between a body and the tree's root.
 */
export namespace solveXpbdArticulationTask {
  /*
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
   * Returns: The response with the impulses to record, or null when the cascade
   * has no feasible point.
   */
  export function prepareSolveTask(
    h: number,
  ): (
    tree: AutoMovieEngineXpbdArticulation.ITree,
    factored: AutoMovieEngineXpbdArticulation.IFactor,
    base: AutoMovieEngineXpbdArticulation.IResponse,
    set: ISet,
    task: AutoMovieEngineXpbdWorld.IRootTask,
    warm: AutoMovieEngineXpbdSupportRows.IWarm,
    propagate: ReturnType<typeof prepareXpbdArticulationPropagation>,
  ) => IHeld | null {
    const chain: ReturnType<typeof prepareChain> = prepareChain(h);
    const room: ReturnType<typeof prepareXpbdSupportRoom> =
      prepareXpbdSupportRoom(h);
    return (tree, factored, base, set, task, warm, propagate) => {
      const actuators: IActuator[] = chain(tree, set, task.stance ?? []);
      const responses: AutoMovieEngineXpbdArticulation.IResponse[] = [
        ...set.rows.map(
          (row: IRow): AutoMovieEngineXpbdArticulation.IResponse =>
            propagate({
              state: row.state,
              impulse: readXpbdSupportImpulse(row),
            }),
        ),
        ...actuators.map(
          (actuator: IActuator): AutoMovieEngineXpbdArticulation.IResponse =>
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
        (actuator: IActuator): number =>
          factored.edges[actuator.edge]!.impulse[actuator.axis]!,
      );
      const free: AutoMovieEngineXpbdArticulation.IResponse =
        combineXpbdArticulationContactResponse(
          base,
          responses.slice(set.rows.length),
          drive.map((value: number): number => -value),
          { rows: [], patches: [] },
        ).response;
      const k: number[][] = set.rows.map((row: IRow): number[] =>
        responses.map(
          (response: AutoMovieEngineXpbdArticulation.IResponse): number =>
            readXpbdSupportVelocity(row, response),
        ),
      );
      const u: number[] = set.rows.map((row: IRow): number =>
        readXpbdSupportVelocity(row, free),
      );
      // The ground reaction's rows: force, then moment about the task's
      // origin over the longest lever, so both read in newton seconds.
      const levers: IAutoMovieVector3[] = set.rows.map(
        (row: IRow): IAutoMovieVector3 =>
          AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.add(row.point, tree.origin),
            task.origin,
          ),
      );
      const length: number = Math.max(
        Number.EPSILON,
        ...levers.map((lever: IAutoMovieVector3): number =>
          AutoMovieEngineVector3.length(lever),
        ),
      );
      const perLength: number = 1 / length;
      function wrench(row: IRow, lever: IAutoMovieVector3): number[] {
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
        const moment: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.cross(lever, row.direction),
          perLength,
        );
        return [force.x, force.y, force.z, moment.x, moment.y, moment.z];
      }
      // With IHMC's objective, the rows are its tasks instead (`objective`):
      // the force, the yaw moment about the centre of mass when selected, and
      // the moment about the desired centre of pressure over its body's rows.
      const objective: AutoMovieEngineXpbdWorld.IObjective | undefined =
        task.objective;
      const objectiveRow = objective === undefined
        ? undefined
        : prepareXpbdSupportObjectiveRow(objective);
      const pressureMembers: boolean[] | undefined =
        objective?.pressure?.bodies === undefined
          ? undefined
          : membership(tree, objective.pressure.bodies);
      const width: number = objective
        ? 3 + (objective.yaw ? 1 : 0) + (objective.pressure ? 2 : 0)
        : 6;
      const columns: number[][] = responses.map(
        (_: AutoMovieEngineXpbdArticulation.IResponse, s: number): number[] =>
          s >= set.rows.length
            ? new Array<number>(width).fill(0)
            : objectiveRow
              ? objectiveRow(
                  set.rows[s]!,
                  AutoMovieEngineVector3.add(set.rows[s]!.point, tree.origin),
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
      const bounds: AutoMovieEngineXpbdSupportRows.IBound[] = (
        task.bounds ?? []
      ).map(
        (
          bound: AutoMovieEngineXpbdWorld.IBound,
        ): AutoMovieEngineXpbdSupportRows.IBound => {
          const members: boolean[] = membership(tree, bound.bodies);
          const patches: IPatch[] = set.patches.filter(
            (patch: IPatch): boolean =>
              members[set.rows[patch.normals[0]!]!.state] === true,
          );
          return {
            rows: patches.flatMap((patch: IPatch): number[] => patch.normals),
            impulse: room({
              force: bound.force,
              given: patches.reduce(
                (sum: number, patch: IPatch): number => sum + patch.normal,
                0,
              ),
            }),
          };
        },
      );
      // The posture as motion: each support-chain axis's rate after the step
      // should be what its servo asks, and the root's spin what the task asks.
      const motion: AutoMovieEngineXpbdSupportRows.IMotion[] = [
        ...actuators.map(
          (actuator: IActuator): AutoMovieEngineXpbdSupportRows.IMotion => {
            const axis: AutoMovieEngineXpbdArticulation.IAxis =
              tree.edges[actuator.edge]!.axes[actuator.axis]!;
            return {
              weights: responses.map(
                (response: AutoMovieEngineXpbdArticulation.IResponse): number =>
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
              ): AutoMovieEngineXpbdSupportRows.IMotion => ({
                weights: responses.map(
                  (response: AutoMovieEngineXpbdArticulation.IResponse): number =>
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
          (bound: AutoMovieEngineXpbdSupportRows.IBound): boolean =>
            bound.rows.length > 0,
        ),
        warm,
      });
      if (x === null) return null;
      return combineXpbdArticulationContactResponse(
        free,
        responses,
        x,
        set,
      );
    };
  }

  function membership(
    tree: AutoMovieEngineXpbdArticulation.ITree,
    bodies: readonly AutoMovieEngineXpbdBody[],
  ): boolean[] {
    const states: boolean[] = [];
    for (const body of bodies) {
      const state: number | undefined = tree.places[body.handle];
      if (state !== undefined && tree.states[state]!.body === body)
        states[state] = true;
    }
    return states;
  }

  /*
   * The actuated axes on the chains from the pressed supports, and from the
   * task's stance bodies whether or not they press, to the root.
   */
  function prepareChain(
    h: number,
  ): (
    tree: AutoMovieEngineXpbdArticulation.ITree,
    set: ISet,
    stance: readonly AutoMovieEngineXpbdBody[],
  ) => IActuator[] {
    const cap: (
      motor: AutoMovieEngineXpbdJoint.IMotor,
      impulse: number,
    ) => number = AutoMovieEngineXpbdJoint.prepareCap(h);
    return (tree, set, stance) => {
      const starts: number[] = [
        ...set.rows.map((row: IRow): number => row.state),
        ...stance
          .map(
            (body: AutoMovieEngineXpbdBody): number =>
              tree.places[body.handle] ?? -1,
          )
          .filter((state: number): boolean => state >= 0),
      ];
      // The joint into a body stands one place before it.
      const carried: boolean[] = tree.edges.map((): boolean => false);
      for (const start of starts)
        for (
          let edge: number = start - 1;
          edge >= 0 && carried[edge] !== true;
          edge = tree.edges[edge]!.parent - 1
        )
          carried[edge] = true;
      return tree.edges.flatMap(
        ({ axes }: AutoMovieEngineXpbdArticulation.IEdge, edge: number): IActuator[] =>
          carried[edge] !== true ? [] : axes.flatMap(
            (
              axis: AutoMovieEngineXpbdArticulation.IAxis,
              index: number,
            ): IActuator[] =>
              axis.motor === undefined
                ? []
                : [
                    {
                      edge,
                      axis: index,
                      cap: cap(axis.motor, 1),
                      reverse: cap(axis.motor, -1),
                    },
                  ],
          ),
        );
    };
  }
}

/*
 * A support row.
 */
type IRow = AutoMovieEngineXpbdArticulation.IRow;

/*
 * A support patch.
 */
type IPatch = AutoMovieEngineXpbdArticulation.IPatch;

/*
 * A tree's support rows and patches.
 */
type ISet = AutoMovieEngineXpbdArticulation.ISet;

/*
 * An actuated axis.
 */
type IActuator = AutoMovieEngineXpbdArticulation.IActuator;

/*
 * A held solution.
 */
type IHeld = AutoMovieEngineXpbdArticulation.IHeld;
