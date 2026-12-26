import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJointTravel,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { ELEVATOR_ROUGHNESS } from "./ELEVATOR_ROUGHNESS";

/**
 * One square button in a hole through a flat plate on a wall.
 *
 * The button stands out of its hole by its stroke and goes that far in, until it
 * reaches the wall behind it.
 *
 * @param props The ids, the wall's place, the way out of the wall along `Z`, the
 *   sizes, metres, and the lift's colours.
 */
export function declareElevatorButton(props: {
  plate: string;
  key: string;

  /** The middle of the plate's back on the wall. */
  at: Node<IAutoMovieModelConnection["parent"]>;

  /** Whether the wall's outside lies toward `+Z` or `-Z`. */
  out: 1 | -1;
  width: Value;
  height: Value;
  depth: Value;
  button: Value;
  travel: Value;
  colors: Readonly<Record<AutoMovieArchetypeElevator.Colored, string>>;
}): {
  parts: Node<IAutoMovieModelElement>[];
  connections: Node<IAutoMovieModelConnection>[];

  /** The button's joint, which its caller names. */
  joint: Node<Omit<IAutoMovieModelJointTravel, "id" | "rides">> & { rides: null };
} {
  const { at, button, colors, depth, height, key, out, plate, travel, width } = props;
  const back = out === 1 ? "min" : "max";
  return {
    parts: [
      {
        id: plate,
        shape: {
          type: "extrusion",
          outer: outline(width, height),
          holes: [
            side(sum(button, scaled(2, quantity<Dimension>("buttonGap")))),
          ],
          depth,
        },
        color: colors.plates,
        roughness: ELEVATOR_ROUGHNESS.plates,
      },
      {
        id: key,
        shape: { type: "box", width: button, height: button, depth },
        color: colors.buttons,
        roughness: ELEVATOR_ROUGHNESS.buttons,
      },
    ],
    connections: [
      { parent: at, child: { part: plate, align: { z: back } } },
      {
        parent: {
          part: plate,
          align: { z: back },
          offset: { z: scaled<Dimension>(out, travel) },
        },
        child: { part: key, align: { z: back } },
      },
    ],
    joint: {
      kind: "slider",
      axis: PRESSED,
      label: "button",
      at: {
        part: key,
        align: { z: out === 1 ? "max" : "min" },
        facing: { out: { x: 0, y: 0, z: out } },
      },
      travel,
      carries: [key],
      rides: null,
    },
  };
}
type Dimension = AutoMovieArchetypeElevator.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Node<Shape> = IAutoMovieModelDeclaration.INode<Shape, Dimension>;

/** The corners of a square hole. */
function side(size: Value) {
  return outline(size, size);
}

/** The corners of a rectangle about the origin. */
function outline(width: Value, height: Value) {
  return (
    [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ] as const
  ).map(([x, y]) => ({ x: scaled<Dimension>(x, width), y: scaled<Dimension>(y, height) }));
}
