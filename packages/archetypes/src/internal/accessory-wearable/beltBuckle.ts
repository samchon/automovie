import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeAccessoryWearable } from "../../models/props/equipment/AutoMovieArchetypeAccessoryWearable";
import { sum } from "../authored-measures/sum";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeAccessoryWearable.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** The four rounded corners of the frame, each a quarter turn from its angle. */
const CORNERS = [
  { x: 1, y: 1, from: 0 },
  { x: -1, y: 1, from: 90 },
  { x: -1, y: -1, from: 180 },
  { x: 1, y: -1, from: 270 },
] as const;

/** A square steel frame with rounded corners in local XY, one thickness deep. */
export function beltBuckle(
  color: string,
  { bar, round }: AutoMovieArchetypeAccessoryWearable.IBuckle,
): Node<IAutoMovieModelElement> {
  const thickness = quantity("thickness");
  const half = scaled(0.5, quantity("buckleWidth"));
  const outer = scaled(sum<never>(round, bar), thickness);
  const inner = scaled(round, thickness);
  const centre = difference(half, outer);
  const ring = (
    radius: typeof outer,
  ): Node<IAutoMovieModelOutlinePoint>[] =>
    CORNERS.map(({ x, y, from }) => ({
      center: { x: scaled(x, centre), y: scaled(y, centre) },
      radii: { x: radius, y: radius },
      from,
      to: sum<never>(from, 90),
      segments: 4,
    }));
  return {
    id: "buckle",
    shape: {
      type: "extrusion",
      outer: ring(outer),
      holes: [ring(inner)],
      depth: thickness,
    },
    color,
    surface: "steel",
  };
}
