import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeDrawbridge } from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { countLimit } from "../authored-measures/countLimit";
import { DRAWBRIDGE_BUILD } from "../drawbridge/DRAWBRIDGE_BUILD";
import { DRAWBRIDGE_COLORS } from "../drawbridge/DRAWBRIDGE_COLORS";
import { DRAWBRIDGE_REFERENCE } from "../drawbridge/DRAWBRIDGE_REFERENCE";
import { DRAWBRIDGE_UNITS } from "../drawbridge/DRAWBRIDGE_UNITS";
import { drawbridgeFit } from "../drawbridge/drawbridgeFit";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { standingRow } from "../part-templates/standingRow";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareDrawbridgePartParams } from "./IDeclareDrawbridgePartParams";
import { padSite } from "./padSite";
import { pointSite } from "./pointSite";

type Dimension = AutoMovieArchetypeDrawbridge.Dimension | "planks";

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
  const { sill, rest } = build;
  const oakWeight = { type: "density" as const, kgPerM3: MATERIAL_DENSITIES.oak };

  return declareDrawnPart<Dimension>(
    {
      family: "drawbridge",
      units: { ...DRAWBRIDGE_UNITS, planks: "" },
      laws: {
        beamDepth: { operator: "*", left: 1, right: { dimension: "beam" } },
      },
      limits: {
        planks: countLimit(1, "Planks carry who crosses the bridge.", MOST_COPIES),
        joint: { unit: "m", minimum: 0, maximum: null, source: "The planks must not overlap." },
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
      constraints: drawbridgeFit(build.joint),
    },
    {
      planks: build.planks,
      joint: build.joint,
      length: params.length ?? DRAWBRIDGE_REFERENCE.length,
      width: params.width ?? DRAWBRIDGE_REFERENCE.width,
      plank: params.plank ?? DRAWBRIDGE_REFERENCE.plank,
      beam: params.beam ?? DRAWBRIDGE_REFERENCE.beam,
      beamDepth: params.beamDepth,
      pin: params.pin ?? DRAWBRIDGE_REFERENCE.pin,
      raise: params.raise ?? DRAWBRIDGE_REFERENCE.raise,
    },
    ({ length, width, plank, beam, beamDepth, pin, raise, joint, planks }) => {
      const radius = MEASURE.times(0.5, pin);
      const run = MEASURE.less(length, pin);
      const side = MEASURE.times(0.5, MEASURE.less(width, beam));
      const plankDepth = MEASURE.less({ operator: "/", left: run, right: planks }, joint);
      const beamCenterY = MEASURE.times(-1, MEASURE.plus(plank, MEASURE.times(0.5, beamDepth)));
      const beamCenterZ = MEASURE.plus(pin, MEASURE.times(0.5, run));
      const under = MEASURE.times(-1, MEASURE.plus(plank, beamDepth));

      const sillDrawing = dressOf(FITTING_DETAILS.drawbridge, "sill");
      const pinDrawing = dressOf(FITTING_DETAILS.drawbridge, "pin");
      const plankDrawing = dressOf(FITTING_DETAILS.drawbridge, "plank");

      const leafSolids: Record<string, IStandingBodies.Solid> = {
        pin: {
          shape: { type: "cylinder", radius, height: width },
          at: [0, MEASURE.times(-1, radius), radius],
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
          at: [MEASURE.times(-1, side), beamCenterY, beamCenterZ],
          material: "wood",
          color: colors.beams,
          weight: oakWeight,
          drawing: sillDrawing,
        },
      };

      const deck = standingRow(
        "leaf",
        "plank",
        {
          shape: { type: "line", along: "z", align: "min", length: run, space: "around" },
          count: planks,
          least: 0,
          first: 1,
        },
        {
          shape: { type: "box", width, height: plank, depth: plankDepth },
          material: "wood",
          color: colors.planks,
          weight: oakWeight,
        },
        plankDrawing,
      );

      const top = {
        use: "leaf",
        name: "top",
        enabled: { operator: ">", left: planks, right: 0 },
      } as const;
      return declareStandingBodies({
        exports: { ports: { top }, sites: { top } },
        base: "sills",
        rig: { symmetries: sidesAlike([["leftCorner", "rightCorner"]]) },
        mounts: {
          planks: { body: "leaf", part: deck, at: [0, MEASURE.times(-0.5, plank), pin] },
        },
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
                at: [0, MEASURE.times(-0.5, sill.height), MEASURE.times(-0.5, sill.depth)],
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
                at: [0, MEASURE.less(under, MEASURE.times(0.5, rest.height)), MEASURE.less(length, MEASURE.times(0.5, rest.depth))],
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
              top: padSite([width, length], [0, 0, MEASURE.times(0.5, length)]),
              toe: pointSite([0, 0, length]),
              leftCorner: pointSite([side, 0, length]),
              rightCorner: pointSite([MEASURE.times(-1, side), 0, length]),
            },
          },
        },
        joints: {
          leaf: {
            type: "hinge",
            parent: "sills",
            child: "leaf",
            at: [0, MEASURE.times(-1, radius), radius],
            turn: facing("-x", "+z"),
            range: [0, raise],
          },
        },
      }, { leaves: ["leaf"] });
    },
  );
}
