import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeFootballFlag } from "../../models/sport/equipment/AutoMovieArchetypeFootballFlag";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";

/**
 * A limp strip that hangs down along -Y from its socket at the origin, as equal
 * lengths on hinges across it.
 */
export function declareFootballFlag(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeFootballFlag.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const lengths = params.lengths ?? 5;
  const thickness = quantity<Dimension>("thickness");
  const height = scaled(1 / lengths, quantity<Dimension>("length"));
  const fold = quantity<Dimension>("fold");
  const strips = Array.from(
    { length: lengths },
    (_, index) => `strip${index + 1}`,
  );
  // A hand closes on the length that holds the middle, or the one just below it.
  const middle = strips[Math.floor(lengths / 2)]!;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "footballFlag",
    name: "football flag",
    draw,
    parts: strips.map(
      (id): Node<IAutoMovieModelElement> => ({
        id,
        color: "#e8452c",
        shape: {
          type: "box",
          width: quantity<Dimension>("width"),
          height,
          depth: thickness,
        },
      }),
    ),
    connections: strips.map(
      (part, index): Node<IAutoMovieModelConnection> => ({
        parent:
          index === 0
            ? { part: null }
            : { part: strips[index - 1]!, align: { y: "min" } },
        child: { part, align: { y: "max" } },
      }),
    ),
    joints: strips.slice(1).map(
      (part, index): Node<IAutoMovieModelJoint<Affordance>> => ({
        id: `fold${index + 1}` as const,
        kind: "hinge",
        at: {
          part: strips[index]!,
          align: { y: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        travel: fold,
        reverse: fold,
        carries: [part],
      }),
    ),
    sites: touching([
      { id: "socket", kind: "socket", at: { part: null } },
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: middle,
          align: { y: lengths % 2 === 0 ? "max" : "center" },
        },
        grip: "precision",
        aperture: thickness,
        length: height,
      },
      {
        id: "tip",
        kind: "socket",
        at: { part: strips[lengths - 1]!, align: { y: "min" } },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "fabric" },
  };
}
type Dimension = AutoMovieArchetypeFootballFlag.Dimension;
type Affordance = AutoMovieArchetypeFootballFlag.Affordance;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
