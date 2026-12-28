import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDrawbridge } from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { DRAWBRIDGE_BUILD } from "../drawbridge/DRAWBRIDGE_BUILD";
import { DRAWBRIDGE_COLORS } from "../drawbridge/DRAWBRIDGE_COLORS";
import { DRAWBRIDGE_REFERENCE } from "../drawbridge/DRAWBRIDGE_REFERENCE";
import { DRAWBRIDGE_UNITS } from "../drawbridge/DRAWBRIDGE_UNITS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import { padSite } from "./padSite";
import { pointSite } from "./pointSite";

type Dimension = AutoMovieArchetypeDrawbridge.Dimension;

/** Parameters for declaring a hinged timber drawbridge as a reusable part. */
export interface IDeclareDrawbridgePartParams
  extends Partial<Record<Dimension, PartMeasure>> {
  /** Plank count, joint gap, gate sill and far ledge overrides over {@link DRAWBRIDGE_BUILD}. */
  readonly build?: Partial<AutoMovieArchetypeDrawbridge.IBuild>;

  /** Color overrides over {@link DRAWBRIDGE_COLORS}. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeDrawbridge.Colored, string>>
  >;
}

/**
 * Declare a timber drawbridge of cross planks on three beams hinged about a
 * round heel timber (`leaf` joint), with `top`, `heel`, `toe`, `leftCorner`
 * and `rightCorner` sites.
 */
export function declareDrawbridgePart(
  params: IDeclareDrawbridgePartParams = {},
): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypeDrawbridge.IBuild = {
    ...DRAWBRIDGE_BUILD,
    ...params.build,
    sill: { ...DRAWBRIDGE_BUILD.sill, ...params.build?.sill },
    rest: { ...DRAWBRIDGE_BUILD.rest, ...params.build?.rest },
  };
  const colors = { ...DRAWBRIDGE_COLORS, ...params.colors };
  const { planks, joint, sill, rest } = build;
  const oakWeight = { type: "density" as const, kgPerM3: MATERIAL_DENSITIES.oak };

  return declareDrawnPart<Dimension>(
    {
      family: "drawbridge",
      units: DRAWBRIDGE_UNITS,
      laws: {
        beamDepth: { operator: "*", left: 1, right: { dimension: "beam" } },
      },
      limits: {
        length: authoredLimit("m", "The drawbridge has a positive length."),
        width: authoredLimit("m", "The drawbridge has a positive width."),
        plank: authoredLimit("m", "Planks have a positive thickness."),
        beam: authoredLimit("m", "Beams have a positive width."),
        beamDepth: authoredLimit("m", "Beams have a positive depth."),
        pin: authoredLimit("m", "The heel pin has a positive diameter."),
        raise: {
          ...authoredLimit("degrees", "The leaf raises up to upright."),
          maximum: 90,
        },
      },
      constraints: [
        {
          terms: { length: 1, pin: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The leaf reaches past the timber that it turns on.",
        },
        {
          terms: { width: 1, beam: -3 },
          minimum: 0,
          reason: "Three beams lie side by side under the planks.",
        },
        {
          terms: { plank: 1, beamDepth: 1, pin: -0.5 },
          minimum: 0,
          reason: "The beams meet the timber that the leaf turns on.",
        },
      ],
    },
    {
      length: params.length ?? DRAWBRIDGE_REFERENCE.length,
      width: params.width ?? DRAWBRIDGE_REFERENCE.width,
      plank: params.plank ?? DRAWBRIDGE_REFERENCE.plank,
      beam: params.beam ?? DRAWBRIDGE_REFERENCE.beam,
      beamDepth: params.beamDepth,
      pin: params.pin ?? DRAWBRIDGE_REFERENCE.pin,
      raise: params.raise ?? DRAWBRIDGE_REFERENCE.raise,
    },
    ({ length, width, plank, beam, beamDepth, pin, raise }) => {
      const radius = M.times(0.5, pin);
      const run = M.less(length, pin);
      const side = M.times(0.5, M.less(width, beam));
      const plankDepth = M.less(M.times(1 / planks, run), joint);
      const beamCenterY = M.times(-1, M.plus(plank, M.times(0.5, beamDepth)));
      const beamCenterZ = M.plus(pin, M.times(0.5, run));
      const under = M.times(-1, M.plus(plank, beamDepth));

      const sillDrawing = dressOf(FITTING_DETAILS.drawbridge, "sill");
      const pinDrawing = dressOf(FITTING_DETAILS.drawbridge, "pin");
      const plankDrawing = dressOf(FITTING_DETAILS.drawbridge, "plank");

      const leafSolids: Record<string, IStandingBodies.Solid> = {
        pin: {
          shape: { type: "cylinder", radius, height: width },
          at: [0, M.times(-1, radius), radius],
          turn: facing("+x", "+y"),
          material: "wood",
          color: colors.pin,
          weight: oakWeight,
          drawing: pinDrawing,
        },
        leftBeam: {
          shape: { type: "box", width: beam, height: beamDepth, depth: run },
          at: [side, beamCenterY, beamCenterZ],
          material: "wood",
          color: colors.beams,
          weight: oakWeight,
          drawing: sillDrawing,
        },
        middleBeam: {
          shape: { type: "box", width: beam, height: beamDepth, depth: run },
          at: [0, beamCenterY, beamCenterZ],
          material: "wood",
          color: colors.beams,
          weight: oakWeight,
          drawing: sillDrawing,
        },
        rightBeam: {
          shape: { type: "box", width: beam, height: beamDepth, depth: run },
          at: [M.times(-1, side), beamCenterY, beamCenterZ],
          material: "wood",
          color: colors.beams,
          weight: oakWeight,
          drawing: sillDrawing,
        },
      };

      const stepZ = M.times(1 / planks, run);
      for (let i = 0; i < planks; i += 1) {
        leafSolids[`plank-${i + 1}`] = {
          shape: { type: "box", width, height: plank, depth: plankDepth },
          at: [0, M.times(-0.5, plank), M.plus(pin, M.times(i + 0.5, stepZ))],
          material: "wood",
          color: colors.planks,
          weight: oakWeight,
          drawing: plankDrawing,
        };
      }

      return declareStandingBodies({
        base: "sills",
        bodies: {
          sills: {
            solids: {
              sill: {
                shape: {
                  type: "box",
                  width,
                  height: sill.height,
                  depth: sill.depth,
                },
                at: [0, -sill.height / 2, -sill.depth / 2],
                material: "wood",
                color: colors.sills,
                weight: oakWeight,
                drawing: sillDrawing,
              },
              rest: {
                shape: {
                  type: "box",
                  width,
                  height: rest.height,
                  depth: rest.depth,
                },
                at: [0, M.less(under, rest.height / 2), M.less(length, rest.depth / 2)],
                material: "wood",
                color: colors.sills,
                weight: oakWeight,
                drawing: sillDrawing,
              },
            },
            sites: {
              heel: pointSite([0, 0, 0]),
            },
          },
          leaf: {
            solids: leafSolids,
            sites: {
              top: padSite([width, length], [0, 0, M.times(0.5, length)]),
              toe: pointSite([0, 0, length]),
              leftCorner: pointSite([side, 0, length]),
              rightCorner: pointSite([M.times(-1, side), 0, length]),
            },
          },
        },
        joints: {
          leaf: {
            type: "hinge",
            parent: "sills",
            child: "leaf",
            at: [0, M.times(-1, radius), radius],
            turn: facing("-x", "+z"),
            range: [0, raise],
          },
        },
      });
    },
  );
}
