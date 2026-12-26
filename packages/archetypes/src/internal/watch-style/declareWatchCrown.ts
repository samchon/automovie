import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

/**
 * The winding crown standing out of the middle of one side of the case, turning
 * about its own axis without limit.
 *
 * @param left Whether the crown stands at 9 o'clock, toward `-X`, instead of 3
 *   o'clock.
 * @param color The crown's color.
 * @returns The crown part, its knob joint and the pinch round it.
 */
export function declareWatchCrown(left: boolean, color: string): {
  part: Node<IAutoMovieModelElement>;
  joint: Node<IAutoMovieModelJoint<Affordance>>;
  site: Node<IAutoMovieModelSite<Affordance>>;
} {
  const diameter = quantity("crownDiameter");
  const reach = quantity("crownReach");
  const sign = left ? -1 : 1;
  const face = left ? "min" : "max";
  const facing = {
    out: { x: sign, y: 0, z: 0 },
    along: { x: 0, y: 0, z: 1 },
  };
  return {
    part: {
      id: "crown",
      shape: {
        type: "strut",
        radius: scaled(0.5, diameter),
        from: { part: "case", align: { x: face } },
        to: {
          part: "case",
          align: { x: face },
          offset: { x: scaled(sign, reach) },
        },
      },
      color,
      // Steel dulled by its fine knurl. Estimated.
      roughness: 0.4,
      surface: "steel",
    },
    joint: {
      id: "crown",
      kind: "hinge",
      label: "knob",
      endless: true,
      at: { part: "crown", axes: "model", facing },
      carries: ["crown"],
      rides: null,
    },
    site: {
      id: "crownPinch",
      symmetry: "round",
      at: {
        part: "crown",
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: sign, y: 0, z: 0 } },
      },
      aperture: diameter,
      length: reach,
    },
  };
}
type Dimension = AutoMovieArchetypeWatch.Dimension;
type Affordance = AutoMovieArchetypeWatch.Affordance;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
