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
 * Declare seating and floor cushions (seat kinds, high chair, floor cushion)
 * preserving support across detailed seat replacements and optional swivel/recline/tray controls.
 */
export function declareSeatPart(params: {
  readonly kind:
    | "armchair"
    | "backlessBench"
    | "barStool"
    | "bench"
    | "dining"
    | "office"
    | "sofa"
    | "stool"
    | "highChair"
    | "beanBag"
    | "pouf"
    | "zabuton";
  readonly width?: Measure;
  readonly depth?: Measure;
  readonly seatHeight?: Measure;
  readonly tray?: boolean;
  readonly material?: string;
  readonly totalKg?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}): IAutoMoviePartAssembly {
  const isCushion: boolean =
    params.kind === "beanBag" || params.kind === "pouf" || params.kind === "zabuton";
  const width: Measure =
    params.width ??
    (params.kind === "sofa"
      ? 1.95
      : params.kind === "bench" || params.kind === "backlessBench"
        ? 1.4
        : 0.48);
  const depth: Measure = params.depth ?? (params.kind === "sofa" ? 0.85 : 0.46);
  const seatHeight: Measure =
    params.seatHeight ??
    (params.kind === "barStool" || params.kind === "highChair"
      ? 0.72
      : isCushion
        ? 0.25
        : 0.45);
  const material: string = params.material ?? (isCushion ? "fabric" : "wood");
  const halfHeight: Measure = scaled(0.5, seatHeight);
  const negHalfHeight: Measure = scaled(-0.5, seatHeight);

  const baseLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height: seatHeight, depth },
      material,
      weight:
        params.totalKg !== undefined
          ? { type: "allocated", share: 1 }
          : { type: "measured", kg: isCushion ? 3.2 : 9.5 },
    },
    ports: {
      base: partPort([0, negHalfHeight, 0], "base"),
      seatPivot: partPort([0, halfHeight, 0], "support"),
    },
    sites: {
      rest: {
        frame: partFrame([0, negHalfHeight, 0], PART_FRAMES.Y_TO_NEG_Y),
        surface: { type: "rectangle", width, depth },
        material,
      },
    },
  });

  const panLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height: 0.06, depth },
      material: "fabric",
      weight: { type: "measured", kg: 2.5 },
    },
    ports: {
      mount: partPort([0, -0.03, 0], "base"),
      backPivot: partPort([0, 0.03, scaled(-0.45, depth)], "support", PART_FRAMES.Y_TO_POS_X),
      trayMount: partPort([0, 0.22, scaled(0.45, depth)], "support"),
    },
    sites: {
      // Seat origin at midpoint of top front edge per construction/family.md.
      seat: {
        frame: partFrame([0, 0.03, scaled(0.5, depth)]),
        surface: { type: "rectangle", width, depth },
        material: "fabric",
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const uses: Record<string, IAutoMoviePartUse> = {
    base: A.use(baseLeaf),
    pan: A.use(panLeaf),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const sites: Record<string, IAutoMoviePartRef> = {
    rest: A.ref("base", "rest"),
    seat: A.ref("pan", "seat"),
  };

  if (params.kind === "office" || params.kind === "barStool") {
    joins["swivel"] = A.hinge(A.ref("base", "seatPivot"), A.ref("pan", "mount"), "endless");
    controls["swivel"] = { joint: "swivel" };
  } else if (isCushion) {
    joins["bolsterSink"] = A.slide(
      A.ref("base", "seatPivot"),
      A.ref("pan", "mount"),
      [-0.08, 0],
    );
    controls["bolsterSink"] = { joint: "bolsterSink" };
  } else {
    joins["seatJoin"] = A.fixed(A.ref("base", "seatPivot"), A.ref("pan", "mount"));
  }

  if (params.kind === "office" || params.kind === "armchair") {
    const backrest: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width, height: 0.52, depth: 0.06 },
        material: "fabric",
        weight: { type: "measured", kg: 3.2 },
      },
      ports: { pivot: partPort([0, -0.26, 0], "base", PART_FRAMES.Y_TO_POS_X) },
    });
    uses["backrest"] = A.use(backrest);
    joins["recline"] = A.hinge(A.ref("pan", "backPivot"), A.ref("backrest", "pivot"), [0, 28]);
    controls["recline"] = { joint: "recline" };
  }

  if (params.kind === "highChair" && params.tray) {
    const trayLeaf: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width, height: 0.03, depth: 0.28 },
        material: "plastic",
        weight: { type: "measured", kg: 0.7 },
      },
      ports: { base: partPort([0, -0.015, -0.14], "base") },
      sites: {
        top: {
          frame: partFrame([0, 0.015, 0]),
          surface: { type: "rectangle", width, depth: 0.28 },
          material: "plastic",
        },
      },
    });
    uses["tray"] = A.use(trayLeaf);
    joins["trayJoin"] = A.fixed(A.ref("pan", "trayMount"), A.ref("tray", "base"));
    sites["trayTop"] = A.ref("tray", "top");
  }

  return A.assemble({
    base: "base",
    uses,
    joins,
    ports: { base: A.ref("base", "base") },
    ...(Object.keys(controls).length > 0 ? { controls } : {}),
    sites,
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
