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
 * Declare a single-bladed canoe paddle or double-bladed kayak paddle with optional feather joint.
 */
export function declarePaddlePart(params: {
  readonly doubleBladed: boolean;
  readonly length?: Measure;
  readonly bladeWidth?: Measure;
  readonly bladeLength?: Measure;
  readonly shaftRadius?: Measure;
  readonly kg?: Measure;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}): IAutoMoviePartAssembly {
  const length: Measure = params.length ?? (params.doubleBladed ? 2.2 : 1.48);
  const bladeWidth: Measure = params.bladeWidth ?? 0.18;
  const bladeLength: Measure = params.bladeLength ?? 0.48;
  const shaftRadius: Measure = params.shaftRadius ?? 0.015;
  const kg: Measure = params.kg ?? (params.doubleBladed ? 0.95 : 0.68);
  const material: string = params.material ?? "wood";

  if (!params.doubleBladed) {
    const shaft: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: shaftRadius, inner: 0 },
            { y: length, outer: shaftRadius, inner: 0 },
          ],
        },
        material,
        weight: { type: "measured", kg: scaled(0.6, kg) },
      },
      ports: {
        base: partPort([0, 0, 0], "base"),
        bladeMount: partPort([0, 0, 0], "support"),
      },
      sites: {
        grip: {
          frame: partFrame([0, length, 0]),
          surface: { type: "round", radius: 0.018, thickness: 0.11 },
          material,
        },
        shaftGrip: {
          frame: partFrame([0, scaled(0.55, length), 0]),
          surface: { type: "round", radius: shaftRadius, thickness: 0.25 },
          material,
        },
      },
    });
    const blade: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width: bladeWidth, height: bladeLength, depth: 0.014 },
        material,
        weight: { type: "measured", kg: scaled(0.4, kg) },
      },
      ports: { neck: partPort([0, scaled(0.5, bladeLength), 0], "base") },
      sites: {
        tip: {
          frame: partFrame([0, scaled(-0.5, bladeLength), 0], PART_FRAMES.Y_TO_NEG_Y),
          surface: { type: "rectangle", width: bladeWidth, depth: 0.014 },
          material,
        },
      },
      ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
    });
    return A.assemble({
      base: "shaft",
      uses: { shaft: A.use(shaft), blade: A.use(blade) },
      joins: {
        bladeJoin: A.fixed(A.ref("shaft", "bladeMount"), A.ref("blade", "neck")),
      },
      ports: { base: A.ref("shaft", "base") },
      sites: {
        grip: A.ref("shaft", "grip"),
        shaftGrip: A.ref("shaft", "shaftGrip"),
        tip: A.ref("blade", "tip"),
      },
    });
  }

  const halfLength: Measure = scaled(0.5, length);
  const halfShaft = (side: "left" | "right"): IAutoMoviePartLeaf =>
    A.leaf({
      element: {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: shaftRadius, inner: 0 },
            { y: halfLength, outer: shaftRadius, inner: 0 },
          ],
        },
        material,
        weight: { type: "measured", kg: scaled(0.5, kg) },
      },
      ports: {
        ferrule: partPort(
          [0, 0, 0],
          side === "left" ? "base" : "support",
          side === "left" ? PART_FRAMES.Y_TO_POS_X : PART_FRAMES.Y_TO_NEG_X,
        ),
      },
      sites: {
        grip: {
          frame: partFrame([0, scaled(0.35, halfLength), 0]),
          surface: { type: "round", radius: shaftRadius, thickness: 0.16 },
          material,
        },
        tip: {
          frame: partFrame([0, halfLength, 0]),
          surface: { type: "rectangle", width: bladeWidth, depth: bladeLength },
          material,
        },
      },
      ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
    });

  return A.assemble({
    base: "rightHalf",
    uses: {
      rightHalf: A.use(halfShaft("right")),
      leftHalf: A.use(halfShaft("left")),
    },
    joins: {
      feather: A.hinge(
        A.ref("rightHalf", "ferrule"),
        A.ref("leftHalf", "ferrule"),
        [-90, 90],
      ),
    },
    ports: { base: A.ref("rightHalf", "ferrule") },
    controls: { feather: { joint: "feather" } },
    sites: {
      leftGrip: A.ref("leftHalf", "grip"),
      rightGrip: A.ref("rightHalf", "grip"),
      leftTip: A.ref("leftHalf", "tip"),
      rightTip: A.ref("rightHalf", "tip"),
    },
  });
}
