import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";

type Dimension = AutoMovieArchetypeWatch.Dimension;
type Affordance = AutoMovieArchetypeWatch.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/**
 * The winding crown standing out of one side of the case, turning about its own
 * axis.
 *
 * @param left Whether the crown stands toward `-X` instead of `+X`.
 * @returns The crown part, its knob joint and the pinch on its end.
 */
export function declareWatchCrown(left: boolean): {
  part: Node<IAutoMovieModelElement>;
  joint: Node<IAutoMovieModelJoint<Affordance>>;
  site: Node<IAutoMovieModelSite<Affordance>>;
} {
  const diameter = wornSize("crownDiameter");
  const radius = wornScale(0.5, diameter);
  const sign = left ? -1 : 1;
  const face = left ? "min" : "max";
  const reach = wornScale(sign, radius);
  return {
    part: {
      id: "crown",
      shape: {
        type: "strut",
        radius,
        from: { part: "case", align: { x: face } },
        to: { part: "case", align: { x: face }, offset: { x: reach } },
      },
      color: "#8f9399",
    },
    joint: {
      id: "crown",
      kind: "knob",
      at: {
        part: "crown",
        axes: "model",
        facing: { out: { x: sign, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      travel: 360,
      carries: ["crown"],
      rides: null,
    },
    site: {
      id: "crownPinch",
      kind: "handle",
      symmetry: "round",
      at: {
        part: "crown",
        axes: "model",
        facing: { out: { x: sign, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      grip: "precision",
      aperture: diameter,
      length: radius,
    },
  };
}
