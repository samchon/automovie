import { TISSUE_REFERENCE } from "./TISSUE_REFERENCE";
import { TISSUE_COLORS } from "./TISSUE_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTissue } from "../../../templates/props/household/AutoMovieArchetypeTissue";

type M = IAutoMovieModelDeclaration.IExpression<string>;

const PLIES = 0.037;
const PADS = 0.02;

/** One tissue that lies flat and loose with grip and working face. */
export function declareTissuePart(
  params: AutoMovieArchetypeTissue.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeTissue.REFERENCE = TISSUE_REFERENCE;
  const colors: typeof AutoMovieArchetypeTissue.COLORS = TISSUE_COLORS;
  const width: M = params.width ?? reference.width;
  const length: M = params.length ?? reference.length;
  const thickness: M = params.thickness ?? reference.thickness;
  const kg: M = params.kg ?? AutoMovieArchetypeMeasure.product([PLIES, width, length]);
  const halfW = AutoMovieArchetypeMeasure.product([0.5, width]);
  const halfL = AutoMovieArchetypeMeasure.product([0.5, length]);
  const halfT = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const minusW = AutoMovieArchetypeMeasure.product([-0.5, width]);
  const minusL = AutoMovieArchetypeMeasure.product([-0.5, length]);
  const shape: IAutoMoviePartLeaf["element"]["shape"] = {
    type: "convex",
    points: [
      { x: minusW, y: 0, z: minusL },
      { x: minusW, y: 0, z: halfL },
      { x: halfW, y: 0, z: minusL },
      { x: halfW, y: 0, z: halfL },
      { x: minusW, y: thickness, z: minusL },
      { x: minusW, y: thickness, z: halfL },
      { x: halfW, y: thickness, z: minusL },
      { x: halfW, y: thickness, z: halfL },
    ],
  };
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const grip = AutoMovieArchetypeContact.handle({
    frame: AutoMovieArchetypeLocalFrame.turns([0, halfT, 0], []),
    length: PADS,
    radius: halfT,
  });
  const face = AutoMovieArchetypeContact.face({
    frame: AutoMovieArchetypeLocalFrame.turns([0, thickness, 0], []),
    width,
    depth: length,
  });
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    grip: { frame: grip.frame, accepts: "both" },
    face: { frame: face.frame, accepts: "both" },
  };
  const leaf = AutoMovieArchetypePart.leaf({
    element: {
      shape,
      material: "paper",
      color: params.colors?.sheet ?? colors.sheet,
      weight: { type: "measured", kg },
    },
    ports,
    sites: { grip, face },
    ...(params.sheet === undefined
      ? {}
      : {
          yields: {
            type: "sheet" as const,
            fabric: params.sheet.fabric,
            along: "z" as const,
            source: params.sheet.source,
          },
        }),
  });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(leaf) },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      face: AutoMovieArchetypePart.ref("body", "face"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      face: AutoMovieArchetypePart.ref("body", "face"),
    },
  });
}
