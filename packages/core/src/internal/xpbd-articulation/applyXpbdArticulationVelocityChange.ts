import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { add as addVector3 } from "../vectors/vector3/add";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { readXpbdArticulationPointChange } from "./readXpbdArticulationPointChange";

/**
 * Add a propagation's velocity changes to every dynamic body of its tree.
 */
export function applyXpbdArticulationVelocityChange(
  tree: AutoMovieCoreXpbdArticulation.ITree,
  response: AutoMovieCoreXpbdArticulation.IResponse,
): void {
  tree.states.forEach(
    (state: AutoMovieCoreXpbdArticulation.IState, i: number): void => {
      const body: AutoMovieCoreXpbdBody = state.body;
      if (!body.dynamic) return;
      const change: number[] = response.change[i]!;
      body.angularVelocity = addVector3(
        body.angularVelocity,
        {
          x: change[0]!,
          y: change[1]!,
          z: change[2]!,
        },
      );
      body.velocity = addVector3(
        body.velocity,
        readXpbdArticulationPointChange(
          change,
          subtractVector3(body.center, tree.origin),
        ),
      );
    },
  );
}
