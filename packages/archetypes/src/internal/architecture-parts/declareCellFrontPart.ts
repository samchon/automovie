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
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { dressOf } from "../sport-parts/dressOf";
import { gripSite } from "./gripSite";

type Dimension = AutoMovieArchetypeCellFront.Dimension;

const { FOOT, INCH } = AutoMovieArchetypeUnits;
const DEFAULT_WIDTH: number = 2 * FOOT + 4 * INCH;
const DEFAULT_HEIGHT: number = 8 * FOOT;
const DEFAULT_DIAMETER: number = (7 / 8) * INCH;
const DEFAULT_SPACING: number = 4 * INCH;
const DEFAULT_BRACE: number = 12 * INCH;

/** Parameters for declaring a barred prison cell front as a reusable part. */
export interface IDeclareCellFrontPartParams
  extends Partial<Record<Dimension, PartMeasure>> {
  /** Whether dimensions follow published prison codes or author specimen values. Default `"published"`. */
  readonly source?: AutoMovieArchetypeCellFront.Source;

  /** Color overrides for the bars. */
  readonly colors?: Readonly<Partial<Record<"bars", string>>>;
}

/**
 * Declare a barred prison cell front with upright round bars (`bar1..barN`)
 * braced behind by horizontal steel flat bars at regular intervals.
 */
export function declareCellFrontPart(
  params: IDeclareCellFrontPartParams = {},
): IAutoMoviePartAssembly {
  const specimen: boolean = params.source === "specimen";
  const color: string = params.colors?.bars ?? FIXTURE_COLORS.cellFront.bars;
  const widthNum: number =
    typeof params.width === "number" ? params.width : DEFAULT_WIDTH;
  const heightNum: number =
    typeof params.height === "number" ? params.height : DEFAULT_HEIGHT;
  const diamNum: number =
    typeof params.diameter === "number" ? params.diameter : DEFAULT_DIAMETER;
  const spacingNum: number =
    typeof params.spacing === "number" ? params.spacing : DEFAULT_SPACING;
  const braceNum: number =
    typeof params.brace === "number" ? params.brace : DEFAULT_BRACE;

  const barCount: number = Math.max(
    2,
    Math.floor((widthNum - diamNum) / spacingNum) + 1,
  );
  const braceCount: number = Math.max(
    1,
    Math.floor((heightNum - braceNum) / braceNum) + 1,
  );

  return declareDrawnPart<Dimension>(
    {
      family: "cellFront",
      units: CELL_FRONT_UNITS,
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
    ({ height, diameter, spacing, brace, flat, flatWidth, mass }) => {
      const radius = M.times(0.5, diameter);
      const halfH = M.times(0.5, height);
      const span = M.plus(M.times(barCount - 1, spacing), diameter);
      const flatZ = M.times(-1, M.plus(radius, M.times(0.5, flat)));
      const barDrawing = dressOf(FIXTURE_DETAILS.cellFront, "bar");
      const flatDrawing = dressOf(FIXTURE_DETAILS.cellFront, "flat");

      const solids: Record<string, IStandingBodies.Solid> = {};
      const sites: Record<string, IStandingBodies.ISite> = {};

      for (let i = 0; i < barCount; i += 1) {
        const x = M.times(i - (barCount - 1) / 2, spacing);
        const name = `bar${i + 1}`;
        solids[name] = {
          shape: { type: "cylinder", radius, height },
          at: [x, halfH, 0],
          material: "steel",
          color,
          share: 1,
          drawing: barDrawing,
        };
        sites[name] = gripSite(
          height,
          radius,
          [x, halfH, 0],
          facing("+z", "+y"),
        );
      }

      for (let j = 0; j < braceCount; j += 1) {
        const y = M.times(j + 1, brace);
        solids[`flat${j + 1}`] = {
          shape: {
            type: "box",
            width: span,
            height: flatWidth,
            depth: flat,
          },
          at: [0, y, flatZ],
          material: "steel",
          color,
          share: 0.35,
          drawing: flatDrawing,
        };
      }

      return declareStandingBodies({
        base: "grille",
        totalKg: M.times(barCount, mass),
        bodies: {
          grille: {
            solids,
            ports: {
              mount: { at: [0, 0, 0], accepts: "base" },
            },
            sites,
          },
        },
      });
    },
  );
}
