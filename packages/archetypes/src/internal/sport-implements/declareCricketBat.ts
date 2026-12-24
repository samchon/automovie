import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeCricketBat } from "../../models/sport/equipment/AutoMovieArchetypeCricketBat";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";

/**
 * A blade standing on its toe, with a rounded face, a spine that swells toward
 * the middle and shoulders that draw in to a round handle. The face bows back
 * from its toe and its shoulders, which lie in line with the handle.
 */
export function declareCricketBat(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeCricketBat.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCricketBat.Affordance,
  Dimension
> {
  const length = quantity<Dimension>("length");
  const head = quantity<Dimension>("head");
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const grip = quantity<Dimension>("handleDiameter");
  const shoulderDepth = quantity<Dimension>("shoulderDepth");
  const front = scaled(0.5, shoulderDepth);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cricketBat",
    name: "cricket bat",
    draw,
    parts: [
      {
        id: "blade",
        color: "#e8d3a1",
        shape: {
          type: "loft",
          outer: [
            section(0, front, width, quantity<Dimension>("toeDepth")),
            section(
              quantity<Dimension>("swell"),
              difference(front, quantity<Dimension>("bow")),
              width,
              depth,
            ),
            section(
              difference(head, quantity<Dimension>("shoulder")),
              front,
              width,
              shoulderDepth,
            ),
            section(head, scaled(0.5, grip), grip, grip),
          ],
        },
      },
      {
        id: "handle",
        color: "#1d1d1d",
        shape: {
          type: "strut",
          radius: scaled(0.5, grip),
          from: { part: null, offset: { y: head } },
          to: { part: null, offset: { y: length } },
        },
      },
    ],
    connections: [{ parent: { part: null }, child: { part: "blade" } }],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        grip: "two-hand",
        aperture: grip,
        length: difference(length, head),
      },
      {
        id: "blade",
        kind: "surface",
        direction: "normal",
        at: {
          part: "blade",
          // Straight back onto the bowed face, half way up the blade.
          cast: {
            from: {
              part: null,
              offset: { y: scaled(0.5, head), z: sum(front, depth) },
            },
            toward: { x: 0, y: 0, z: -1 },
          },
          axes: "model",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 1, y: 0, z: 0 },
          },
        },
        width,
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
type Dimension = AutoMovieArchetypeStick.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** A size of the full blade where the blade measures `size` instead of `full`. */
const share = (part: Dimension, size: Bind, full: Dimension): Bind => ({
  operator: "/",
  left: {
    operator: "*",
    left: quantity<Dimension>(part),
    right: size,
  },
  right: quantity<Dimension>(full),
});

/**
 * One level section of the blade: a face that falls back a little from its flat
 * middle, two upright edges, and a back that rises from them to the spine.
 *
 * @param y Its height over the toe.
 * @param front The face's middle along Z.
 */
const section = (
  y: Bind,
  front: Bind,
  width: Bind,
  depth: Bind,
): Node<IAutoMovieVector3>[] => {
  const spine = scaled(0.5, share("ridge", width, "width"));
  const flat = scaled(0.5, share("crown", width, "width"));
  const half = scaled(0.5, width);
  const back = difference(front, depth);
  const corner = difference(front, share("camber", width, "width"));
  const behind = difference(corner, share("edge", depth, "depth"));
  return [
    { x: scaled(-1, spine), y, z: back },
    { x: spine, y, z: back },
    { x: half, y, z: behind },
    { x: half, y, z: corner },
    { x: flat, y, z: front },
    { x: scaled(-1, flat), y, z: front },
    { x: scaled(-1, half), y, z: corner },
    { x: scaled(-1, half), y, z: behind },
  ];
};
