import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { RAMP_BANDS } from "../building-access/RAMP_BANDS";
import { RAMP_BUILD } from "../building-access/RAMP_BUILD";
import { RAMP_COLORS } from "../building-access/RAMP_COLORS";
import { RAMP_UNITS } from "../building-access/RAMP_UNITS";
import { STAIRS_BANDS } from "../building-access/STAIRS_BANDS";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { composedTurn } from "../part-templates/composedTurn";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { turnedFrame } from "../part-templates/turnedFrame";
import { dressOf } from "../sport-parts/dressOf";
import { edgeSite } from "./edgeSite";
import { gripSite } from "./gripSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeRamp.Dimension;

/** Parameters for declaring an inclined ramp with top landing and handrails as a part. */
export interface IDeclareRampPartParams
  extends Partial<Record<Exclude<Dimension, "run" | "length">, PartMeasure>> {
  /** Handrail sides while facing uphill along `+Z`. Default `"both"`. */
  readonly rail?: AutoMovieArchetypeRamp.Rail;

  /** Landing depth, handrail extension and post spacing over {@link RAMP_BUILD}. */
  readonly build?: Partial<AutoMovieArchetypeRamp.IBuild>;

  /** Color overrides over {@link RAMP_COLORS}. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeRamp.Colored, string>>
  >;
}

/**
 * Declare a straight inclined ramp rising along `+Z` with a level top landing,
 * optional side handrails (`leftRail`, `rightRail`, `leftHandrail`, `rightHandrail`),
 * `slope`, `top` and `landing` sites.
 */
export function declareRampPart(
  params: IDeclareRampPartParams = {},
): IAutoMoviePartAssembly {
  const rail: AutoMovieArchetypeRamp.Rail = params.rail ?? "both";
  const hasRails: boolean = rail !== "none";
  const build: AutoMovieArchetypeRamp.IBuild = {
    ...RAMP_BUILD,
    ...params.build,
  };
  const colors = { ...RAMP_COLORS, ...params.colors };

  const units: Partial<Record<Dimension, typeof RAMP_UNITS[Dimension]>> = {
    run: RAMP_UNITS.run,
    length: RAMP_UNITS.length,
    slope: RAMP_UNITS.slope,
    rise: RAMP_UNITS.rise,
    width: RAMP_UNITS.width,
    mass: RAMP_UNITS.mass,
    ...(hasRails
      ? {
          railHeight: RAMP_UNITS.railHeight,
          railDiameter: RAMP_UNITS.railDiameter,
        }
      : {}),
  };

  return declareDrawnPart<Dimension>(
    {
      family: "ramp",
      units: units as Readonly<Record<Dimension, typeof RAMP_UNITS[Dimension]>>,
      bands: {
        ...RAMP_BANDS,
        ...(hasRails
          ? {
              railHeight: STAIRS_BANDS.railHeight,
              railDiameter: STAIRS_BANDS.railDiameter,
            }
          : {}),
      },
      limits: {
        width: authoredLimit("m", "The ramp is clear between its rails."),
        mass: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "A positive ramp mass.",
        },
      },
      laws: {
        run: {
          operator: "/",
          left: { dimension: "rise" },
          right: { dimension: "slope" },
        },
        length: { type: "distance", offsets: ["run", "rise"] },
      },
    },
    {
      slope: params.slope,
      rise: params.rise,
      width: params.width ?? 1,
      mass: params.mass ?? 300,
      ...(hasRails
        ? {
            railHeight: params.railHeight,
            railDiameter: params.railDiameter,
          }
        : {}),
    },
    (q) => {
      const { run, length, rise, width, mass } = q;
      const halfW = M.times(0.5, width);
      const slopeDeg = M.arctangent(M.over(rise, run));
      const section = (side: 1 | -1) => {
        const x = M.times(side, halfW);
        return [
          { x, y: 0, z: 0 },
          { x, y: 0, z: run },
          { x, y: rise, z: run },
        ] as const;
      };

      const solids: Record<string, IStandingBodies.Solid> = {
        incline: {
          shape: { type: "loft", outer: [section(-1), section(1)] },
          material: "concrete",
          color: colors.ramp,
          share: 4,
        },
        landing: {
          shape: {
            type: "box",
            width,
            height: rise,
            depth: build.landing,
          },
          at: [0, M.times(0.5, rise), M.plus(run, build.landing / 2)],
          material: "concrete",
          color: colors.ramp,
          share: 4,
          drawing: dressOf(FIXTURE_DETAILS.ramp, "landing"),
        },
      };

      const sites: Record<string, IStandingBodies.ISite> = {
        slope: padSite(
          [width, length],
          [0, M.times(0.5, rise), M.times(0.5, run)],
          turnedFrame("x", M.times(-1, slopeDeg)),
        ),
        top: edgeSite(width, [0, rise, run], facing("+y", "-x")),
        landing: padSite(
          [width, build.landing],
          [0, rise, M.plus(run, build.landing / 2)],
        ),
      };

      if (hasRails) {
        const radius = M.times(0.5, q.railDiameter);
        const railDrop = M.times(radius, M.over(length, run));
        const lowY = M.less(q.railHeight, railDrop);
        const highY = M.plus(rise, lowY);
        const startZ = -build.extension;
        const endZ = M.plus(run, build.extension);
        const railTurn = composedTurn(
          turnedFrame("x", M.times(-1, slopeDeg)),
          facing("+y", "+z"),
        );
        const railDrawing = dressOf(FIXTURE_DETAILS.ramp, "rail-left");
        const postDrawing = dressOf(FIXTURE_DETAILS.ramp, "post-low");

        for (const { side, sign } of [
          { side: "left", sign: 1 as const },
          { side: "right", sign: -1 as const },
        ] as const) {
          if (rail !== "both" && rail !== side) continue;
          const x = M.times(sign, M.plus(halfW, radius));
          const bars = [
            ["rail-foot", [x, lowY, startZ], [x, lowY, 0], railDrawing],
            ["rail", [x, lowY, 0], [x, highY, run], railDrawing],
            ["rail-top", [x, highY, run], [x, highY, endZ], railDrawing],
            ["post-low", [x, 0, startZ], [x, lowY, startZ], postDrawing],
            ["post-mid", [x, M.times(0.5, rise), M.times(0.5, run)], [x, M.times(0.5, M.plus(lowY, highY)), M.times(0.5, run)], postDrawing],
            ["post-high", [x, 0, endZ], [x, highY, endZ], postDrawing],
          ] as const;
          for (const [name, from, to, drawing] of bars) {
            solids[`${name}-${side}`] = {
              shape: {
                type: "strut",
                radius,
                from: { part: null, offset: { x: from[0], y: from[1], z: from[2] } },
                to: { part: null, offset: { x: to[0], y: to[1], z: to[2] } },
              },
              material: "steel",
              color: colors.rail,
              share: 0.25,
              drawing,
            };
          }
          const railSite = gripSite(
            length,
            radius,
            [x, M.times(0.5, M.plus(lowY, highY)), M.times(0.5, run)],
            railTurn,
          );
          sites[`${side}Rail`] = railSite;
          sites[`${side}Handrail`] = railSite;
        }
      }

      return declareStandingBodies({
        base: "ramp",
        totalKg: mass,
        bodies: {
          ramp: {
            solids,
            sites,
          },
        },
      });
    },
  );
}
