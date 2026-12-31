import type {
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeWheelModule } from "../../../../templates/vehicles/AutoMovieArchetypeWheelModule";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { contouredRing } from "./mechanism/contouredRing";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

/**
 * Declare a cylindrical road tyre or independent detachable service wheel leaf.
 */
export function declareTyrePart(
  params: AutoMovieArchetypeWheelModule.ITyreParams = {},
): IAutoMoviePartLeaf {
  const radius = params.radius ?? 0.3;
  const width = params.width ?? 0.2;
  const boreRadius = params.boreRadius ?? 0.02;
  const material: string = params.material ?? "rubber";
  const weight = params.weight ?? { type: "measured" as const, kg: 2 };
  const halfWidth = scaled(0.5, width);

  const seatFit: IAutoMoviePartPort["fit"] =
    params.fit !== undefined
      ? {
          spec: params.fit.spec,
          radius: boreRadius,
          clearance: params.fit.clearance,
        }
      : undefined;

  return AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: radius, inner: boreRadius },
          { y: width, outer: radius, inner: boreRadius },
        ],
      },
      material,
      weight,
    },
    ports: {
      seat: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY, seatFit),
      tread: partPort([0, 0, 0], "both"),
      mark: partPort([radius, halfWidth, 0], "support"),
    },
    sites: {
      grip: {
        frame: partFrame([0, halfWidth, 0]),
        surface: {
          type: "round",
          radius,
          thickness: width,
        },
        material,
      },
    },
    drawing: params.drawing ?? contouredRing(0.4),
  });
}
