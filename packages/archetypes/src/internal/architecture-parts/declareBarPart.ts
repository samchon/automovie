import type {
  IAutoMovieModelBand,
  IAutoMovieModelLimit,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeBar } from "../../models/architecture/structure/AutoMovieArchetypeBar";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import { BAR_BANDS } from "../mounted-fixtures/BAR_BANDS";
import { BAR_FORMS } from "../mounted-fixtures/BAR_FORMS";
import { BAR_REFERENCE } from "../mounted-fixtures/BAR_REFERENCE";
import { BAR_UNITS } from "../mounted-fixtures/BAR_UNITS";
import { BAR_WALLS } from "../mounted-fixtures/BAR_WALLS";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { gripSite } from "./gripSite";

type Dimension = AutoMovieArchetypeBar.Dimension;
type Measure = IStandingBodies.Measure;

const KIND_DEFAULTS: Readonly<Record<AutoMovieArchetypeBar.Kind, Readonly<Partial<Record<Dimension, number>>>>> = {
  high: { post: BAR_REFERENCE.post, mass: 60 },
  grab: { gap: BAR_REFERENCE.gap, mass: 2.5 },
  rail: { post: BAR_REFERENCE.post, length: 2, mass: 15 },
};

/** Declare a horizontal bar on two posts or standing off a wall as a reusable part. */
export function declareBarPart(
  params: AutoMovieArchetypeBar.IPartParams = { kind: "high" },
): IAutoMoviePartAssembly {
  const {
    kind = "high",
    form: customForm,
    source = "published",
    wall = "rear",
    colors: chosen,
    ...stated
  } = params;
  const form: AutoMovieArchetypeBar.IForm = customForm ?? BAR_FORMS[kind];
  const hung: boolean = form.held === "wall";
  const colors = { ...FIXTURE_COLORS.bar, ...chosen };
  const bands: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    customForm === undefined && source === "published" ? BAR_BANDS[kind] : {};
  const wallSizes: Readonly<Partial<Record<Dimension, number>>> =
    customForm === undefined && source === "published" && kind === "grab"
      ? (BAR_WALLS.grab?.[wall] ?? {})
      : {};
  const defaults: Readonly<Partial<Record<Dimension, number>>> =
    customForm === undefined
      ? { ...KIND_DEFAULTS[kind], ...wallSizes }
      : hung
        ? { gap: BAR_REFERENCE.gap }
        : { post: BAR_REFERENCE.post };
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    height: authoredLimit("m", "The bar has a height."),
    diameter: authoredLimit("m", "The bar has a diameter."),
    length: authoredLimit("m", "The bar has a length."),
    mass: authoredLimit("kg", "The bar has a mass."),
    ...(hung
      ? { gap: authoredLimit("m", "A hand passes behind the grab bar.") }
      : { post: authoredLimit("m", "The posts have a diameter.") }),
  };
  return declareDrawnPart<Dimension>(
    {
      family: "bar",
      units: BAR_UNITS,
      bands,
      limits,
    },
    sized<Dimension>(defaults, stated),
    ({ height, diameter, length, post, gap, mass }) => {
      const radius: Measure = MEASURE.times(0.5, diameter);
      const barY: Measure = MEASURE.less(height, radius);
      const halfLength: Measure = MEASURE.times(0.5, length);
      const supportRadius: Measure = hung ? radius : MEASURE.times(0.5, post);
      const stubLength: Measure = MEASURE.plus(gap, radius);
      const solids: Record<string, IStandingBodies.Solid> = {
        bar: {
          shape: roundRod(length, radius),
          at: [MEASURE.times(-1, halfLength), barY, 0],
          turn: facing("+x"),
          material: "steel",
          color: colors.bar,
          weight: { type: "allocated" },
          drawing: dressOf(FIXTURE_DETAILS.bar, "bar"),
        },
      };
      for (const [side, sign] of [
        ["left", 1],
        ["right", -1],
      ] as const) {
        const x: Measure = MEASURE.times(sign, halfLength);
        solids[`support-${side}`] = hung
          ? {
              shape: roundRod(stubLength, supportRadius),
              at: [x, barY, 0],
              turn: facing("-z"),
              material: "steel",
              color: colors.support,
              weight: { type: "allocated" },
              drawing: dressOf(FIXTURE_DETAILS.bar, `support-${side}`),
            }
          : {
              shape: roundRod(barY, supportRadius),
              at: [x, 0, 0],
              material: "steel",
              color: colors.support,
              weight: { type: "allocated" },
              drawing: dressOf(FIXTURE_DETAILS.bar, `support-${side}`),
            };
      }
      return declareStandingBodies({
        base: "body",
        bodies: {
          body: {
            solids,
            sites: {
              bar: gripSite(length, radius, [0, barY, 0], facing("+y", "+x")),
            },
          },
        },
        totalKg: mass,
      });
    },
  );
}
