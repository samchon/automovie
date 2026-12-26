import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { PRESENTATION_COLORS } from "./PRESENTATION_COLORS";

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
  const painted = { ...PRESENTATION_COLORS, ...params.colors };
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const buttonTravel = quantity<Dimension>("buttonTravel");
  const radius = scaled(0.5, diameter);
  const nose = scaled(build.nose, diameter);
  const lens = scaled(build.lens.diameter, radius);
  const front = scaled(0.5, length);
  const proud = scaled(build.key.proud, buttonTravel);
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
    fits: [{ parts: ["body", "thumbKey"], depth: scaled(build.key.foot, radius) }],
    parts: [
      roundPart("body", radius, difference(length, nose), painted.pointer),
      roundPart("nose", radius, nose, painted.nose, lens),
      roundPart("lens", lens, scaled(build.lens.length, nose), painted.lens),
      roundPart(
        "thumbKey",
        scaled(0.5, quantity<Dimension>("buttonDiameter")),
        sum(scaled(build.key.foot, radius), proud),
        painted.key,
      ),
    ],
    connections: [
      placeAt("body", { x: scaled(-1, front) }, undefined, LYING),
      placeAt("nose", { x: noseX }, undefined, LYING),
      placeAt("lens", { x: noseX }, undefined, LYING),
      placeAt(
        "thumbKey",
        { x: scaled(build.button, length), y: sum(radius, proud) },
        { y: "max" },
      ),
    ],
    joints: [
      {
        id: "thumbButton",
        kind: "slider",
        axis: PRESSED,
        label: "button",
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
        id: "thumbButtonPush",
        at: { part: "thumbKey", align: { y: "max" } },
        width: quantity<Dimension>("buttonDiameter"),
        depth: quantity<Dimension>("buttonDiameter"),
      },
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "body",
          axes: "model",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: diameter,
        length: difference(length, nose),
      },
      {
        id: "emitterAxis",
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
