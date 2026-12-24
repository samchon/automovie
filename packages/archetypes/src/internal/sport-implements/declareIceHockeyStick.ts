import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";

type Dimension = AutoMovieArchetypeStick.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Both sides of a middle. */
const SIDES = [-1, 1] as const;

/**
 * A blade flat on the ice that curves forward to its toe, a heel moulded from the
 * blade's end into the shaft's foot, and a rectangular shaft that leans away from
 * the toe by the stick's lie.
 */
export function declareIceHockeyStick(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeIceHockeyStick.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeIceHockeyStick.Affordance,
  Dimension
> {
  const head = quantity<Dimension>("head");
  const reach = quantity<Dimension>("reach");
  const depth = quantity<Dimension>("depth");
  const neck = quantity<Dimension>("neck");
  const thickness = quantity<Dimension>("bladeThickness");
  const shaft = difference(quantity<Dimension>("length"), neck);
  // The toe points away from the player, who stands on the heel's side.
  const toe = params.hand === "right" ? -1 : 1;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "iceHockeyStick",
    name: "ice hockey stick",
    draw,
    parts: [
      {
        id: "blade",
        color: "#1d1d1d",
        shape: {
          type: "bar",
          length: reach,
          bend: quantity<Dimension>("curve"),
          width: head,
          depth: thickness,
          segments: 8,
        },
      },
      {
        id: "shaft",
        color: "#d8d8d8",
        shape: {
          type: "box",
          width: quantity<Dimension>("width"),
          height: shaft,
          depth,
        },
      },
      {
        id: "heel",
        color: "#1d1d1d",
        shape: {
          type: "convex",
          points: SIDES.flatMap((across) =>
            SIDES.flatMap((front): Node<IAutoMovieModelAnchor>[] => [
              ...[0, 1].map(
                (inside): Node<IAutoMovieModelAnchor> => ({
                  part: "blade",
                  offset: {
                    x: scaled(across / 2, head),
                    y: scaled(inside, thickness),
                    z: scaled(front / 2, thickness),
                  },
                }),
              ),
              {
                part: "shaft",
                align: {
                  x: across === 1 ? "max" : "min",
                  y: "min",
                  z: front === 1 ? "max" : "min",
                },
              },
            ]),
          ),
        },
      },
    ],
    connections: [
      {
        // The bar runs out to the toe on its edge and bends toward the face.
        parent: {
          part: null,
          offset: { y: scaled(0.5, head) },
          facing: { out: { x: toe, y: 0, z: 0 }, along: { x: 0, y: toe, z: 0 } },
        },
        child: { part: "blade" },
      },
      {
        parent: {
          part: null,
          turn: { z: scaled(toe, quantity<Dimension>("lean")) },
        },
        child: {
          part: "shaft",
          align: { y: "min" },
          offset: { y: scaled(-1, neck) },
        },
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "shaft",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "two-hand",
        aperture: depth,
        length: shaft,
      },
      {
        id: "blade",
        kind: "surface",
        direction: "normal",
        at: {
          part: "blade",
          // Straight back onto the curved face, half way along it.
          cast: {
            from: {
              part: null,
              offset: {
                x: scaled(toe / 2, reach),
                y: scaled(0.5, head),
                z: sum(quantity<Dimension>("curve"), thickness),
              },
            },
            toward: { x: 0, y: 0, z: -1 },
          },
          axes: "model",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: toe, y: 0, z: 0 },
          },
        },
        width: reach,
        depth: head,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "wood",
    },
  };
}
