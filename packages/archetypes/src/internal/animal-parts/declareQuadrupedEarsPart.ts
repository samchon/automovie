import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/**
 * Pure declarative paired quadruped ear assembly (`leftEar`/`rightEar` hinges + symmetry).
 */
export function declareQuadrupedEarsPart(input: {
  readonly length?: PartMeasure;
  readonly width?: PartMeasure;
  readonly plateThickness?: PartMeasure;
  readonly spacing?: PartMeasure;
  readonly massKg?: number;
  readonly material?: string;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 0.14;
  const width = input.width ?? 0.06;
  const thickness = input.plateThickness ?? 0.012;
  const spacing = input.spacing ?? 0.12;
  const material: string = input.material ?? "hide";

  const halfSpacing = scaled(0.5, spacing);
  const frame = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    leftRoot: partPort([halfSpacing, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
    rightRoot: partPort([scaled(-1, halfSpacing), 0, 0], "support", PART_FRAMES.Y_TO_NEG_X),
  });

  const makeEar = (turn: typeof PART_FRAMES.IDENTITY): IAutoMoviePartLeaf =>
    A.leaf({
      element: {
        shape: { type: "box", width, height: length, depth: thickness },
        material,
        color: "#6b4e38",
        weight: { type: "allocated", share: 0.5 },
      },
      ports: {
        root: partPort([0, scaled(-0.5, length), 0], "base", turn),
        tip: partPort([0, scaled(0.5, length), 0], "support", PART_FRAMES.IDENTITY),
      },
      drawing: APPARATUS_DRESSES.sheetZ,
    });

  return A.assemble({
    base: "frame",
    uses: {
      frame: A.use(frame),
      leftEar: A.use(makeEar(PART_FRAMES.Y_TO_POS_X)),
      rightEar: A.use(makeEar(PART_FRAMES.Y_TO_NEG_X)),
    },
    joins: {
      leftEar: A.hinge(A.ref("frame", "leftRoot"), A.ref("leftEar", "root"), [-45, 45]),
      rightEar: A.hinge(A.ref("frame", "rightRoot"), A.ref("rightEar", "root"), [-45, 45]),
    },
    ports: {
      base: A.ref("frame", "base"),
      leftTip: A.ref("leftEar", "tip"),
      rightTip: A.ref("rightEar", "tip"),
    },
    controls: {
      leftEar: { joint: "leftEar" },
      rightEar: { joint: "rightEar" },
    },
    totalKg: input.massKg ?? 0.15,
    rig: {
      symmetries: [
        declareMirrorSymmetry([["leftEar", "rightEar"]], ["leftEar", "rightEar"]),
      ],
    },
  });
}
