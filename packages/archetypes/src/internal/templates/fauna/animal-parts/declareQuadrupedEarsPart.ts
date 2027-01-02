import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedEars } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedEars";
import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypeContact } from "../../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeOutline } from "../../../../primitives/shapes/AutoMovieArchetypeOutline";
import { AutoMovieArchetypePlate } from "../../../../primitives/shapes/AutoMovieArchetypePlate";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/**
 * Pure declarative paired quadruped ear assembly (`leftEar`/`rightEar` hinges + symmetry).
 */
export function declareQuadrupedEarsPart(
  input: AutoMovieArchetypeQuadrupedEars.IPartParams = {},
): IAutoMoviePartAssembly {
  const length = input.length ?? 0.14;
  const width = input.width ?? 0.06;
  const thickness = input.plateThickness ?? 0.012;
  const spacing = input.spacing ?? 0.12;
  const material: string = input.material ?? "hide";

  const halfSpacing = scaled(0.5, spacing);
  const frame = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    leftRoot: partPort([halfSpacing, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
    rightRoot: partPort([scaled(-1, halfSpacing), 0, 0], "support", PART_FRAMES.Y_TO_NEG_X),
  });

  const outline = AutoMovieArchetypeOutline.rectangle({ width, height: length });
  const makeEar = (turn: typeof PART_FRAMES.IDENTITY): IAutoMoviePartLeaf => {
    const plate = AutoMovieArchetypePlate.part({
      outline,
      thickness,
      matter: {
        material,
        color: "#6b4e38",
        weight: { type: "allocated", share: 0.5 },
      },
      drawing: APPARATUS_DRESSES.sheetZ,
    });
    return {
      ...plate,
      ports: {
        ...plate.ports,
        root: partPort([0, scaled(-0.5, length), 0], "base", turn),
        tip: partPort([0, scaled(0.5, length), 0], "support", PART_FRAMES.IDENTITY),
      },
      sites: {
        tip: AutoMovieArchetypeContact.point({
          frame: partPort([0, scaled(0.5, length), 0], "support", PART_FRAMES.IDENTITY).frame,
          material,
        }),
      },
    };
  };

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      leftEar: AutoMovieArchetypePart.use(makeEar(PART_FRAMES.Y_TO_POS_X)),
      rightEar: AutoMovieArchetypePart.use(makeEar(PART_FRAMES.Y_TO_NEG_X)),
    },
    joins: {
      leftEar: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "leftRoot"), AutoMovieArchetypePart.ref("leftEar", "root"), [-45, 45]),
      rightEar: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "rightRoot"), AutoMovieArchetypePart.ref("rightEar", "root"), [-45, 45]),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      leftTip: AutoMovieArchetypePart.ref("leftEar", "tip"),
      rightTip: AutoMovieArchetypePart.ref("rightEar", "tip"),
    },
    sites: {
      leftTip: AutoMovieArchetypePart.ref("leftEar", "tip"),
      rightTip: AutoMovieArchetypePart.ref("rightEar", "tip"),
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
