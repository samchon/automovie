import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanDuck, IAutoMovieRigidTransform, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import { AutoMovieMotionHumanDuck } from "../../authoring/AutoMovieMotionHumanDuck";
import { prepareClearance } from "./prepareClearance";
import { deepestDrop } from "./deepestDrop";
import { CONTACT } from "./CONTACT";
import { above } from "./above";

/**
 * Finds how much one posture must duck under an edge: the bow's share and
 * the hips' drop.
 */
export function duckPrepareDepth(
  body: IAutoMovieMotionHumanBody,
  props: Pick<IAutoMovieMotionHumanDuck.IDepth, "posture" | "margin">,
): (edge: IAutoMovieRigidTransform) => IAutoMovieMotionHumanDuck.IDuck {
  const bowed: (share: number) => IAutoMovieMotionHumanPosture =
    AutoMovieMotionHumanDuck.prepareBowed(props.posture);
  const clearance: (
    posture: IAutoMovieMotionHumanPosture,
  ) => (edge: IAutoMovieRigidTransform) => number = prepareClearance(body);
  const standing: (edge: IAutoMovieRigidTransform) => number = clearance(
    bowed(0),
  );
  const folded: (edge: IAutoMovieRigidTransform) => number = clearance(
    bowed(1),
  );
  const deepest: number = deepestDrop(body);
  return (edge: IAutoMovieRigidTransform): IAutoMovieMotionHumanDuck.IDuck => {
    const upright: number = standing(edge);
    if (upright >= props.margin) return { share: 0, drop: 0 };
    const full: number = folded(edge);
    if (full >= props.margin) {
      // The share at which the crown moves the contact tolerance.
      const resolution: number = CONTACT / Math.max(full - upright, CONTACT);
      const share: number = AutoMovieEngineMath.bracketedBisection(
        (s: number): boolean => clearance(bowed(s))(edge) < props.margin,
        0,
        1,
        resolution,
      );
      return { share, drop: 0 };
    }
    const drop: number = props.margin - full;
    if (drop > deepest) {
      // The edge's height along its up; it passes once raised by the excess.
      const height: number = AutoMovieEngineVector3.dot(
        edge.position,
        above(edge),
      );
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "edge",
        value: height,
        feasible: {
          kind: "range",
          minimum: height + drop - deepest,
          maximum: Infinity,
          unit: "m",
        },
        reason: `the head stays ${((drop - deepest) * 1000).toFixed(0)} mm too high under the edge with the spine, the neck and the head bowed fully and the hips at the deepest crouch the legs allow`,
        fix: "raise the edge to the feasible height, or pass beside it",
      });
    }
    return { share: 1, drop };
  };
}
