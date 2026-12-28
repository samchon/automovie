import type {
  AutoMovieModelUnit,
  IAutoMovieModelConstraint,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeRopeStanchions as RopeStanchions } from "../../models/architecture/structure/AutoMovieArchetypeRopeStanchions";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { roundRod } from "../part-templates/roundRod";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import { gripSite } from "./gripSite";
import { pointSite } from "./pointSite";

type Dimension = RopeStanchions.Dimension;
type Measure = IStandingBodies.Measure;

const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  base: "m",
  height: "m",
  length: "m",
  mass: "kg",
  plate: "m",
  post: "m",
  ropeDiameter: "m",
  sag: "m",
};

/** Share of the rope span that stays level enough to grip at the bottom of a sagging rope. */
const LEVEL_SHARE: number = 1 / 9;

/** Declare two freestanding stanchions connected by a straight or sagging rope as a reusable part. */
export function declareRopeStanchionsPart(
  params: RopeStanchions.IPartParams = {},
): IAutoMoviePartAssembly {
  const { sag: statedSag, colors: chosen, ...stated } = params;
  const colors = { ...FIXTURE_COLORS.ropeStanchions, ...chosen };
  const slack: boolean = statedSag !== undefined;
  const measured = "Measure the rope stanchion component in metres.";
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    length: authoredLimit("m", measured),
    height: authoredLimit("m", measured),
    base: authoredLimit("m", measured),
    ropeDiameter: authoredLimit("m", measured),
    post: { ...authoredLimit("m", measured), maximum: "length", open: "both" },
    plate: { ...authoredLimit("m", measured), maximum: "height", open: "both" },
    mass: authoredLimit("kg", "Weigh the rope stanchions in kilograms."),
    ...(slack ? { sag: authoredLimit("m", "The rope hangs below its ends.") } : {}),
  };
  const constraints: IAutoMovieModelConstraint<Dimension>[] = slack
    ? [
        {
          terms: { height: 1, ropeDiameter: -1, sag: -1 },
          minimum: 0,
          reason: "The rope hangs clear of the ground.",
        },
      ]
    : [];
  return declareDrawnPart<Dimension>(
    {
      family: "ropeStanchions",
      units: UNITS,
      limits,
      constraints,
    },
    sized<Dimension>(RopeStanchions.REFERENCE, {
      ...stated,
      ...(slack ? { sag: statedSag } : {}),
    }),
    ({ base, height, length, mass, plate, post, ropeDiameter, sag }) => {
      const baseRadius: Measure = M.times(0.5, base);
      const postRadius: Measure = M.times(0.5, post);
      const ropeRadius: Measure = M.times(0.5, ropeDiameter);
      const postHeight: Measure = M.less(height, plate);
      const run: Measure = M.less(length, post);
      const ropeY: Measure = M.less(height, ropeRadius);
      const solids: Record<string, IStandingBodies.Solid> = {};
      const sites: Record<string, IStandingBodies.ISite> = {};
      for (const [id, end, sign] of [
        ["leftPost", "leftEnd", 1],
        ["rightPost", "rightEnd", -1],
      ] as const) {
        const x: Measure = M.times(0.5 * sign, length);
        solids[`${id}-base`] = {
          shape: roundRod(plate, baseRadius),
          at: [x, 0, baseRadius],
          material: "composite",
          color: colors.base,
          weight: { type: "allocated" },
          drawing: dressOf(FITTING_DETAILS.ropeStanchions, `${id}-base`),
        };
        solids[`${id}-post`] = {
          shape: roundRod(postHeight, postRadius),
          at: [x, plate, baseRadius],
          material: "composite",
          color: colors.post,
          weight: { type: "allocated" },
          drawing: dressOf(FITTING_DETAILS.ropeStanchions, `${id}-post`),
        };
        sites[id] = gripSite(
          height,
          postRadius,
          [x, M.times(0.5, height), baseRadius],
          facing("+z", "+y"),
        );
        sites[end] = pointSite(
          [M.less(x, M.times(sign, postRadius)), ropeY, baseRadius],
          facing("+y"),
        );
      }
      solids.rope = slack
        ? {
            shape: {
              type: "path",
              radius: ropeRadius,
              round: true,
              points: [
                { x: M.times(-0.5, run), y: sag, z: 0 },
                { bow: { x: 0, y: M.times(-1, sag) } },
                { x: M.times(0.5, run), y: sag, z: 0 },
              ],
            },
            at: [0, M.less(ropeY, sag), baseRadius],
            material: "fabric",
            color: colors.rope,
            weight: { type: "allocated" },
          }
        : {
            shape: roundRod(run, ropeRadius),
            at: [M.times(-0.5, run), ropeY, baseRadius],
            turn: facing("+x"),
            material: "fabric",
            color: colors.rope,
            weight: { type: "allocated" },
          };
      sites.rope = gripSite(
        slack ? M.times(LEVEL_SHARE, run) : run,
        ropeRadius,
        [0, slack ? M.less(ropeY, sag) : ropeY, baseRadius],
        facing("+y", "+x"),
      );
      return declareStandingBodies({
        base: "body",
        bodies: { body: { solids, sites } },
        totalKg: mass,
      });
    },
  );
}
