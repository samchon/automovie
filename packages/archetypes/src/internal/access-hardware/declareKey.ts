import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { circleOutline } from "../device-parts/circleOutline";
import { extrudedPart } from "../device-parts/extrudedPart";
import { keyBladeOutline } from "../device-parts/keyBladeOutline";
import { placeAt } from "../device-parts/placeAt";
import { roundedOutline } from "../device-parts/roundedOutline";

type Dimension = AutoMovieArchetypeAccessHardware.Dimension;

/** A flat key lying along `+X`, the middle of its bow at the origin. */
export function declareKey(
  params: AutoMovieArchetypeAccessHardware.IParams,
  build: AutoMovieArchetypeAccessHardware.IBuild,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAccessHardware.Affordance,
  Dimension
> {
  const bowSize = quantity<Dimension>("bowSize");
  const bladeLength = quantity<Dimension>("bladeLength");
  const keyThickness = quantity<Dimension>("keyThickness");
  const middle = scaled(0.5, keyThickness);
  const up = { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "key",
    name: "key",
    draw,
    stands: true,
    parts: [
      extrudedPart(
        "bow",
        roundedOutline(bowSize, bowSize, scaled(build.bowCorner, bowSize)),
        keyThickness,
        build.bowColor,
        [
          circleOutline(scaled(build.bowHole, bowSize), {
            x: scaled(-build.bowHolePlace, bowSize),
            y: 0,
          }),
        ],
      ),
      extrudedPart(
        "blade",
        keyBladeOutline(
          bladeLength,
          quantity<Dimension>("bladeWidth"),
          build.blade,
        ),
        keyThickness,
        build.bladeColor,
      ),
    ],
    connections: [
      placeAt("bow", { y: middle }, undefined, { x: 90 }),
      placeAt("blade", { x: scaled(0.5, bowSize), y: middle }, undefined, {
        x: 90,
      }),
    ],
    sites: touching([
      {
        id: "bowGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "bow",
          axes: "model",
          offset: { x: scaled(0.2, bowSize) },
          facing: up,
        },
        grip: "precision",
        aperture: keyThickness,
        length: scaled(0.5, bowSize),
      },
      {
        id: "bladeTip",
        kind: "socket",
        direction: "along",
        at: {
          part: "blade",
          offset: { x: bladeLength },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "bladeAxis",
        kind: "bar",
        symmetry: "none",
        at: {
          part: "blade",
          offset: { x: scaled(0.5, bladeLength) },
          axes: "model",
          facing: up,
        },
        grip: "precision",
        aperture: keyThickness,
        length: bladeLength,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
