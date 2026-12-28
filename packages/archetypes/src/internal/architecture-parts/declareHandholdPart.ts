import type {
  IAutoMovieModelBand,
  IAutoMovieModelLimit,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandhold as Handhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { HANDHOLD_BANDS } from "../building-access/HANDHOLD_BANDS";
import { HANDHOLD_BUILD } from "../building-access/HANDHOLD_BUILD";
import { HANDHOLD_COLORS } from "../building-access/HANDHOLD_COLORS";
import { HANDHOLD_STRAPS } from "../building-access/HANDHOLD_STRAPS";
import { HANDHOLD_UNITS } from "../building-access/HANDHOLD_UNITS";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { catalogued } from "../part-templates/mechanism/catalogued";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { roundRod } from "../part-templates/roundRod";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { gripSite } from "./gripSite";

type Dimension = Handhold.Dimension;
type Measure = IStandingBodies.Measure;

/** Declare a transit grab pole or hanging strap on an overhead rail as a reusable part. */
export function declareHandholdPart(
  params: Handhold.IPartParams = { kind: "pole" },
): IAutoMoviePartAssembly {
  const {
    kind = "pole",
    strap,
    sizes = "published",
    build: buildOverrides,
    colors: chosen,
    ...stated
  } = params;
  const build = { ...HANDHOLD_BUILD, ...buildOverrides };
  const colors = { ...HANDHOLD_COLORS, ...chosen };
  const bands: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    sizes === "published" ? HANDHOLD_BANDS[kind] : {};
  const defaults: Readonly<Partial<Record<Dimension, number>>> =
    kind === "pole"
      ? { mass: 3 }
      : {
          run: 0.4,
          tape: 0.02,
          ...(sizes === "published"
            ? catalogued(HANDHOLD_STRAPS, strap).figures
            : {}),
        };
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    height: authoredLimit("m", "The handhold has a height."),
    diameter: authoredLimit("m", "The pole or rail has a diameter."),
    mass: authoredLimit("kg", "The handhold has a mass."),
    ...(kind === "strap"
      ? {
          length: authoredLimit("m", "The hanging strap has a length."),
          run: authoredLimit("m", "The overhead rail has a span."),
          tape: authoredLimit("m", "The strap tape has a width."),
        }
      : {}),
  };
  return declareDrawnPart<Dimension>(
    {
      family: "handhold",
      units: HANDHOLD_UNITS,
      bands,
      limits,
      constraints:
        kind === "strap"
          ? [
              {
                terms: { length: 1 },
                minimum: build.loop,
                open: "minimum",
                reason: "The strap rises above its loop.",
              },
              {
                terms: { height: 1, length: -1 },
                minimum: 0,
                open: "minimum",
                reason: "The hanging strap clears the floor.",
              },
            ]
          : [],
    },
    sized<Dimension>(defaults, stated),
    ({ height, diameter, length, run, tape, mass }) => {
      const radius: Measure = M.times(0.5, diameter);
      if (kind === "pole") {
        return declareStandingBodies({
          base: "body",
          bodies: {
            body: {
              solids: {
                pole: {
                  shape: roundRod(height, radius),
                  material: "steel",
                  color: colors.pole,
                  weight: { type: "allocated" },
                  drawing: dressOf(FIXTURE_DETAILS.handhold, "pole"),
                },
              },
              sites: {
                pole: gripSite(height, radius, [0, M.times(0.5, height), 0], facing("+z", "+y")),
              },
            },
          },
          totalKg: mass,
        });
      }
      const strapSpan: Measure = M.less(length, build.loop);
      const loopTopY: Measure = M.less(height, strapSpan);
      const gripY: Measure = M.less(height, length);
      const clampWidth: Measure = M.times(build.clampWidth, tape);
      const halfOpen: number = 0.5 * build.opening;
      const tapeRadius: Measure = M.times(0.5, tape);
      return declareStandingBodies({
        base: "body",
        bodies: {
          body: {
            solids: {
              rail: {
                shape: roundRod(run, radius),
                at: [M.times(-0.5, run), height, 0],
                turn: facing("+x"),
                material: "steel",
                color: colors.rail,
                weight: { type: "allocated" },
                drawing: dressOf(FIXTURE_DETAILS.handhold, "rail"),
              },
            },
            sites: {
              rail: gripSite(run, radius, [0, height, 0], facing("+z", "+x")),
            },
          },
          swing: {
            solids: {
              clamp: {
                shape: roundRod(clampWidth, M.plus(radius, build.clamp), M.plus(radius, build.clamp), radius),
                at: [M.times(-0.5, clampWidth), height, 0],
                turn: facing("+x"),
                material: "composite",
                color: colors.strap,
                weight: { type: "allocated" },
                drawing: dressOf(FIXTURE_DETAILS.handhold, "clamp"),
              },
              strap: {
                shape: { type: "box", width: tape, height: strapSpan, depth: tape },
                at: [0, M.less(height, M.times(0.5, strapSpan)), 0],
                material: "composite",
                color: colors.strap,
                weight: { type: "allocated" },
              },
              "loop-left": {
                ...strutBetween([0, loopTopY, 0], [halfOpen, gripY, 0], tapeRadius),
                material: "composite",
                color: colors.strap,
                weight: { type: "allocated" },
              },
              "loop-right": {
                ...strutBetween([0, loopTopY, 0], [-halfOpen, gripY, 0], tapeRadius),
                material: "composite",
                color: colors.strap,
                weight: { type: "allocated" },
              },
              grip: {
                shape: roundRod(build.opening, tapeRadius),
                at: [-halfOpen, gripY, 0],
                turn: facing("+x"),
                material: "composite",
                color: colors.strap,
                weight: { type: "allocated" },
                drawing: dressOf(FIXTURE_DETAILS.handhold, "grip"),
              },
            },
            sites: {
              strap: {
                at: [0, gripY, 0],
                turn: facing("+z", "+x"),
                surface: { type: "span", length: build.opening, radius: tapeRadius },
                width: build.opening,
              },
            },
          },
        },
        joints: {
          swing: {
            type: "hinge",
            parent: "body",
            child: "swing",
            at: [0, height, 0],
            turn: facing("-x", "-y"),
            range: [-build.swing, build.swing],
          },
        },
        totalKg: mass,
      });
    },
  );
}
