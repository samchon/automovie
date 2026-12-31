import type {
  AutoMovieModelUnit,
  IAutoMovieModelConstraint,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { AutoMovieArchetypeRopeStanchions } from "../../models/architecture/structure/AutoMovieArchetypeRopeStanchions";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import { saggingRope } from "../mounted-fixtures/saggingRope";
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

type Dimension = AutoMovieArchetypeRopeStanchions.Dimension | "gripLength";
type Measure = IStandingBodies.Measure;

const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  base: "m",
  gripLength: "m",
  height: "m",
  length: "m",
  mass: "kg",
  plate: "m",
  post: "m",
  ropeDiameter: "m",
  sag: "m",
};

/** Reference hand grip span at the bottom of a sagging rope, metres. */
const DEFAULT_SAG_GRIP: number = 0.1;

/** Declare two freestanding stanchions connected by a straight or sagging rope as a reusable part. */
export function declareRopeStanchionsPart(
  params: AutoMovieArchetypeRopeStanchions.IPartParams = {},
): IAutoMoviePartAssembly {
  const { sag: statedSag, gripLength: statedGrip, colors: chosen, ...stated } = params;
  const colors = { ...FIXTURE_COLORS.ropeStanchions, ...chosen };
  const slack: boolean = statedSag !== undefined;
  const measured = "Measure the rope stanchion component in metres.";
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    length: authoredLimit("m", measured),
    height: authoredLimit("m", measured),
    base: authoredLimit("m", measured),
    ropeDiameter: authoredLimit("m", measured),
    gripLength: authoredLimit("m", "Measure the rope grip span in metres."),
    post: { ...authoredLimit("m", measured), maximum: "length", open: "both" },
    plate: { ...authoredLimit("m", measured), maximum: "height", open: "both" },
    mass: authoredLimit("kg", "Weigh the rope stanchions in kilograms."),
    ...(slack ? { sag: authoredLimit("m", "The rope hangs below its ends.") } : {}),
  };
  const constraints: IAutoMovieModelConstraint<Dimension>[] = [
    {
      terms: { length: 1, post: -1, gripLength: -1 },
      minimum: 0,
      reason: "The rope grip span fits between the posts.",
    },
    ...(slack
      ? [
          {
            terms: { height: 1, ropeDiameter: -1, sag: -1 },
            minimum: 0,
            reason: "The rope hangs clear of the ground.",
          },
        ]
      : []),
  ];
  return declareDrawnPart<Dimension>(
    {
      family: "ropeStanchions",
      units: UNITS,
      limits,
      laws:
        !slack && statedGrip === undefined
          ? {
              gripLength: {
                operator: "-",
                left: { dimension: "length" },
                right: { dimension: "post" },
              },
            }
          : {},
      constraints,
    },
    sized<Dimension>(AutoMovieArchetypeRopeStanchions.REFERENCE, {
      ...stated,
      ...(slack ? { sag: statedSag } : {}),
      ...(statedGrip !== undefined
        ? { gripLength: statedGrip }
        : slack
          ? { gripLength: DEFAULT_SAG_GRIP }
          : {}),
    }),
    ({ base, gripLength, height, length, mass, plate, post, ropeDiameter, sag }) => {
      const baseRadius: Measure = MEASURE.times(0.5, base);
      const postRadius: Measure = MEASURE.times(0.5, post);
      const ropeRadius: Measure = MEASURE.times(0.5, ropeDiameter);
      const postHeight: Measure = MEASURE.less(height, plate);
      const run: Measure = MEASURE.less(length, post);
      const ropeY: Measure = MEASURE.less(height, ropeRadius);
      const solids: Record<string, IStandingBodies.Solid> = {};
      const sites: Record<string, IStandingBodies.ISite> = {};
      for (const [id, end, sign] of [
        ["leftPost", "leftEnd", 1],
        ["rightPost", "rightEnd", -1],
      ] as const) {
        const x: Measure = MEASURE.times(MEASURE.times(0.5, sign), length);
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
          [x, MEASURE.times(0.5, height), baseRadius],
          facing("+z", "+y"),
        );
        sites[end] = pointSite(
          [MEASURE.less(x, MEASURE.times(sign, postRadius)), ropeY, baseRadius],
          facing("+y"),
        );
      }
      solids.rope = slack
        ? {
            shape: {
              type: "path",
              radius: ropeRadius,
              round: true,
              points: saggingRope(run, sag),
            },
            at: [0, MEASURE.less(ropeY, sag), baseRadius],
            material: "fabric",
            color: colors.rope,
            weight: { type: "allocated" },
          }
        : {
            shape: roundRod(run, ropeRadius),
            at: [MEASURE.times(-0.5, run), ropeY, baseRadius],
            turn: facing("+x"),
            material: "fabric",
            color: colors.rope,
            weight: { type: "allocated" },
          };
      sites.rope = gripSite(
        gripLength,
        ropeRadius,
        [0, slack ? MEASURE.less(ropeY, sag) : ropeY, baseRadius],
        facing("+y", "+x"),
      );
      return declareStandingBodies({
        base: "body",
        rig: { symmetries: sidesAlike([["leftPost", "rightPost"], ["leftEnd", "rightEnd"]]) },
        bodies: { body: { solids, sites } },
        totalKg: mass,
      });
    },
  );
}
