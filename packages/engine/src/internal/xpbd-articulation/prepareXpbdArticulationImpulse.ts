import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { applyXpbdArticulationVelocityChange } from "./applyXpbdArticulationVelocityChange";
import { prepareXpbdArticulationFactor } from "./prepareXpbdArticulationFactor";
import { prepareXpbdArticulationPropagation } from "./prepareXpbdArticulationPropagation";
import { readXpbdArticulationState } from "./readXpbdArticulationState";
import { readXpbdSpatialImpulse } from "./readXpbdSpatialImpulse";

/**
 * Apply a linear impulse at a point of a body through its whole articulation:
 * the impulse form of the articulated-body algorithm (Featherstone 2008,
 * section 7.5; Mirtich 1996, "Impulse-based dynamic simulation of rigid body
 * systems", chapter 4) gives every body of the body's tree the velocity
 * change that keeps each attachment's anchors together and moves each joint
 * only along its free axes, so a blow on the chest moves the body it is
 * attached to at once, as the joints' impulses carry it, where an impulse on
 * the chest alone sets it moving away from its limbs and leaves the joints'
 * position pass to drag them after it. A body no joint attaches is its own
 * tree, and the change is the rigid body's own.
 * Parameter forestAt: The world's current forest.
 * Returns: The blow of a struck body, the world point it acts at, metres, and
 * its world linear impulse, newton seconds. It throws when the struck body's
 * tree has a singular inertia.
 */
export function prepareXpbdArticulationImpulse(
  forestAt: () => AutoMovieEngineXpbdArticulation.IForest,
): (
  body: AutoMovieEngineXpbdBody,
  point: IAutoMovieVector3,
  impulse: IAutoMovieVector3,
) => void {
  // An instant's impulse: no motor's damping acts over it.
  const factor: ReturnType<
    typeof prepareXpbdArticulationFactor
  > = prepareXpbdArticulationFactor(0);
  return (body, point, impulse) => {
    if (!body.dynamic) return;
    const kept: AutoMovieEngineXpbdArticulation.IForest = forestAt();
    const top: AutoMovieEngineXpbdArticulation.INode | undefined = kept.rootsByHandle[body.handle];
    const tree: AutoMovieEngineXpbdArticulation.ITree =
      top === undefined ? singleton(body) : top.readTree!();
    const factored: AutoMovieEngineXpbdArticulation.IFactor | null =
      factor(tree);
    if (factored === null)
      throw new Error("A struck articulation has a singular inertia");
    applyXpbdArticulationVelocityChange(
      tree,
      prepareXpbdArticulationPropagation(tree, factored, false)({
        state: tree.places[body.handle]!,
        impulse: readXpbdSpatialImpulse(
          AutoMovieEngineVector3.subtract(point, tree.origin),
          impulse,
        ),
      }),
    );
  };
}

function singleton(
  body: AutoMovieEngineXpbdBody,
): AutoMovieEngineXpbdArticulation.ITree {
  const origin: IAutoMovieVector3 = body.center;
  const places: (number | undefined)[] = [];
  places[body.handle] = 0;
  return {
    origin,
    free: body.dynamic,
    states: [readXpbdArticulationState(body, origin)],
    edges: [],
    places,
  };
}
