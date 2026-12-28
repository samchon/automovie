import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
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
import { asPartUse } from "./asPartUse";
import { declareCasterPart } from "./declareCasterPart";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare beds and patient carriers (hospital bed, gurney, platform bed, bunk bed, crib, mattress)
 * with braked swivel-and-roll casters preserving both axes through lock/release on wheeled models.
 */
export function declareBedPart(params: {
  readonly kind:
    | "hospitalBed"
    | "gurney"
    | "platformBed"
    | "bunkBed"
    | "crib"
    | "mattress";
  readonly width?: Measure;
  readonly length?: Measure;
  readonly height?: Measure;
  readonly liftTravel?: Measure;
  readonly material?: string;
  readonly caster?: IAutoMoviePart | IAutoMoviePartUse;
  readonly totalKg?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}): IAutoMoviePartAssembly {
  const wheeled: boolean =
    params.kind === "hospitalBed" || params.kind === "gurney";
  const width: Measure =
    params.width ??
    (params.kind === "crib"
      ? 0.72
      : params.kind === "gurney"
        ? 0.76
        : params.kind === "hospitalBed"
          ? 0.96
          : 1.4);
  const length: Measure =
    params.length ?? (params.kind === "crib" ? 1.36 : 2.05);
  const height: Measure =
    params.height ??
    (params.kind === "mattress"
      ? 0.22
      : params.kind === "bunkBed"
        ? 1.65
        : 0.56);
  const material: string =
    params.material ?? (wheeled ? "steel" : params.kind === "mattress" ? "fabric" : "wood");

  const halfWidth: Measure = scaled(0.5, width);
  const negHalfWidth: Measure = scaled(-0.5, width);
  const halfLength: Measure = scaled(0.5, length);
  const negHalfLength: Measure = scaled(-0.5, length);
  const halfHeight: Measure = scaled(0.5, height);
  const negHalfHeight: Measure = scaled(-0.5, height);

  const deck: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height: wheeled ? 0.12 : height, depth: length },
      material,
      weight:
        params.totalKg !== undefined
          ? { type: "allocated", share: 1 }
          : { type: "measured", kg: wheeled ? 48 : 32 },
    },
    ports: {
      base: partPort([0, wheeled ? -0.06 : negHalfHeight, 0], "base"),
      liftMount: partPort([0, 0.06, 0], "support"),
      backrestPivot: partPort([0, 0.06, scaled(-0.15, length)], "support", PART_FRAMES.Y_TO_POS_X),
      leftRailMount: partPort([halfWidth, 0.06, 0], "support"),
      rightRailMount: partPort([negHalfWidth, 0.06, 0], "support"),
      c1: partPort([scaled(0.42, width), -0.06, scaled(0.42, length)], "support"),
      c2: partPort([scaled(-0.42, width), -0.06, scaled(0.42, length)], "support"),
      c3: partPort([scaled(0.42, width), -0.06, scaled(-0.42, length)], "support"),
      c4: partPort([scaled(-0.42, width), -0.06, scaled(-0.42, length)], "support"),
    },
    sites: {
      rest: {
        frame: partFrame([0, wheeled ? -0.06 : negHalfHeight, 0], PART_FRAMES.Y_TO_NEG_Y),
        surface: { type: "rectangle", width, depth: length },
        material,
      },
      top: {
        frame: partFrame([0, wheeled ? 0.06 : halfHeight, 0]),
        surface: { type: "rectangle", width, depth: length },
        material: "fabric",
      },
      wear: {
        frame: partFrame([0, wheeled ? 0.06 : halfHeight, 0]),
        surface: { type: "rectangle", width, depth: length },
        material: "fabric",
      },
      ...(params.kind === "bunkBed"
        ? {
            lowerTop: {
              frame: partFrame([0, scaled(-0.2, height), 0]),
              surface: { type: "rectangle", width, depth: length },
              material: "fabric",
            },
          }
        : {}),
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const uses: Record<string, IAutoMoviePartUse> = { deck: A.use(deck) };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const sites: Record<string, IAutoMoviePartRef> = {
    rest: A.ref("deck", "rest"),
    top: A.ref("deck", "top"),
    wear: A.ref("deck", "wear"),
    ...(params.kind === "bunkBed" ? { lowerTop: A.ref("deck", "lowerTop") } : {}),
  };
  const bands: Record<string, IAutoMoviePartRef> = {};

  if (wheeled) {
    const makeCaster = (): IAutoMoviePartUse =>
      params.caster !== undefined
        ? asPartUse(params.caster)
        : A.use(declareCasterPart({ braked: true, wheelRadius: 0.075, wheelWidth: 0.032 }));
    for (let i = 1; i <= 4; i += 1) {
      const key: string = `caster${i}`;
      uses[key] = makeCaster();
      joins[`${key}Join`] = A.fixed(A.ref("deck", `c${i}`), A.ref(key, "base"));
      controls[`${key}Swivel`] = A.ref(key, "swivel");
      controls[`${key}Roll`] = A.ref(key, "roll");
      controls[`${key}Brake`] = A.ref(key, "brake");
      bands[`${key}Road`] = A.ref(key, "road");
    }

    const platform: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width, height: 0.08, depth: length },
        material: "fabric",
        weight: { type: "measured", kg: 22 },
      },
      ports: {
        stem: partPort([0, -0.04, 0], "base"),
        backrestPivot: partPort([0, 0.04, scaled(-0.15, length)], "support", PART_FRAMES.Y_TO_POS_X),
        leftRail: partPort([halfWidth, 0.04, 0], "support"),
        rightRail: partPort([negHalfWidth, 0.04, 0], "support"),
      },
      sites: {
        mattressTop: {
          frame: partFrame([0, 0.04, 0]),
          surface: { type: "rectangle", width, depth: length },
          material: "fabric",
        },
      },
    });
    const sideRail = (): IAutoMoviePartLeaf =>
      A.leaf({
        element: {
          shape: { type: "box", width: 0.04, height: 0.34, depth: scaled(0.65, length) },
          material: "steel",
          weight: { type: "measured", kg: 4 },
        },
        ports: { guide: partPort([0, -0.17, 0], "base") },
      });

    uses["platform"] = A.use(platform);
    uses["leftRail"] = A.use(sideRail());
    uses["rightRail"] = A.use(sideRail());
    joins["lift"] = A.slide(
      A.ref("deck", "liftMount"),
      A.ref("platform", "stem"),
      [0, params.liftTravel ?? 0.35],
    );
    joins["leftRailDrop"] = A.slide(
      A.ref("platform", "leftRail"),
      A.ref("leftRail", "guide"),
      [-0.3, 0],
    );
    joins["rightRailDrop"] = A.slide(
      A.ref("platform", "rightRail"),
      A.ref("rightRail", "guide"),
      [-0.3, 0],
    );
    controls["lift"] = { joint: "lift" };
    controls["leftRailDrop"] = { joint: "leftRailDrop" };
    controls["rightRailDrop"] = { joint: "rightRailDrop" };
    sites["top"] = A.ref("platform", "mattressTop");

    if (params.kind === "hospitalBed") {
      const backrest: IAutoMoviePartLeaf = A.leaf({
        element: {
          shape: { type: "box", width, height: 0.08, depth: scaled(0.4, length) },
          material: "fabric",
          weight: { type: "measured", kg: 8 },
        },
        ports: {
          pivot: partPort([0, -0.04, scaled(0.2, length)], "base", PART_FRAMES.Y_TO_POS_X),
        },
      });
      uses["backrest"] = A.use(backrest);
      joins["backrestTurn"] = A.hinge(
        A.ref("platform", "backrestPivot"),
        A.ref("backrest", "pivot"),
        [0, 70],
      );
      controls["backrestTurn"] = { joint: "backrestTurn" };
    }
  } else {
    void halfLength;
    void negHalfLength;
  }

  return A.assemble({
    base: "deck",
    uses,
    joins,
    ports: { base: A.ref("deck", "base") },
    ...(Object.keys(controls).length > 0 ? { controls } : {}),
    sites,
    ...(Object.keys(bands).length > 0 ? { bands } : {}),
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
