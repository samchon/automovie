import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdArticulationPointChange } from "./readXpbdArticulationPointChange";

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
      body.angularVelocity = AutoMovieEngineVector3.add(
        body.angularVelocity,
        {
          x: change[0]!,
          y: change[1]!,
          z: change[2]!,
        },
      );
      body.velocity = AutoMovieEngineVector3.add(
        body.velocity,
        readXpbdArticulationPointChange(
          change,
          AutoMovieEngineVector3.subtract(body.center, tree.origin),
        ),
      );
    },
  );
}
