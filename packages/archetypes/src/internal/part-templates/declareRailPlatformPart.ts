import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare an independent passenger rail platform slab with top surface and boarding edge sites.
 */
export function declareRailPlatformPart(params: {
  readonly length?: Measure;
  readonly width?: Measure;
  readonly height?: Measure;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartLeaf {
  const length: Measure = params.length ?? 24.0;
  const width: Measure = params.width ?? 3.6;
  const height: Measure = params.height ?? 1.1;
  const material: string = params.material ?? "concrete";
  const halfHeight: Measure = scaled(0.5, height);
  const negHalfHeight: Measure = scaled(-0.5, height);

  return A.leaf({
    element: {
      shape: { type: "box", width, height, depth: length },
      material,
      weight: { type: "density", kgPerM3: 2400 },
    },
    ports: {
      base: partPort([0, negHalfHeight, 0], "base"),
      top: partPort([0, halfHeight, 0], "support"),
    },
    sites: {
      platform: {
        frame: partFrame([0, halfHeight, 0]),
        surface: { type: "rectangle", width, depth: length },
        material,
      },
      platformEdge: {
        frame: partFrame([scaled(-0.5, width), halfHeight, 0], PART_FRAMES.IDENTITY),
        surface: { type: "rectangle", width: 0.35, depth: length },
        material,
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });
}
