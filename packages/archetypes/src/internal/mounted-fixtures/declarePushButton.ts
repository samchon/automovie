import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { circleOutline } from "../device-parts/circleOutline";
import { declareSwitchPlate } from "./declareSwitchPlate";

/** A round button that stands on a wall plate and goes straight into it. */
export function declarePushButton(
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSwitch.Affordance, Dimension> {
  const radius = scaled(0.5, quantity<Dimension>("size"));
  const plate = declareSwitchPlate(circleOutline(radius));
  const surface = { part: "plate", align: { z: "max" } } as const;
  const front = {
    ...surface,
    offset: { z: quantity<Dimension>("faceDepth") },
  };
  return {
    type: "model",
    location,
    id: id ?? "button",
    name: "call button",
    draw,
    parts: [
      plate.part,
      {
        id: "face",
        color: "#c9ccd1",
        shape: { type: "strut", radius, from: surface, to: front },
      },
    ],
    connections: [plate.connection],
    joints: [
      {
        id: "press",
        kind: "button",
        at: { ...front, facing: { out: { x: 0, y: 0, z: 1 } } },
        travel: quantity<Dimension>("travel"),
        carries: ["face"],
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}

type Dimension = AutoMovieArchetypeSwitch.Dimension;
