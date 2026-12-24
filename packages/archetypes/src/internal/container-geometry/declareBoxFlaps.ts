import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBox } from "../../models/props/container/AutoMovieArchetypeBox";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { IBoxFlaps } from "./IBoxFlaps";

/**
 * Declare the four shut flaps of a carton: the front and back flaps meet along
 * the seam over the two inner side flaps, and together they close the top at
 * the box's height.
 *
 * @param color The flaps' color.
 */
export function declareBoxFlaps(color: string): IBoxFlaps {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const board = quantity<Dimension>("board");
  const reach = quantity<Dimension>("minorReach");
  const halfWidth = scaled(0.5, width);
  const halfDepth = scaled(0.5, depth);
  const major = difference<Dimension>(height, board);
  const minor = difference<Dimension>(height, scaled(2, board));
  const flap = (
    id: "flapFront" | "flapBack" | "flapLeft" | "flapRight",
  ): Node<IAutoMovieModelElement> => ({
    id,
    shape:
      id === "flapFront" || id === "flapBack"
        ? { type: "box", width, height: board, depth: halfDepth }
        : { type: "box", width: reach, height: board, depth },
    color,
    surface: "paper",
  });
  const place = (
    part: "flapFront" | "flapBack" | "flapLeft" | "flapRight",
    x: IAutoMovieModelDeclaration.IBind<number, Dimension>,
    y: IAutoMovieModelDeclaration.IBind<number, Dimension>,
    z: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  ): Node<IAutoMovieModelConnection> => ({
    parent: { part: null, offset: { x, y, z } },
    child: { part, align: { y: "min" } },
  });
  const hinge = (
    id: "flapFront" | "flapBack" | "flapLeft" | "flapRight",
    offset: {
      x: IAutoMovieModelDeclaration.IBind<number, Dimension>;
      y: IAutoMovieModelDeclaration.IBind<number, Dimension>;
      z: IAutoMovieModelDeclaration.IBind<number, Dimension>;
    },
    out: { x: number; z: number },
  ): Node<IAutoMovieModelJoint<Affordance>> => ({
    id,
    kind: "hinge",
    at: {
      part: null,
      offset,
      facing: {
        out: { x: out.x, y: 0, z: out.z },
        along: { x: 0, y: 1, z: 0 },
      },
    },
    travel: 180,
    carries: [id],
    rides: null,
  });
  const edge = (
    id:
      | "flapFrontEdge"
      | "flapBackEdge"
      | "flapLeftEdge"
      | "flapRightEdge",
    part: "flapFront" | "flapBack" | "flapLeft" | "flapRight",
    align: Readonly<Partial<Record<"x" | "z", "min" | "max">>>,
    out: { x: number; z: number },
    along: { x: number; z: number },
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    kind: "handle",
    symmetry: "none",
    at: {
      part,
      align,
      axes: "model",
      facing: {
        out: { x: out.x, y: 0, z: out.z },
        along: { x: along.x, y: 0, z: along.z },
      },
    },
    grip: "precision",
    aperture: board,
    length: part === "flapFront" || part === "flapBack" ? width : depth,
  });
  return {
    parts: [
      flap("flapFront"),
      flap("flapBack"),
      flap("flapLeft"),
      flap("flapRight"),
    ],
    connections: [
      place("flapFront", 0, major, scaled(0.25, depth)),
      place("flapBack", 0, major, scaled(-0.25, depth)),
      place("flapLeft", difference(halfWidth, scaled(0.5, reach)), minor, 0),
      place("flapRight", difference(scaled(0.5, reach), halfWidth), minor, 0),
    ],
    joints: [
      hinge("flapFront", { x: 0, y: height, z: halfDepth }, { x: 1, z: 0 }),
      hinge(
        "flapBack",
        { x: 0, y: height, z: scaled(-1, halfDepth) },
        { x: -1, z: 0 },
      ),
      hinge("flapLeft", { x: halfWidth, y: major, z: 0 }, { x: 0, z: -1 }),
      hinge(
        "flapRight",
        { x: scaled(-1, halfWidth), y: major, z: 0 },
        { x: 0, z: 1 },
      ),
    ],
    sites: [
      edge(
        "flapFrontEdge",
        "flapFront",
        { z: "min" },
        { x: 0, z: -1 },
        { x: 1, z: 0 },
      ),
      edge(
        "flapBackEdge",
        "flapBack",
        { z: "max" },
        { x: 0, z: 1 },
        { x: 1, z: 0 },
      ),
      edge(
        "flapLeftEdge",
        "flapLeft",
        { x: "min" },
        { x: -1, z: 0 },
        { x: 0, z: 1 },
      ),
      edge(
        "flapRightEdge",
        "flapRight",
        { x: "max" },
        { x: 1, z: 0 },
        { x: 0, z: 1 },
      ),
      {
        id: "seamLine",
        kind: "bar",
        symmetry: "none",
        at: { part: null, offset: { x: scaled(-1, halfWidth), y: height } },
        to: { part: null, offset: { x: halfWidth, y: height } },
        rides: null,
      },
    ],
  };
}
type Dimension = AutoMovieArchetypeBox.Dimension;
type Affordance = AutoMovieArchetypeBox.Affordance;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
