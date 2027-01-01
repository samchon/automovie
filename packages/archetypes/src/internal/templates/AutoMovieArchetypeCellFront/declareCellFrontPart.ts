import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCourse } from "../../../templates/mechanisms/AutoMovieArchetypeCourse";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeCellFront } from "../../../templates/architecture/AutoMovieArchetypeCellFront";
import { CELL_FRONT_CONSTANTS } from "./CELL_FRONT_CONSTANTS";
const { CELL_FRONT_BANDS, CELL_FRONT_COLORS, CELL_FRONT_REFERENCE, CELL_FRONT_UNITS } = CELL_FRONT_CONSTANTS;

type DrawDim = AutoMovieArchetypeCellFront.Dimension | "barCount";
type M = IAutoMovieModelDeclaration.IExpression<string>;

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const BAR_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[0.92, 0], [1, 0.04], [1, 0.96], [0.92, 1]],
});
const FLAT_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.08 });

/** Declare a barred prison cell front with course-repeated upright bars and horizontal flat braces. */
export function declareCellFrontPart(params: AutoMovieArchetypeCellFront.IPartParams = {}): IAutoMoviePartAssembly {
  const b = CELL_FRONT_BANDS;
  const r = CELL_FRONT_REFERENCE;
  const specimen = params.source === "specimen";
  const color = params.colors?.bars ?? CELL_FRONT_COLORS.bars;

  const width: M = params.width ?? r.width;
  const height: M = params.height ?? b.height!.value;
  const diameter: M = params.diameter ?? b.diameter!.value;
  const spacing: M = params.spacing ?? b.spacing!.value;
  const brace: M = params.brace ?? b.brace!.value;
  const flat: M = params.flat ?? b.flat!.value;
  const flatWidth: M = params.flatWidth ?? r.flatWidth;
  const mass: M = params.mass ?? r.mass;

  const barCount: M = sum([1, AutoMovieArchetypeMeasure.floor(AutoMovieArchetypeMeasure.ratio(diff(width, diameter), spacing))]);
  const radius: M = mul([0.5, diameter]);
  const halfH: M = mul([0.5, height]);
  const span: M = sum([mul([diff(barCount, 1), spacing]), diameter]);
  const flatZ: M = mul([-1, sum([radius, mul([0.5, flat])])]);
  const barSite = AutoMovieArchetypeContact.grip({
    length: height,
    radius,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [0, 1, 0]),
  });

  const barLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "cylinder", radius, height },
      material: "steel",
      color,
      weight: { type: "allocated", share: 1 },
    },
    ports: { origin: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "base" }, bar: { frame: barSite.frame, accepts: "support" } },
    sites: { bar: barSite },
    drawing: BAR_DRAWING,
  });
  const flatLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: span, height: flatWidth, depth: flat },
      material: "steel",
      color,
      weight: { type: "allocated", share: 0.35 },
    },
    ports: { origin: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "base" } },
    drawing: FLAT_DRAWING,
  });

  const constraints: readonly IAutoMovieModelConstraint<DrawDim>[] = [
    { terms: { width: 1, spacing: -1, diameter: -1 }, minimum: 0, reason: "a cell front holds at least two bars within the cell's width" },
    { terms: { spacing: 1, diameter: -1 }, minimum: 0, open: "minimum", reason: "Neighbouring bars stand apart." },
    { terms: { brace: 1, flatWidth: -1 }, minimum: 0, open: "minimum", reason: "Neighbouring flat bars lie apart." },
    { terms: { height: 1, brace: -1, flatWidth: -0.5 }, minimum: 0, open: "minimum", reason: "A flat bar braces the grille below the ceiling." },
  ];
  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ width, height, diameter, spacing, brace, flat, flatWidth, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }

  return AutoMovieArchetypePart.assemble({
    base: "grille",
    draw: AutoMovieArchetypeDraw.draw<DrawDim>({
      family: "cellFront",
      units: { ...CELL_FRONT_UNITS, barCount: "" },
      bands: specimen ? {} : CELL_FRONT_BANDS,
      fixed: numeric,
      laws: { barCount: AutoMovieArchetypeMeasure.sum([1, AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.quantity<DrawDim>("width"), AutoMovieArchetypeMeasure.quantity<DrawDim>("diameter")), AutoMovieArchetypeMeasure.quantity<DrawDim>("spacing"))]) },
      limits: {
        width: AutoMovieArchetypeDraw.limitPositive("m", "The cell has a width."),
        flatWidth: AutoMovieArchetypeDraw.limitPositive("m", "The flat bars have a width."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Each bar has a weight."),
      },
      constraints,
    }),
    uses: {
      grille: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          base: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "both" },
          uprights: { frame: AutoMovieArchetypeLocalFrame.turns([0, halfH, 0], []), accepts: "support" },
          braces: { frame: AutoMovieArchetypeLocalFrame.turns([0, brace, flatZ], []), accepts: "support" },
        }),
      ),
      uprights: AutoMovieArchetypePart.use(AutoMovieArchetypeCourse.part({
        member: AutoMovieArchetypePart.use(barLeaf),
        course: {
          shape: { type: "line", along: "x", align: "center" },
          count: barCount,
          spacing,
          first: 1,
        },
        publish: { ports: { bar: "bar" }, sites: { bar: "bar" } },
      })),
      braces: AutoMovieArchetypePart.use(AutoMovieArchetypeCourse.part({
        member: AutoMovieArchetypePart.use(flatLeaf),
        course: {
          shape: { type: "line", along: "y", align: "min", length: diff(diff(height, brace), mul([0.5, flatWidth])) },
          spacing: brace,
          first: 1,
        },
      })),
    },
    joins: {
      uprights: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("grille", "uprights"), AutoMovieArchetypePart.ref("uprights", "base")),
      braces: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("grille", "braces"), AutoMovieArchetypePart.ref("braces", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("grille", "base"),
      bar: { use: "uprights", name: "bar", each: "copy" },
    },
    sites: {
      bar: { use: "uprights", name: "bar", each: "copy" },
    },
    totalKg: mul([barCount, mass]),
  });
}
