import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";

type Dimension = AutoMovieArchetypeElevator.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Authored thickness of the panel's plate and of each button, metres. */
const PLATE: number = 0.012;

/** Authored space round a button in its hole, metres. */
const CLEARANCE: number = 0.0005;

/** Authored margin of the plate on either side of its buttons, metres. */
const MARGIN: number = 0.02;

/**
 * The riders' own buttons on the inner face of the `+X` front return: one square
 * button in its own length of plate, repeated upward for each floor.
 *
 * Each button stands out of its hole by its travel and goes that far in, until it
 * reaches the return behind it.
 */
export function declareElevatorPanel(
  panel: AutoMovieArchetypeElevator.IPanel,
): {
  parts: Node<IAutoMovieModelElement>[];
  connections: Node<IAutoMovieModelConnection>[];
  repeats: Node<IAutoMovieModelRepeat>[];
} {
  const { floors, lowest, pitch, button, travel } = panel;
  const rectangle = (halfWidth: number, halfHeight: number) => [
    { x: -halfWidth, y: -halfHeight },
    { x: halfWidth, y: -halfHeight },
    { x: halfWidth, y: halfHeight },
    { x: -halfWidth, y: halfHeight },
  ];
  const hole = button / 2 + CLEARANCE;
  return {
    parts: [
      {
        id: "car-panel",
        shape: {
          type: "extrusion",
          outer: rectangle(button / 2 + MARGIN, pitch / 2),
          holes: [rectangle(hole, hole)],
          depth: PLATE,
        },
        color: "#b9bec4",
      },
      {
        id: "car-key",
        shape: { type: "box", width: button, height: button, depth: PLATE },
        color: "#e6e8ea",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "car-panel", align: { z: "max" } },
      },
      {
        parent: { part: null, offset: { z: -travel } },
        child: { part: "car-key", align: { z: "max" } },
      },
    ],
    repeats: [
      {
        parts: ["car-panel", "car-key"],
        joints: [
          {
            id: "floorButton",
            kind: "button",
            at: {
              part: "car-key",
              align: { z: "min" },
              facing: { out: { x: 0, y: 0, z: -1 } },
            },
            travel,
            carries: ["car-key"],
            rides: null,
          },
        ],
        at: {
          part: "return-left",
          align: { y: "min", z: "min" },
          offset: { y: lowest },
        },
        course: { type: "offset", offset: { y: pitch } },
        count: floors,
        first: 1,
      },
    ],
  };
}
