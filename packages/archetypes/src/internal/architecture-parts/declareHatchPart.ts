import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHatch } from "../../models/architecture/building/AutoMovieArchetypeHatch";
import { MEASURE } from "../authored-measures/MEASURE";
import { HATCH_BANDS } from "../building-openings/HATCH_BANDS";
import { HATCH_COLOR } from "../building-openings/HATCH_COLOR";
import { HATCH_DATA_HATCH } from "../building-openings/HATCH_DATA_HATCH";
import { HATCH_UNITS } from "../building-openings/HATCH_UNITS";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { facing } from "../part-templates/mechanism/facing";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareHatchPartParams } from "./IDeclareHatchPartParams";
import { apertureSite } from "./apertureSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeHatch.Dimension;

/**
 * Declare a steel roof hatch with its four-wall curb at model `Y = 0`,
 * hinged cover turning around `-X`, underside `push` site and fixed `mouth`.
 */
export function declareHatchPart(
  params: IDeclareHatchPartParams = {},
): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypeHatch.IBuild = {
    ...HATCH_DATA_HATCH,
    ...params.build,
  };
  const color: string = params.color ?? HATCH_COLOR;
  const { width, length, curb, wall, cover, swing } = build;
  const walls = MEASURE.times(2, wall);
  const outer = MEASURE.plus(length, walls);
  const end = MEASURE.times(0.5, MEASURE.plus(width, wall));
  const side = MEASURE.times(0.5, MEASURE.plus(length, wall));
  const middle = MEASURE.times(0.5, curb);

  return declareDrawnPart<Dimension>(
    {
      family: "hatch",
      units: HATCH_UNITS,
      bands: params.build === undefined ? HATCH_BANDS : {},
      limits: {
        mass: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "A positive roof hatch mass.",
        },
      },
    },
    { mass: params.mass ?? (params.build === undefined ? undefined : 66.5) },
    ({ mass }) =>
      declareStandingBodies({
        base: "curb",
        totalKg: mass,
        bodies: {
          curb: {
            solids: {
              "curb-ladder": {
                shape: { type: "box", width: outer, height: curb, depth: wall },
                at: [0, middle, end],
                material: "steel",
                color,
                share: 1,
                drawing: dressOf(FIXTURE_DETAILS.hatch, "curb-ladder"),
              },
              "curb-hinge": {
                shape: { type: "box", width: outer, height: curb, depth: wall },
                at: [0, middle, MEASURE.times(-1, end)],
                material: "steel",
                color,
                share: 1,
                drawing: dressOf(FIXTURE_DETAILS.hatch, "curb-hinge"),
              },
              "curb-left": {
                shape: { type: "box", width: wall, height: curb, depth: width },
                at: [side, middle, 0],
                material: "steel",
                color,
                share: 1,
                drawing: dressOf(FIXTURE_DETAILS.hatch, "curb-left"),
              },
              "curb-right": {
                shape: { type: "box", width: wall, height: curb, depth: width },
                at: [MEASURE.times(-1, side), middle, 0],
                material: "steel",
                color,
                share: 1,
                drawing: dressOf(FIXTURE_DETAILS.hatch, "curb-right"),
              },
            },
            ports: {
              mount: { at: [0, 0, 0], accepts: "base" },
            },
            sites: {
              mouth: apertureSite(
                [length, width, wall],
                [0, curb, MEASURE.times(0.5, width)],
                facing("-z", "+x"),
              ),
            },
          },
          cover: {
            solids: {
              cover: {
                shape: {
                  type: "box",
                  width: outer,
                  height: cover,
                  depth: MEASURE.plus(width, walls),
                },
                at: [0, MEASURE.plus(curb, MEASURE.times(0.5, cover)), 0],
                material: "steel",
                color,
                share: 2,
                drawing: dressOf(FIXTURE_DETAILS.hatch, "cover"),
              },
            },
            sites: {
              push: padSite(
                [length, width],
                [0, curb, 0],
                facing("-y", "+x"),
              ),
            },
          },
        },
        joints: {
          hinge: {
            type: "hinge",
            parent: "curb",
            child: "cover",
            at: [0, curb, MEASURE.times(-0.5, MEASURE.plus(width, walls))],
            turn: facing("-x", "+z"),
            range: [0, swing],
          },
        },
      }, { leaves: ["cover"] }),
  );
}
