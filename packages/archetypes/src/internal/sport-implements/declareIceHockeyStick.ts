import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SPORT_COLORS } from "./SPORT_COLORS";

type Dimension = AutoMovieArchetypeIceHockeyStick.Dimension;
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
  const colors = { ...SPORT_COLORS.iceHockeyStick, ...params.colors };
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
        color: colors.blade,
        shape: {
          type: "bar",
          length: reach,
          bend: quantity<Dimension>("curve"),
          width: head,
          depth: thickness,
        },
      },
      {
        id: "shaft",
        color: colors.shaft,
        shape: {
          type: "box",
          width: quantity<Dimension>("width"),
          height: shaft,
          depth,
        },
      },
      {
        id: "heel",
        color: colors.blade,
        shape: {
          type: "convex",
          points: SIDES.flatMap((across) =>
            SIDES.flatMap((front): Node<IAutoMovieModelAnchor>[] => [
              ...[0, 1].map(
                (inside): Node<IAutoMovieModelAnchor> => ({
                  part: "blade",
                  align: { y: "min" },
                  offset: {
                    x: scaled(scaled<Dimension>(across, 0.5), head),
                    y: scaled(inside, thickness),
                    z: scaled(scaled<Dimension>(front, 0.5), thickness),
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
    // The heel starts inside the blade.
    fits: [{ parts: ["blade", "heel"], depth: scaled(0.5, thickness) }],
    connections: [
      {
        // The bar runs out to the toe on its edge and bends toward the face.
        parent: {
          part: null,
          offset: { y: scaled(0.5, head) },
          facing: { out: { x: toe, y: 0, z: 0 }, along: { x: 0, y: toe, z: 0 } },
        },
        child: { part: "blade", align: { y: "min" } },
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
        symmetry: "half",
        at: {
          part: "shaft",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        aperture: depth,
        length: shaft,
      },
      {
        id: "blade",
        at: {
          part: "blade",
          // Straight back onto the curved face, half way along it.
          cast: {
            from: {
              part: null,
              offset: {
                x: scaled(scaled<Dimension>(toe, 0.5), reach),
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
