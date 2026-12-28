import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare a ground-resting rack service jack with a driven crank and coupled vertical saddle lift.
 */
export function declareServiceJackPart(params: {
  readonly baseHeight?: Measure;
  readonly liftTravel?: Measure;
  readonly crankRadius?: Measure;
  readonly risePerTurn?: number;
  readonly kg?: Measure;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const baseHeight: Measure = params.baseHeight ?? 0.22;
  const liftTravel: Measure = params.liftTravel ?? 0.24;
  const crankRadius: Measure = params.crankRadius ?? 0.14;
  const risePerTurn: number = params.risePerTurn ?? 0.012;
  const material: string = params.material ?? "steel";

  const housing: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width: 0.18, height: baseHeight, depth: 0.26 },
      material,
      weight: { type: "measured", kg: scaled(0.65, params.kg ?? 9) },
    },
    ports: {
      base: partPort([0, scaled(-0.5, baseHeight), 0], "base"),
      crankPivot: partPort([0, 0, 0.13], "support", PART_FRAMES.Y_TO_POS_Z),
      rackGuide: partPort([0, scaled(0.5, baseHeight), 0], "support"),
    },
    sites: {
      rest: {
        frame: partFrame([0, scaled(-0.5, baseHeight), 0], PART_FRAMES.Y_TO_NEG_Y),
        surface: { type: "rectangle", width: 0.18, depth: 0.26 },
        material,
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const crank: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width: crankRadius, height: 0.02, depth: 0.02 },
      material,
      weight: { type: "measured", kg: scaled(0.1, params.kg ?? 9) },
    },
    ports: {
      axis: partPort([scaled(-0.5, crankRadius), 0, 0], "base", PART_FRAMES.Y_TO_POS_Z),
    },
    sites: {
      grip: {
        frame: partFrame([scaled(0.5, crankRadius), 0, 0.04], PART_FRAMES.Y_TO_POS_Z),
        surface: { type: "round", radius: 0.015, thickness: 0.09 },
        material: "rubber",
      },
    },
  });

  const saddle: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.04, depth: 0.1 },
      material,
      weight: { type: "measured", kg: scaled(0.25, params.kg ?? 9) },
    },
    ports: {
      stem: partPort([0, -0.02, 0], "base"),
      mount: partPort([0, 0.02, 0], "support"),
    },
    sites: {
      mount: {
        frame: partFrame([0, 0.02, 0]),
        surface: { type: "rectangle", width: 0.1, depth: 0.1 },
        material,
      },
    },
  });

  return A.assemble({
    base: "housing",
    uses: {
      housing: A.use(housing),
      crank: A.use(crank),
      saddle: A.use(saddle),
    },
    joins: {
      turn: A.hinge(A.ref("housing", "crankPivot"), A.ref("crank", "axis"), "endless"),
      lift: A.slide(
        A.ref("housing", "rackGuide"),
        A.ref("saddle", "stem"),
        [0, liftTravel],
        { drive: "follower" },
      ),
    },
    ports: {
      base: A.ref("housing", "base"),
      mount: A.ref("saddle", "mount"),
    },
    sites: {
      rest: A.ref("housing", "rest"),
      grip: A.ref("crank", "grip"),
      mount: A.ref("saddle", "mount"),
    },
    controls: {
      turn: { joint: "turn" },
      lift: { joint: "lift" },
    },
    rig: {
      couplings: [
        {
          type: "sum",
          id: "crankToLift",
          terms: [
            { coordinate: { of: "lift" }, factor: 1 },
            { coordinate: { of: "turn" }, factor: -risePerTurn / 360 },
          ],
          range: { least: 0, most: 0 },
        },
      ],
    },
  });
}
