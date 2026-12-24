import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";

type Dimension = AutoMovieArchetypePresentationTools.Dimension;

/** Turns a round part's own `+Y` to the model's `+X`. */
const LYING = { z: -90 } as const;

/**
 * A pen laser lying along `+X`, its lens set back in the open nose at that end,
 * with a thumb button on top that presses down.
 */
export function declareLaserPointer(
  params: AutoMovieArchetypePresentationTools.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
  build: AutoMovieArchetypePresentationTools.IBuild,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePresentationTools.Affordance,
  Dimension
> {
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const buttonTravel = quantity<Dimension>("buttonTravel");
  const radius = scaled(0.5, diameter);
  const nose = scaled(build.nose, diameter);
  const lens = scaled(build.lens.diameter, radius);
  const front = scaled(0.5, length);
  const noseX = difference(front, nose);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "laserPointer",
    name: "laser pointer",
    draw,
    stands: true,
    // The key's foot stays in the body, up and pressed, across its whole width.
    relations: [
      { type: "inside", things: [{ part: "thumbKey", end: "y-min" }], of: "body" },
    ],
    parts: [
      roundPart("body", radius, difference(length, nose), "#2a2c31"),
      roundPart("nose", radius, nose, "#8a8f96", lens),
      roundPart("lens", lens, scaled(build.lens.length, nose), "#8b1a1a"),
      roundPart(
        "thumbKey",
        scaled(0.5, quantity<Dimension>("buttonDiameter")),
        sum(scaled(0.2, radius), scaled(2, buttonTravel)),
        "#c9ccd0",
      ),
    ],
    connections: [
      placeAt("body", { x: scaled(-1, front) }, undefined, LYING),
      placeAt("nose", { x: noseX }, undefined, LYING),
      placeAt("lens", { x: noseX }, undefined, LYING),
      placeAt(
        "thumbKey",
        { x: scaled(build.button, length), y: sum(radius, scaled(1.5, buttonTravel)) },
        { y: "max" },
      ),
    ],
    joints: [
      {
        id: "thumbButton",
        kind: "button",
        at: {
          part: "thumbKey",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: buttonTravel,
        carries: ["thumbKey"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "thumbButtonPad",
        kind: "surface",
        at: { part: "thumbKey", align: { y: "max" } },
        width: quantity<Dimension>("buttonDiameter"),
        depth: quantity<Dimension>("buttonDiameter"),
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "body",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: diameter,
        length: scaled(0.5, length),
      },
      {
        id: "emitterAxis",
        kind: "socket",
        direction: "along",
        at: {
          part: "lens",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "aluminium" },
  };
}
