import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareElevatorCab } from "./declareElevatorCab";
import { declareElevatorCall } from "./declareElevatorCall";
import { declareElevatorLeaves } from "./declareElevatorLeaves";
import { declareElevatorPanel } from "./declareElevatorPanel";
import { drawElevator } from "./drawElevator";

/** A passenger lift's car at a landing, with a centre-opening door. */
export function createElevatorArchetype(
  params: AutoMovieArchetypeElevator.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeElevator.Affordance, AutoMovieArchetypeElevator.Dimension> {
  const draw = drawElevator(params, seed);
  const cab = declareElevatorCab(params.wall);
  const leaves = declareElevatorLeaves(params.leaf, { side: "min", z: 0 });
  // Midway across the +X return.
  const call = declareElevatorCall({
    part: "return-left",
    align: { y: "min", z: "max" },
    offset: { y: { dimension: "callHeight" } },
  });
  const boxes = declareBoxes<AutoMovieArchetypeElevator.Dimension>([...cab.rows, ...leaves.rows, call.row]);
  const panel = params.panel === undefined ? undefined : declareElevatorPanel(params.panel);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "elevator",
    name: "passenger lift",
    draw,
    parts: [...boxes.parts, ...(panel?.parts ?? [])],
    connections: [...boxes.connections, ...(panel?.connections ?? [])],
    joints: [...leaves.joints, call.joint],
    ...(panel === undefined ? {} : { repeats: panel.repeats }),
    sites: cab.sites,
    physics: { mass: { dimension: "mass" }, material: "composite", acoustic: "metal" },
  };
}
