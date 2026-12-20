import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import { declareDeviceSlab } from "./declareDeviceSlab";

/**
 * A slab whose whole front is one working face, a tablet's screen or a radio's
 * speaker, held by a power grip over the whole back.
 *
 * @param name The device's readable name.
 * @param face The front's site id.
 */
export function declareFacedDevice(
  header: Pick<
    IAutoMovieModelDeclaration<string, AutoMovieArchetypeDevice.Dimension>,
    "type" | "id" | "location" | "draw"
  >,
  name: string,
  face: "screen",
): IAutoMovieModelDeclaration<
  "grip" | "screen",
  AutoMovieArchetypeDevice.Dimension
>;
export function declareFacedDevice(
  header: Pick<
    IAutoMovieModelDeclaration<string, AutoMovieArchetypeDevice.Dimension>,
    "type" | "id" | "location" | "draw"
  >,
  name: string,
  face: "speaker",
): IAutoMovieModelDeclaration<
  "grip" | "speaker",
  AutoMovieArchetypeDevice.Dimension
>;
export function declareFacedDevice(
  header: Pick<
    IAutoMovieModelDeclaration<string, AutoMovieArchetypeDevice.Dimension>,
    "type" | "id" | "location" | "draw"
  >,
  name: string,
  face: "screen" | "speaker",
): IAutoMovieModelDeclaration<
  "grip" | "screen" | "speaker",
  AutoMovieArchetypeDevice.Dimension
> {
  const height = { dimension: "height" } as const;
  const thickness = { dimension: "thickness" } as const;
  const width = { dimension: "width" } as const;
  return {
    ...declareDeviceSlab(header, name),
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "body",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: thickness,
        length: height,
      },
      {
        id: face,
        kind: "surface",
        direction: "normal",
        at: {
          part: "body",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: height,
      },
    ],
  };
}
