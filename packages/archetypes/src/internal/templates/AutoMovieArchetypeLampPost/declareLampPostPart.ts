import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeLampPost } from "../../../templates/architecture/AutoMovieArchetypeLampPost";
import { LAMP_POST_CONSTANTS } from "./LAMP_POST_CONSTANTS";
const { LAMP_POST_BANDS, LAMP_POST_COLORS, LAMP_POST_REFERENCE, LAMP_POST_UNITS } = LAMP_POST_CONSTANTS;

type Dimension = AutoMovieArchetypeLampPost.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const BASE_DRAWING = AutoMovieArchetypeFinish.turned({ meridian: [[1, 0], [1, 0.85], [0.7, 1]] });
const LUMINAIRE_DRAWING = AutoMovieArchetypeFinish.turned({ meridian: [[0.5, 0], [1, 0.3], [1, 0.8], [0.3, 1], [0, 1]] });

function rodLeaf(length: M, lowR: M, highR: M, color: string, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "tube", stations: [{ y: 0, outer: lowR }, { y: length, outer: highR }] },
      material: "composite",
      color,
      weight: { type: "allocated", share: 1 },
    },
    ports: { origin: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/** Declare a lamp post with ground base, tapered shaft and post-top luminaire. */
export function declareLampPostPart(params: AutoMovieArchetypeLampPost.IPartParams = {}): IAutoMoviePartAssembly {
  const colors = { ...LAMP_POST_COLORS, ...params.colors };
  const base: M = params.base ?? LAMP_POST_BANDS.base!.value;
  const baseHeight: M = params.baseHeight ?? LAMP_POST_BANDS.baseHeight!.value;
  const diameter: M = params.diameter ?? LAMP_POST_BANDS.diameter!.value;
  const top: M = params.top ?? LAMP_POST_BANDS.top!.value;
  const head: M = params.head ?? LAMP_POST_BANDS.head!.value;
  const headHeight: M = params.headHeight ?? LAMP_POST_BANDS.headHeight!.value;
  const height: M = params.height ?? LAMP_POST_BANDS.height!.value;
  const mass: M = params.mass ?? LAMP_POST_REFERENCE.mass;

  const shaftHeight: M = diff(height, baseHeight);
  const postSite = AutoMovieArchetypeContact.grip({
    length: shaftHeight,
    radius: mul([0.5, diameter]),
    frame: AutoMovieArchetypeLocalFrame.facing([0, sum([baseHeight, mul([0.5, shaftHeight])]), 0], [0, 0, 1], [0, 1, 0]),
  });
  const lightSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, sum([height, mul([0.5, headHeight])]), 0], [0, 1, 0], [1, 0, 0]),
  });

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ base, baseHeight, diameter, head, headHeight, height, mass, top })) {
    if (typeof v === "number") numeric[k] = v;
  }
  const constraints: readonly IAutoMovieModelConstraint<Dimension>[] = [
    { terms: { height: 1, baseHeight: -1 }, minimum: 0, open: "minimum", reason: "The shaft rises out of its base." },
  ];

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "lampPost",
      units: LAMP_POST_UNITS,
      bands: LAMP_POST_BANDS,
      fixed: numeric,
      constraints,
      limits: { mass: AutoMovieArchetypeDraw.limitPositive("kg", "The lamp post has a mass.") },
    }),
    uses: {
      frame: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "both" },
            baseCol: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "support" },
            shaft: { frame: AutoMovieArchetypeLocalFrame.turns([0, baseHeight, 0], []), accepts: "support" },
            luminaire: { frame: AutoMovieArchetypeLocalFrame.turns([0, height, 0], []), accepts: "support" },
            post: { frame: postSite.frame, accepts: "support" },
            light: { frame: lightSite.frame, accepts: "support" },
          },
          { post: postSite, light: lightSite },
        ),
      ),
      baseCol: AutoMovieArchetypePart.use(rodLeaf(baseHeight, mul([0.5, base]), mul([0.5, base]), colors.post, BASE_DRAWING)),
      shaft: AutoMovieArchetypePart.use(rodLeaf(shaftHeight, mul([0.5, diameter]), mul([0.5, top]), colors.post)),
      luminaire: AutoMovieArchetypePart.use(rodLeaf(headHeight, mul([0.5, head]), mul([0.5, head]), colors.luminaire, LUMINAIRE_DRAWING)),
    },
    joins: {
      baseCol: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "baseCol"), AutoMovieArchetypePart.ref("baseCol", "origin")),
      shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shaft"), AutoMovieArchetypePart.ref("shaft", "origin")),
      luminaire: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "luminaire"), AutoMovieArchetypePart.ref("luminaire", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      post: AutoMovieArchetypePart.ref("frame", "post"),
      light: AutoMovieArchetypePart.ref("frame", "light"),
    },
    sites: {
      post: AutoMovieArchetypePart.ref("frame", "post"),
      light: AutoMovieArchetypePart.ref("frame", "light"),
    },
    totalKg: mass,
  });
}
