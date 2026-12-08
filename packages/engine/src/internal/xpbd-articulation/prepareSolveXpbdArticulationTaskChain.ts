import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { prepareXpbdJointMotorCap } from "../xpbd-joint/prepareXpbdJointMotorCap";
import type { ISolveXpbdArticulationTaskActuator } from "./ISolveXpbdArticulationTaskActuator";
import type { ISolveXpbdArticulationTaskRow } from "./ISolveXpbdArticulationTaskRow";
import type { ISolveXpbdArticulationTaskSet } from "./ISolveXpbdArticulationTaskSet";

/**
 * The actuated axes on the chains from the pressed supports, and from the
 * task's stance bodies whether or not they press, to the root.
 */
export function prepareSolveXpbdArticulationTaskChain(
  h: number,
): (
  tree: AutoMovieEngineXpbdArticulation.ITree,
  set: ISolveXpbdArticulationTaskSet,
  stance: readonly AutoMovieEngineXpbdBody[],
) => ISolveXpbdArticulationTaskActuator[] {
  const cap: (
    motor: AutoMovieEngineXpbdJoint.IMotor,
    impulse: number,
  ) => number = prepareXpbdJointMotorCap(h);
  return (tree, set, stance) => {
    const starts: number[] = [
      ...set.rows.map((row: ISolveXpbdArticulationTaskRow): number => row.state),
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
      ({ axes }: AutoMovieEngineXpbdArticulation.IEdge, edge: number): ISolveXpbdArticulationTaskActuator[] =>
        carried[edge] !== true ? [] : axes.flatMap(
          (
            axis: AutoMovieEngineXpbdArticulation.IAxis,
            index: number,
          ): ISolveXpbdArticulationTaskActuator[] =>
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
