import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCellFront } from "../../models/architecture/building/AutoMovieArchetypeCellFront";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import { CELL_FRONT_BANDS } from "../mounted-fixtures/CELL_FRONT_BANDS";
import { CELL_FRONT_UNITS } from "../mounted-fixtures/CELL_FRONT_UNITS";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import { FIXTURE_SIZES } from "../mounted-fixtures/FIXTURE_SIZES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { standingRow } from "../part-templates/standingRow";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareCellFrontPartParams } from "./IDeclareCellFrontPartParams";
import { gripSite } from "./gripSite";

type Dimension = AutoMovieArchetypeCellFront.Dimension | "barCount";

const { FOOT, INCH } = AutoMovieArchetypeUnits;
const DEFAULT_WIDTH: number = 2 * FOOT + 4 * INCH;
const DEFAULT_HEIGHT: number = 8 * FOOT;
const DEFAULT_DIAMETER: number = (7 / 8) * INCH;
const DEFAULT_SPACING: number = 4 * INCH;
const DEFAULT_BRACE: number = 12 * INCH;

/**
 * Declare a barred prison cell front with upright round bars (`bar1..barN`)
 * braced behind by horizontal steel flat bars at regular intervals.
 */
export function declareCellFrontPart(
  params: IDeclareCellFrontPartParams = {},
): IAutoMoviePartAssembly {
  const specimen: boolean = params.source === "specimen";
  const color: string = params.colors?.bars ?? FIXTURE_COLORS.cellFront.bars;

  return declareDrawnPart<Dimension>(
    {
      family: "cellFront",
      units: { ...CELL_FRONT_UNITS, barCount: "" },
      laws: {
        barCount: {
          source: "One end bar and one more for each full centre spacing inside the grille.",
          inputs: [
            { dimension: "width", unit: "m" },
            { dimension: "diameter", unit: "m" },
            { dimension: "spacing", unit: "m" },
          ],
          value: {
            operator: "+",
            left: 1,
            right: {
              function: "floor",
              of: {
                operator: "/",
                left: { operator: "-", left: { dimension: "width" }, right: { dimension: "diameter" } },
                right: { dimension: "spacing" },
              },
            },
          },
          unit: "",
        },
      },
      bands: specimen ? {} : CELL_FRONT_BANDS,
      limits: {
        width: authoredLimit("m", "The cell has a width."),
        height: authoredLimit("m", "The grille has a height."),
        diameter: authoredLimit("m", "Each bar has a diameter."),
        spacing: authoredLimit("m", "Neighbouring bars have a centre spacing."),
        brace: authoredLimit("m", "Horizontal braces have a vertical spacing."),
        flat: authoredLimit("m", "The flat bars have a thickness."),
        flatWidth: authoredLimit("m", "The flat bars have a width."),
        mass: authoredLimit("kg", "Each bar has a weight."),
      },
      constraints: [
        {
          terms: { width: 1, spacing: -1, diameter: -1 },
          minimum: 0,
          reason: "A cell front holds at least two bars within the cell's width.",
        },
        {
          terms: { spacing: 1, diameter: -1 },
          minimum: 0,
          open: "minimum",
          reason: "Neighbouring bars stand apart.",
        },
        {
          terms: { brace: 1, flatWidth: -1 },
          minimum: 0,
          open: "minimum",
          reason: "Neighbouring flat bars lie apart.",
        },
        {
          terms: { height: 1, brace: -1 },
          minimum: 0,
          reason: "A flat bar braces the grille below the ceiling.",
        },
      ],
    },
    {
      width: params.width ?? DEFAULT_WIDTH,
      height: params.height ?? (specimen ? DEFAULT_HEIGHT : undefined),
      diameter: params.diameter ?? (specimen ? DEFAULT_DIAMETER : undefined),
      spacing: params.spacing ?? (specimen ? DEFAULT_SPACING : undefined),
      brace: params.brace ?? (specimen ? DEFAULT_BRACE : undefined),
      flat: params.flat ?? (specimen ? (3 / 16) * INCH : undefined),
      flatWidth: params.flatWidth ?? FIXTURE_SIZES.cellFront.flatWidth,
      mass: params.mass ?? 7.5,
    },
    ({ height, diameter, spacing, brace, flat, flatWidth, mass, barCount }) => {
      const radius = M.times(0.5, diameter);
      const halfH = M.times(0.5, height);
      const span = M.plus(M.times(M.less(barCount, 1), spacing), diameter);
      const flatZ = M.times(-1, M.plus(radius, M.times(0.5, flat)));
      const barDrawing = dressOf(FIXTURE_DETAILS.cellFront, "bar");
      const flatDrawing = dressOf(FIXTURE_DETAILS.cellFront, "flat");

      const grips = { bar: { use: "uprights", name: "bar", each: "copy" as const } };
      return declareStandingBodies({
        base: "grille",
        totalKg: M.times(barCount, mass),
        bodies: {
          grille: { ports: { mount: { at: [0, 0, 0], accepts: "base" } } },
        },
        mounts: {
          uprights: {
            body: "grille",
            at: [0, halfH, 0],
            part: standingRow("grille", "bar", {
              shape: { type: "line", along: "x", align: "center" },
              count: barCount,
              spacing,
              first: 1,
            }, {
              shape: { type: "cylinder", radius, height },
              material: "steel",
              color,
              weight: { type: "allocated", share: 1 },
            }, barDrawing, gripSite(height, radius, [0, 0, 0], facing("+z", "+y"))),
          },
          braces: {
            body: "grille",
            at: [0, brace, flatZ],
            part: standingRow("grille", "flat", {
              shape: { type: "line", along: "y", align: "min" },
              count: { function: "floor", of: { operator: "/", left: height, right: brace } },
              spacing: brace,
              first: 1,
            }, {
              shape: { type: "box", width: span, height: flatWidth, depth: flat },
              material: "steel",
              color,
              weight: { type: "allocated", share: 0.35 },
            }, flatDrawing),
          },
        },
        exports: { ports: grips, sites: grips },
      });
    },
  );
}
