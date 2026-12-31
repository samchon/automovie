import type {
  AutoMovieModelUnit,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeCrowdBarrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { roundRod } from "../part-templates/roundRod";
import { standingRow } from "../part-templates/standingRow";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import { STREET_COLORS } from "../street-fixtures/STREET_COLORS";
import { gripSite } from "./gripSite";

type Dimension = AutoMovieArchetypeCrowdBarrier.Dimension;
type Measure = IStandingBodies.Measure;

const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  length: "m",
  height: "m",
  tube: "m",
  spacing: "m",
  foot: "m",
  bottomRail: "m",
  picket: "m",
  mass: "kg",
};

/** Declare a steel crowd barrier with feet, posts, rails and evenly spaced pickets as a reusable part. */
export function declareCrowdBarrierPart(
  params: AutoMovieArchetypeCrowdBarrier.IPartParams = {},
): IAutoMoviePartAssembly {
  const { colors: chosen, ...stated } = params;
  const color: string = chosen?.frame ?? STREET_COLORS.crowdBarrier.frame;
  const lengthLimit: IAutoMovieModelLimit<Dimension> = authoredLimit(
    "m",
    "Measure the crowd barrier component in metres.",
  );
  return declareDrawnPart<Dimension>(
    {
      family: "crowdBarrier",
      units: UNITS,
      limits: {
        length: lengthLimit,
        height: lengthLimit,
        tube: lengthLimit,
        spacing: lengthLimit,
        foot: lengthLimit,
        bottomRail: { ...lengthLimit, maximum: "height", open: "both" },
        picket: { ...lengthLimit, maximum: "spacing", open: "both" },
        mass: authoredLimit("kg", "Weigh the crowd barrier in kilograms."),
      },
      constraints: [
        {
          terms: { length: 1, tube: -2 },
          minimum: 0,
          open: "minimum",
          reason: "The rails span between the two end posts.",
        },
      ],
    },
    sized<Dimension>(AutoMovieArchetypeCrowdBarrier.REFERENCE, stated),
    ({ length, height, tube, spacing, foot, bottomRail, picket, mass }) => {
      const radius: Measure = MEASURE.times(0.5, tube);
      const picketRadius: Measure = MEASURE.times(0.5, picket);
      const track: Measure = MEASURE.less(length, tube);
      const span: Measure = MEASURE.less(length, MEASURE.times(2, tube));
      const postHeight: Measure = MEASURE.less(height, MEASURE.times(1.5, tube));
      const railY: Measure = MEASURE.less(height, radius);
      const midZ: Measure = MEASURE.times(0.5, foot);
      const picketHeight: Measure = MEASURE.less(railY, bottomRail);
      const solids: Record<string, IStandingBodies.Solid> = {};
      for (const [side, sign] of [
        ["left", 1],
        ["right", -1],
      ] as const) {
        const x: Measure = MEASURE.times(MEASURE.times(0.5, sign), track);
        solids[`foot-${side}`] = {
          shape: roundRod(foot, radius),
          at: [x, radius, 0],
          turn: facing("+z"),
          material: "steel",
          color,
          weight: { type: "allocated" },
          drawing: dressOf(FITTING_DETAILS.crowdBarrier, `foot-${side}`),
        };
        solids[`post-${side}`] = {
          shape: roundRod(postHeight, radius),
          at: [x, tube, midZ],
          material: "steel",
          color,
          weight: { type: "allocated" },
          drawing: dressOf(FITTING_DETAILS.crowdBarrier, `post-${side}`),
        };
      }
      solids["rail-top"] = {
        shape: roundRod(track, radius),
        at: [MEASURE.times(-0.5, track), railY, midZ],
        turn: facing("+x"),
        material: "steel",
        color,
        weight: { type: "allocated" },
        drawing: dressOf(FITTING_DETAILS.crowdBarrier, "rail-top"),
      };
      solids["rail-bottom"] = {
        shape: roundRod(track, radius),
        at: [MEASURE.times(-0.5, track), bottomRail, midZ],
        turn: facing("+x"),
        material: "steel",
        color,
        weight: { type: "allocated" },
        drawing: dressOf(FITTING_DETAILS.crowdBarrier, "rail-bottom"),
      };
      return declareStandingBodies({
        base: "body",
        mounts: {
          infill: {
            body: "body",
            at: [0, bottomRail, midZ],
            part: standingRow("body", "picket-", {
              shape: { type: "line", along: "x", align: "center", length: span, space: "evenly" },
              spacing: { least: spacing },
              first: 1,
            }, {
              shape: roundRod(picketHeight, picketRadius),
              material: "steel",
              color,
              weight: { type: "allocated" },
            }),
          },
        },
        bodies: {
          body: {
            solids,
            sites: {
              rail: gripSite(span, radius, [0, railY, midZ], facing("+y", "+x")),
            },
          },
        },
        totalKg: mass,
      });
    },
  );
}
