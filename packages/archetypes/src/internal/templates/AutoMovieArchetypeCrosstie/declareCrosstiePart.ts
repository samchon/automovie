import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeCrosstie } from "../../../templates/architecture/AutoMovieArchetypeCrosstie";
import { CROSSTIE_CONSTANTS } from "./CROSSTIE_CONSTANTS";
const { CROSSTIE_COLORS, CROSSTIE_REFERENCE, CROSSTIE_SIZES, CROSSTIE_UNITS } = CROSSTIE_CONSTANTS;

type Dimension = AutoMovieArchetypeCrosstie.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;

const mul = AutoMovieArchetypeMeasure.product;
const TIE_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.05 });

/** Declare a timber railway crosstie as a reusable part. */
export function declareCrosstiePart(params: AutoMovieArchetypeCrosstie.IPartParams = {}): IAutoMoviePartAssembly {
  const sec = CROSSTIE_SIZES.section[params.section ?? "7x9in"];
  const len = CROSSTIE_SIZES.length[params.tieLength ?? "8ft6in"];
  const height: M = params.height ?? sec.height;
  const width: M = params.width ?? sec.width;
  const length: M = params.length ?? len.length;
  const mass: M = params.mass ?? CROSSTIE_REFERENCE.mass;
  const color = params.colors?.tie ?? CROSSTIE_COLORS.tie;
  const halfW: M = mul([0.5, width]);
  const topSite = AutoMovieArchetypeContact.pad({
    width: length,
    depth: width,
    frame: AutoMovieArchetypeLocalFrame.facing([0, height, halfW], [0, 1, 0], [1, 0, 0]),
  });
  const edgeSite = AutoMovieArchetypeContact.edge({
    length,
    frame: AutoMovieArchetypeLocalFrame.facing([0, height, width], [0, 1, 0], [1, 0, 0]),
  });
  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ height, width, length, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "crosstie",
      units: CROSSTIE_UNITS,
      fixed: numeric,
      limits: {
        height: AutoMovieArchetypeDraw.limitPositive("m", "Measure the crosstie depth in metres."),
        width: AutoMovieArchetypeDraw.limitPositive("m", "Measure the crosstie face in metres."),
        length: AutoMovieArchetypeDraw.limitPositive("m", "Measure the crosstie length in metres."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Weigh the crosstie in kilograms."),
      },
    }),
    uses: {
      frame: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "both" },
            crosstie: { frame: AutoMovieArchetypeLocalFrame.turns([0, mul([0.5, height]), halfW], []), accepts: "support" },
            top: { frame: topSite.frame, accepts: "support" },
            edge: { frame: edgeSite.frame, accepts: "support" },
          },
          { top: topSite, edge: edgeSite },
        ),
      ),
      crosstie: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { shape: { type: "box", width: length, height, depth: width }, material: "wood", color, weight: { type: "allocated", share: 1 } },
          ports: { origin: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "base" } },
          drawing: TIE_DRAWING,
        }),
      ),
    },
    joins: {
      crosstie: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "crosstie"), AutoMovieArchetypePart.ref("crosstie", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      top: AutoMovieArchetypePart.ref("frame", "top"),
      edge: AutoMovieArchetypePart.ref("frame", "edge"),
    },
    sites: {
      top: AutoMovieArchetypePart.ref("frame", "top"),
      edge: AutoMovieArchetypePart.ref("frame", "edge"),
    },
    totalKg: mass,
  });
}
