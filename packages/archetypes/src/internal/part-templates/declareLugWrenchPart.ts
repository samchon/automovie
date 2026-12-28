import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { declareHandledToolPart } from "./declareHandledToolPart";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare a rigid lug socket wrench exposing a mating `drive` socket and hand `grip`.
 */
export function declareLugWrenchPart(params: {
  readonly barLength?: Measure;
  readonly socketDepth?: Measure;
  readonly socketRadius?: Measure;
  readonly kg?: Measure;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const barLength: Measure = params.barLength ?? 0.36;
  const socketDepth: Measure = params.socketDepth ?? 0.08;
  const socketRadius: Measure = params.socketRadius ?? 0.022;
  const material: string = params.material ?? "steel";

  const handle: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: 0.012, inner: 0 },
          { y: barLength, outer: 0.012, inner: 0 },
        ],
      },
      material,
      weight: { type: "measured", kg: scaled(0.65, params.kg ?? 1.2) },
    },
    ports: {
      base: partPort([0, 0, 0], "base"),
      mount: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
    },
    sites: {
      grip: {
        frame: partFrame([0, scaled(0.7, barLength), 0], PART_FRAMES.Y_TO_POS_X),
        surface: { type: "round", radius: 0.014, thickness: scaled(0.4, barLength) },
        material,
      },
    },
  });

  const head: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: socketRadius, inner: 0 },
          { y: socketDepth, outer: socketRadius, inner: 0.018 },
        ],
      },
      material,
      weight: { type: "measured", kg: scaled(0.35, params.kg ?? 1.2) },
    },
    ports: {
      mount: partPort([0, 0, 0], "base"),
      drive: partPort([0, socketDepth, 0], "both"),
    },
    sites: {
      drive: {
        frame: partFrame([0, socketDepth, 0]),
        surface: { type: "round", radius: socketRadius },
        material,
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  return declareHandledToolPart({
    handle,
    head,
    headSites: ["drive"],
  });
}
