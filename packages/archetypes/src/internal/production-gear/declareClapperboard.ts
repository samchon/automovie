import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeProductionGear.Dimension;

/** How far the clap stick opens, degrees; authored, not measured. */
const CLAP_TRAVEL = 60;

/** A slate standing on its lower edge, its clap stick hinged at the `-X` end. */
export function declareClapperboard(
  params: AutoMovieArchetypeProductionGear.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeProductionGear.Affordance,
  Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const stickHeight = { dimension: "stickHeight" } as const;
  const mass = { dimension: "mass" } as const;
  const lowerTop = add(height, stickHeight);
  const left = mul(-0.5, width);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "clapperboard",
    name: "clapperboard",
    draw,
    stands: true,
    parts: [
      boxPart("slate", width, height, thickness, "#17171a"),
      boxPart("lowerStick", width, stickHeight, thickness, "#e9e9ec"),
      boxPart("clapStick", width, stickHeight, thickness, "#17171a"),
      boxPart("stripe", mul(0.12, width), mul(0.9, stickHeight), mul(1.2, thickness), "#e9e9ec"),
    ],
    connections: [
      placeAt("slate", {}, { y: "min" }),
      placeAt("lowerStick", { y: height }, { y: "min" }),
      placeAt("clapStick", { y: lowerTop }, { y: "min" }),
      placeAt("stripe", { y: add(lowerTop, mul(0.5, stickHeight)) }),
    ],
    joints: [
      {
        id: "hinge",
        kind: "hinge",
        at: {
          part: "lowerStick",
          align: { x: "min", y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: CLAP_TRAVEL,
        carries: ["clapStick", "stripe"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "slateGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "slate",
          offset: { x: add(left, mul(0.5, stickHeight)), y: sub(0, mul(0.25, height)) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: thickness,
        length: mul(0.4, height),
      },
      {
        id: "stickGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "clapStick",
          align: { x: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: stickHeight,
        length: mul(3, stickHeight),
      },
    ],
    physics: { mass, material: "wood" },
  };
}
