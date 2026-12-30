import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";

/** A wall doorbell facing `+Z`, its mount face at Z zero. */
export function declareDoorbell(
  params: AutoMovieArchetypeAccessHardware.IParams,
  build: AutoMovieArchetypeAccessHardware.IBuild,
  colors: typeof AutoMovieArchetypeAccessHardware.COLORS,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAccessHardware.Affordance,
  Dimension
> {
  const plateWidth = quantity<Dimension>("plateWidth");
  const plateHeight = quantity<Dimension>("plateHeight");
  const plateDepth = quantity<Dimension>("plateDepth");
  const buttonDiameter = quantity<Dimension>("buttonDiameter");
  const buttonDepth = quantity<Dimension>("buttonDepth");
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "doorbell",
    name: "doorbell",
    draw,
    parts: [
      bevelledBlock(
        "plate",
        { x: plateWidth, y: plateHeight, z: plateDepth },
        scaled(build.plateBevel, plateDepth),
        colors.plate,
      ),
      roundPart(
        "collar",
        scaled(build.collarOuter, scaled(0.5, buttonDiameter)),
        scaled(build.collarHeight, buttonDepth),
        colors.collar,
        scaled(build.collarInner, scaled(0.5, buttonDiameter)),
      ),
      roundPart(
        "buttonCap",
        scaled(0.5, buttonDiameter),
        buttonDepth,
        colors.button,
      ),
    ],
    connections: [
      placeAt("plate", {}, { z: "min" }),
      placeAt("collar", { z: plateDepth }, undefined, { x: 90 }),
      placeAt("buttonCap", { z: plateDepth }, undefined, { x: 90 }),
    ],
    // The collar round the button lies wholly on the plate's front.
    relations: [{ type: "on", things: ["collar"], of: "plate" }],
    joints: [
      {
        id: "button",
        kind: "slider",
        axis: PRESSED,
        label: "button",
        at: {
          part: "buttonCap",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: quantity<Dimension>("travel"),
        carries: ["buttonCap"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "mountPlane",
        at: {
          part: "plate",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: plateWidth,
        depth: plateHeight,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "plastic" },
  };
}

type Dimension = AutoMovieArchetypeAccessHardware.Dimension;
