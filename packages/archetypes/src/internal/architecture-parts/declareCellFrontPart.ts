import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCellFront } from "../../models/architecture/building/AutoMovieArchetypeCellFront";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import { CELL_FRONT_BANDS } from "../mounted-fixtures/CELL_FRONT_BANDS";
import { CELL_FRONT_FIT } from "../mounted-fixtures/CELL_FRONT_FIT";
import { CELL_FRONT_REFERENCE } from "../mounted-fixtures/CELL_FRONT_REFERENCE";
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

const UNITS = { ...CELL_FRONT_UNITS, barCount: "" } as const;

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
      units: UNITS,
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
      choices: {
        source: specimenChoice<Dimension>(params.source, CELL_FRONT_BANDS, UNITS),
      },
      limits: {
        width: authoredLimit("m", "The cell has a width."),
        flatWidth: authoredLimit("m", "The flat bars have a width."),
        mass: authoredLimit("kg", "Each bar has a weight."),
      },
      constraints: CELL_FRONT_FIT,
    },
    {
      width: params.width ?? CELL_FRONT_REFERENCE.width,
      height: params.height ?? (specimen ? CELL_FRONT_BANDS.height!.value : undefined),
      diameter: params.diameter ?? (specimen ? CELL_FRONT_BANDS.diameter!.value : undefined),
      spacing: params.spacing ?? (specimen ? CELL_FRONT_BANDS.spacing!.value : undefined),
      brace: params.brace ?? (specimen ? CELL_FRONT_BANDS.brace!.value : undefined),
      flat: params.flat ?? (specimen ? CELL_FRONT_BANDS.flat!.value : undefined),
      flatWidth: params.flatWidth ?? FIXTURE_SIZES.cellFront.flatWidth,
      mass: params.mass ?? CELL_FRONT_REFERENCE.mass,
    },
    ({ height, diameter, spacing, brace, flat, flatWidth, mass, barCount }) => {
      const radius = MEASURE.times(0.5, diameter);
      const halfH = MEASURE.times(0.5, height);
      const span = MEASURE.plus(MEASURE.times(MEASURE.less(barCount, 1), spacing), diameter);
      const flatZ = MEASURE.times(-1, MEASURE.plus(radius, MEASURE.times(0.5, flat)));
      const barDrawing = dressOf(FIXTURE_DETAILS.cellFront, "bar");
      const flatDrawing = dressOf(FIXTURE_DETAILS.cellFront, "flat");

      const grips = { bar: { use: "uprights", name: "bar", each: "copy" as const } };
      return declareStandingBodies({
        base: "grille",
        totalKg: MEASURE.times(barCount, mass),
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
              shape: {
                type: "line", along: "y", align: "min",
                length: MEASURE.less(MEASURE.less(height, brace), MEASURE.times(0.5, flatWidth)),
              },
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
