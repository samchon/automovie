import type {
  AutoMovieModelUnit,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeCrowdBarrier as CrowdBarrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { roundRod } from "../part-templates/roundRod";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import { STREET_COLORS } from "../street-fixtures/STREET_COLORS";
import { gripSite } from "./gripSite";

type Dimension = CrowdBarrier.Dimension;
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
  params: CrowdBarrier.IPartParams = {},
): IAutoMoviePartAssembly {
  const { colors: chosen, ...stated } = params;
  const color: string = chosen?.frame ?? STREET_COLORS.crowdBarrier.frame;
  const lengthLimit: IAutoMovieModelLimit<Dimension> = authoredLimit(
    "m",
    "Measure the crowd barrier component in metres.",
  );
  // Discrete picket count from stated or reference numeric spacing (every position stays symbolic).
  const numLength: number =
    typeof params.length === "number" ? params.length : CrowdBarrier.REFERENCE.length;
  const numTube: number =
    typeof params.tube === "number" ? params.tube : CrowdBarrier.REFERENCE.tube;
  const numSpacing: number =
    typeof params.spacing === "number" ? params.spacing : CrowdBarrier.REFERENCE.spacing;
  const picketCount: number =
    numSpacing > 0 && numLength > 2 * numTube
      ? Math.max(1, Math.floor((numLength - 2 * numTube) / numSpacing) - 1)
      : 1;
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
    sized<Dimension>(CrowdBarrier.REFERENCE, stated),
    ({ length, height, tube, foot, bottomRail, picket, mass }) => {
      const radius: Measure = M.times(0.5, tube);
      const picketRadius: Measure = M.times(0.5, picket);
      const track: Measure = M.less(length, tube);
      const span: Measure = M.less(length, M.times(2, tube));
      const postHeight: Measure = M.less(height, M.times(1.5, tube));
      const railY: Measure = M.less(height, radius);
      const midZ: Measure = M.times(0.5, foot);
      const picketHeight: Measure = M.less(railY, bottomRail);
      const solids: Record<string, IStandingBodies.Solid> = {};
      for (const [side, sign] of [
        ["left", 1],
        ["right", -1],
      ] as const) {
        const x: Measure = M.times(0.5 * sign, track);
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
        at: [M.times(-0.5, track), railY, midZ],
        turn: facing("+x"),
        material: "steel",
        color,
        weight: { type: "allocated" },
        drawing: dressOf(FITTING_DETAILS.crowdBarrier, "rail-top"),
      };
      solids["rail-bottom"] = {
        shape: roundRod(track, radius),
        at: [M.times(-0.5, track), bottomRail, midZ],
        turn: facing("+x"),
        material: "steel",
        color,
        weight: { type: "allocated" },
        drawing: dressOf(FITTING_DETAILS.crowdBarrier, "rail-bottom"),
      };
      for (let i: number = 1; i <= picketCount; ++i) {
        const share: number = i / (picketCount + 1) - 0.5;
        solids[`picket-${i}`] = {
          shape: roundRod(picketHeight, picketRadius),
          at: [M.times(share, span), bottomRail, midZ],
          material: "steel",
          color,
          weight: { type: "allocated" },
        };
      }
      return declareStandingBodies({
        base: "body",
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
