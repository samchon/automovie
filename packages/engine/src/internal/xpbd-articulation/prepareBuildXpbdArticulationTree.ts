import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { IBuildXpbdArticulationTreePreparedEdge } from "./IBuildXpbdArticulationTreePreparedEdge";
import type { IBuildXpbdArticulationTreeVisit } from "./IBuildXpbdArticulationTreeVisit";
import { prepareBuildXpbdArticulationTreeAxes } from "./prepareBuildXpbdArticulationTreeAxes";
import { readXpbdArticulationState } from "./readXpbdArticulationState";

/**
 * A tree's states and edges, depth-first from its root so every edge follows
 * its parent's.
 */
export function prepareBuildXpbdArticulationTree(
  top: AutoMovieEngineXpbdArticulation.INode,
): () => AutoMovieEngineXpbdArticulation.ITree {
  const bodies: AutoMovieEngineXpbdBody[] = [top.body];
  const edges: IBuildXpbdArticulationTreePreparedEdge[] = [];
  const places: (number | undefined)[] = [];
  places[top.body.handle] = 0;
  const stack: IBuildXpbdArticulationTreeVisit[] = [{ node: top, state: 0 }];
  while (stack.length !== 0) {
    const visit: IBuildXpbdArticulationTreeVisit = stack.pop()!;
    for (const next of visit.node.children) {
      const child: number = bodies.length;
      bodies.push(next.body);
      places[next.body.handle] = child;
      edges.push({
        parent: visit.state,
        child,
        joint: next.edge!,
        readAxes: prepareBuildXpbdArticulationTreeAxes(next.edge!),
      });
      stack.push({ node: next, state: child });
    }
  }
  return () => {
    const origin: IAutoMovieVector3 = top.body.center;
    const states: AutoMovieEngineXpbdArticulation.IState[] = [
      readXpbdArticulationState(top.body, origin),
    ];
    const current: AutoMovieEngineXpbdArticulation.IEdge[] = [];
    for (const { parent, child, joint, readAxes } of edges) {
      states.push(readXpbdArticulationState(bodies[child]!, origin));
      current.push({ parent, child, joint, axes: readAxes(origin) });
    }
    return { origin, free: top.body.dynamic, states, edges: current, places };
  };
}
