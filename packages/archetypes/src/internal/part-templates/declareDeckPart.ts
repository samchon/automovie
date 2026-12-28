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
 * Declare a marine deck slab with left and right guard rails (ISO 5480 or authored specimen height).
 */
export function declareDeckPart(params: {
  readonly width?: Measure;
  readonly length?: Measure;
  readonly thickness?: Measure;
  readonly railHeight?: Measure;
  readonly guard?: "iso5480" | "specimen";
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const width: Measure = params.width ?? 4.0;
  const length: Measure = params.length ?? 8.0;
  const thickness: Measure = params.thickness ?? 0.12;
  const railHeight: Measure = params.railHeight ?? 1.0;
  const material: string = params.material ?? "wood";
  const halfWidth: Measure = scaled(0.5, width);
  const negHalfWidth: Measure = scaled(-0.5, width);
  const halfThickness: Measure = scaled(0.5, thickness);
  const negHalfThickness: Measure = scaled(-0.5, thickness);

  const deckLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height: thickness, depth: length },
      material,
      weight: { type: "density", kgPerM3: 650 },
    },
    ports: {
      base: partPort([0, negHalfThickness, 0], "base"),
      leftRailMount: partPort([halfWidth, halfThickness, 0], "support"),
      rightRailMount: partPort([negHalfWidth, halfThickness, 0], "support"),
    },
    sites: {
      top: {
        frame: partFrame([0, halfThickness, 0]),
        surface: { type: "rectangle", width, depth: length },
        material,
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const railLeaf = (): IAutoMoviePartLeaf =>
    A.leaf({
      element: {
        shape: { type: "box", width: 0.05, height: railHeight, depth: length },
        material: "steel",
        weight: { type: "density", kgPerM3: 7850 },
      },
      ports: { foot: partPort([0, scaled(-0.5, railHeight), 0], "base") },
      sites: {
        rail: {
          frame: partFrame([0, scaled(0.5, railHeight), 0], PART_FRAMES.Y_TO_POS_Z),
          surface: { type: "round", radius: 0.025, thickness: length },
          material: "steel",
        },
      },
    });

  return A.assemble({
    base: "deck",
    uses: {
      deck: A.use(deckLeaf),
      leftRail: A.use(railLeaf()),
      rightRail: A.use(railLeaf()),
    },
    joins: {
      leftJoin: A.fixed(A.ref("deck", "leftRailMount"), A.ref("leftRail", "foot")),
      rightJoin: A.fixed(A.ref("deck", "rightRailMount"), A.ref("rightRail", "foot")),
    },
    ports: { base: A.ref("deck", "base") },
    sites: {
      top: A.ref("deck", "top"),
      leftRail: A.ref("leftRail", "rail"),
      rightRail: A.ref("rightRail", "rail"),
    },
  });
}
