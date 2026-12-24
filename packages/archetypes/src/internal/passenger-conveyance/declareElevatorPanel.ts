import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareElevatorButton } from "./declareElevatorButton";

/**
 * The riders' own buttons on the inner face of the `+X` front return: one button in
 * its own length of plate, repeated upward for each floor.
 */
export function declareElevatorPanel(
  panel: AutoMovieArchetypeElevator.IPanel,
  colors: Readonly<Record<AutoMovieArchetypeElevator.Colored, string>>,
): {
  parts: Node<IAutoMovieModelElement>[];
  connections: Node<IAutoMovieModelConnection>[];
  repeats: Node<IAutoMovieModelRepeat>[];
} {
  const { floors, lowest, pitch, button, travel } = panel;
  const { parts, connections, joint } = declareElevatorButton({
    plate: "car-panel",
    key: "car-key",
    at: { part: null },
    out: -1,
    width: sum(button, scaled(2, quantity<Dimension>("panelMargin"))),
    height: pitch,
    depth: quantity("panelPlate"),
    button,
    travel,
    colors,
  });
  return {
    parts,
    connections,
    repeats: [
      {
        parts: ["car-panel", "car-key"],
        joints: [{ ...joint, id: "floorButton" }],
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
type Dimension = AutoMovieArchetypeElevator.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
