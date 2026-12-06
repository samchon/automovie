import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdArticulationPointChange } from "./readXpbdArticulationPointChange";
import { add as addVector3 } from "../vectors/vector3/add";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

/**
 * Add a propagation's velocity changes to every dynamic body of its tree.
 */
export function applyXpbdArticulationVelocityChange(
  tree: AutoMovieEngineXpbdArticulation.ITree,
  response: AutoMovieEngineXpbdArticulation.IResponse,
): void {
  tree.states.forEach(
    (state: AutoMovieEngineXpbdArticulation.IState, i: number): void => {
      const body: AutoMovieEngineXpbdBody = state.body;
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
