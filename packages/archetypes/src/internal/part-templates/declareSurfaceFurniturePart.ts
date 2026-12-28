import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare surface furniture, racks, barrels, loads and retail checkout modules
 * (table, console, bookcase, lectern, garment storage, barrel, load, retail checkout).
 */
export function declareSurfaceFurniturePart(params: {
  readonly kind:
    | "table"
    | "console"
    | "bookcase"
    | "lectern"
    | "clothesHanger"
    | "garmentRack"
    | "keg"
    | "steelDrum"
    | "crate"
    | "sack"
    | "checkoutCounter"
    | "barcodeScanner";
  readonly width?: Measure;
  readonly height?: Measure;
  readonly depth?: Measure;
  readonly radius?: Measure;
  readonly material?: string;
  readonly totalKg?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}): IAutoMoviePartAssembly {
  const isRound: boolean = params.kind === "keg" || params.kind === "steelDrum";
  const isScanner: boolean = params.kind === "barcodeScanner";
  const width: Measure =
    params.width ??
    (params.kind === "table"
      ? 1.4
      : params.kind === "console"
        ? 1.5
        : params.kind === "bookcase"
          ? 0.9
          : params.kind === "garmentRack"
            ? 1.2
            : params.kind === "clothesHanger"
              ? 0.44
              : isScanner
                ? 0.06
                : 0.65);
  const height: Measure =
    params.height ??
    (params.kind === "bookcase"
      ? 1.85
      : params.kind === "garmentRack"
        ? 1.65
        : params.kind === "lectern"
          ? 1.15
          : params.kind === "clothesHanger"
            ? 0.22
            : isScanner
              ? 0.16
              : 0.76);
  const depth: Measure =
    params.depth ??
    (params.kind === "table"
      ? 0.8
      : params.kind === "bookcase"
        ? 0.34
        : isScanner
          ? 0.09
          : 0.55);
  const radius: Measure = params.radius ?? (params.kind === "keg" ? 0.2 : 0.29);
  const material: string =
    params.material ??
    (isRound || params.kind === "garmentRack"
      ? "steel"
      : isScanner
        ? "plastic"
        : params.kind === "sack"
          ? "fabric"
          : "wood");

  const halfHeight: Measure = scaled(0.5, height);
  const negHalfHeight: Measure = scaled(-0.5, height);

  const body: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: isRound
        ? {
            type: "tube",
            stations: [
              { y: 0, outer: radius, inner: 0 },
              { y: height, outer: radius, inner: 0 },
            ],
          }
        : { type: "box", width, height, depth },
      material,
      weight:
        params.totalKg !== undefined
          ? { type: "allocated", share: 1 }
          : { type: "measured", kg: isScanner ? 0.22 : 18 },
    },
    ports: {
      base: partPort([0, isRound ? 0 : negHalfHeight, 0], "base"),
      topMount: partPort([0, isRound ? height : halfHeight, 0], "support"),
      triggerPivot: partPort([0, 0, scaled(0.5, depth)], "support", PART_FRAMES.Y_TO_POS_X),
    },
    sites: {
      rest: {
        frame: partFrame([0, isRound ? 0 : negHalfHeight, 0], PART_FRAMES.Y_TO_NEG_Y),
        surface: isRound
          ? { type: "round", radius }
          : { type: "rectangle", width, depth },
        material,
      },
      top: {
        frame: partFrame([0, isRound ? height : halfHeight, 0]),
        surface: isRound
          ? { type: "round", radius }
          : { type: "rectangle", width, depth },
        material,
      },
      grip: {
        frame: partFrame([0, 0, 0]),
        surface: { type: "round", radius: 0.02, thickness: 0.14 },
        material,
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const uses: Record<string, IAutoMoviePartUse> = { body: A.use(body) };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const sites: Record<string, IAutoMoviePartRef> = {
    rest: A.ref("body", "rest"),
    top: A.ref("body", "top"),
    grip: A.ref("body", "grip"),
  };

  if (isScanner) {
    const trigger: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width: 0.02, height: 0.03, depth: 0.02 },
        material: "plastic",
        weight: { type: "measured", kg: 0.02 },
      },
      ports: { pivot: partPort([0, 0.015, 0], "base", PART_FRAMES.Y_TO_POS_X) },
    });
    uses["trigger"] = A.use(trigger);
    joins["trigger"] = A.hinge(A.ref("body", "triggerPivot"), A.ref("trigger", "pivot"), [0, 20]);
    controls["trigger"] = { joint: "trigger" };
  }

  return A.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: A.ref("body", "base"),
      topMount: A.ref("body", "topMount"),
    },
    ...(Object.keys(controls).length > 0 ? { controls } : {}),
    sites,
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
