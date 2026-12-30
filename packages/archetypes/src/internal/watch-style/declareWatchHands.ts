import type {
  IAutoMovieModelConnection,
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { geared } from "../rig-ties/geared";

type Dimension = AutoMovieArchetypeWatch.Dimension;
type Affordance = AutoMovieArchetypeWatch.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** The hands from the dial upward, by how many hands lie under each. */
const HANDS = [
  { part: "hourPointer", length: "hourLength", under: 0 },
  { part: "minutePointer", length: "minuteLength", under: 1 },
] as const;

/**
 * An hour and a minute hand on the dial, both pointing at 12 o'clock. The
 * minute hand turns clockwise about the dial's middle and takes the hour hand
 * along at a twelfth of its turn.
 *
 * @param color The color of both.
 * @returns The two hands, their places on the case, their joints and what ties these.
 */
export function declareWatchHands(color: string): {
  parts: Node<IAutoMovieModelElement>[];
  connections: Node<IAutoMovieModelConnection>[];
  joints: Node<IAutoMovieModelJoint<Affordance>>[];
  couplings: Node<IAutoMovieModelCoupling>[];
} {
  const thick = quantity<Dimension>("handHeight");
  const clockwise = {
    part: "case",
    align: { y: "max" },
    axes: "model",
    facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
  } as const;
  return {
    parts: HANDS.map(({ part, length }) => ({
      id: part,
      shape: {
        type: "box",
        width: quantity<Dimension>("handWidth"),
        height: thick,
        depth: quantity<Dimension>(length),
      },
      color,
      // Polished steel. Estimated.
      roughness: 0.2,
      surface: "steel",
    })),
    connections: HANDS.map(({ part, under }) => ({
      parent: {
        part: "case",
        align: { y: "max" },
        offset: { y: scaled<Dimension>(under, thick) },
      },
      child: { part, align: { y: "min", z: "max" } },
    })),
    joints: [
      {
        id: "minuteHand",
        kind: "hinge",
        endless: true,
        at: clockwise,
        carries: ["minutePointer"],
      },
      {
        id: "hourHand",
        kind: "hinge",
        endless: true,
        at: clockwise,
        carries: ["hourPointer"],
      },
    ],
    couplings: [geared<Dimension>("hourHand", "minuteHand", quotient<never>(1, 12))],
  };
}
