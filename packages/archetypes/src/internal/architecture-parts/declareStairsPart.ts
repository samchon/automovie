import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { countLimit } from "../authored-measures/countLimit";
import { STAIRS_BANDS } from "../building-access/STAIRS_BANDS";
import { STAIRS_BUILD } from "../building-access/STAIRS_BUILD";
import { STAIRS_COLORS } from "../building-access/STAIRS_COLORS";
import { STAIRS_LANDING } from "../building-access/STAIRS_LANDING";
import { STAIRS_OCCUPANCIES } from "../building-access/STAIRS_OCCUPANCIES";
import { STAIRS_UNITS } from "../building-access/STAIRS_UNITS";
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

type Dimension = AutoMovieArchetypeStairs.Dimension;

/** Parameters for declaring a straight stair flight with landing and handrails as a part. */
export interface IDeclareStairsPartParams
  extends Partial<Record<Exclude<Dimension, "slant">, PartMeasure>> {
  /** Number of risers (including the final rise onto the landing, >= 2). Default `7`. */
  readonly steps?: number;

  /** Handrail sides while facing uphill along `+Z`. Default `"both"`. */
  readonly rail?: AutoMovieArchetypeStairs.Rail;

  /** Occupancy width class (`"under50"` or `"over50"`). Default `"over50"`. */
  readonly occupancy?: AutoMovieArchetypeStairs.Occupancy;

  /** Handrail clearance and top extension overrides over {@link STAIRS_BUILD}. */
  readonly build?: Partial<AutoMovieArchetypeStairs.IBuild>;

  /** Color overrides over {@link STAIRS_COLORS}. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeStairs.Colored, string>>
  >;
}

/**
 * Declare a straight flight of stairs rising along `+Z` with numbered nosings
 * (`step1..stepN`), level top `landing`, and optional sloped handrails (`leftRail`,
 * `rightRail`, `leftHandrail`, `rightHandrail`).
 */
export function declareStairsPart(
  params: IDeclareStairsPartParams = {},
): IAutoMoviePartAssembly {
  const stepCount: number = Math.max(2, Math.floor(params.steps ?? 7));
  const rail: AutoMovieArchetypeStairs.Rail = params.rail ?? "both";
  const build: AutoMovieArchetypeStairs.IBuild = {
    ...STAIRS_BUILD,
    ...params.build,
  };
  const colors = { ...STAIRS_COLORS, ...params.colors };
  const hasRails: boolean = rail !== "none";
  const defaultWidth: number =
    STAIRS_OCCUPANCIES[params.occupancy ?? "over50"].figures.width!;

  const units: Partial<Record<Dimension, typeof STAIRS_UNITS[Dimension]>> = {
    steps: STAIRS_UNITS.steps,
    riser: STAIRS_UNITS.riser,
    tread: STAIRS_UNITS.tread,
    slant: STAIRS_UNITS.slant,
    width: STAIRS_UNITS.width,
    landing: STAIRS_UNITS.landing,
    mass: STAIRS_UNITS.mass,
    ...(hasRails
      ? {
          railHeight: STAIRS_UNITS.railHeight,
          railDiameter: STAIRS_UNITS.railDiameter,
        }
      : {}),
  };

  return declareDrawnPart<Dimension>(
    {
      family: "stairs",
      units: units as Readonly<Record<Dimension, typeof STAIRS_UNITS[Dimension]>>,
      bands: hasRails ? STAIRS_BANDS : { riser: STAIRS_BANDS.riser },
      limits: {
        steps: countLimit(2, "A flight has at least one step below its landing."),
        tread: authoredLimit("m", "A tread has a positive depth."),
        width: authoredLimit("m", "A flight has a positive width."),
        mass: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "A positive mass per riser.",
        },
        ...(params.landing === undefined
          ? {}
          : {
              landing: {
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "A positive landing depth.",
              },
            }),
      },
      laws: {
        slant: { type: "distance", offsets: ["riser", "tread"] },
        ...(params.landing === undefined
          ? {
              landing: {
                operator: "min",
                left: { dimension: "width" },
                right: STAIRS_LANDING,
              },
            }
          : {}),
      },
    },
    {
      steps: stepCount,
      riser: params.riser,
      tread: params.tread ?? 0.3,
      width: params.width ?? defaultWidth,
      landing: params.landing,
      mass: params.mass ?? 40,
      ...(hasRails
        ? {
            railHeight: params.railHeight,
            railDiameter: params.railDiameter,
          }
        : {}),
    },
    (q) => {
      const { riser, tread, slant, width, landing, mass } = q;
      const stepDrawing = dressOf(FIXTURE_DETAILS.stairs, "step");
      const landingDrawing = dressOf(FIXTURE_DETAILS.stairs, "landing");
      const postDrawing = dressOf(FIXTURE_DETAILS.stairs, "post-low");
      const railDrawing = dressOf(FIXTURE_DETAILS.stairs, "rail-left");

      const solids: Record<string, IStandingBodies.Solid> = {};
      const sites: Record<string, IStandingBodies.ISite> = {};
      const nosingTurn = facing("+y", "-x");

      for (let i = 1; i < stepCount; i += 1) {
        const topY = M.times(i, riser);
        const frontZ = M.times(i - 1, tread);
        const centerZ = M.times(i - 0.5, tread);
        solids[`step-${i}`] = {
          shape: { type: "box", width, height: topY, depth: tread },
          at: [0, M.times(0.5, topY), centerZ],
          material: "wood",
          color: colors.steps,
          share: i,
          drawing: stepDrawing,
        };
        sites[`step${i}`] = edgeSite(width, [0, topY, frontZ], nosingTurn);
      }

      const fullRise = M.times(stepCount, riser);
      const lastFrontZ = M.times(stepCount - 1, tread);
      const landingCenterZ = M.plus(lastFrontZ, M.times(0.5, landing));

      solids["landing"] = {
        shape: { type: "box", width, height: fullRise, depth: landing },
        at: [0, M.times(0.5, fullRise), landingCenterZ],
        material: "wood",
        color: colors.steps,
        share: stepCount * 2,
        drawing: landingDrawing,
      };
      sites[`step${stepCount}`] = edgeSite(
        width,
        [0, fullRise, lastFrontZ],
        nosingTurn,
      );
      sites["landing"] = padSite([width, landing], [0, fullRise, landingCenterZ]);

      if (hasRails) {
        const radius = M.times(0.5, q.railDiameter);
        const slopeDeg = M.arctangent(M.over(riser, tread));
        const railTurn = composedTurn(
          turnedFrame("x", M.times(-1, slopeDeg)),
          facing("+y", "+z"),
        );
        const railDrop = M.times(radius, M.over(slant, tread));
        const lowZ = M.times(-1, tread);
        const lowY = M.less(q.railHeight, railDrop);
        const highZ = lastFrontZ;
        const highY = M.plus(fullRise, lowY);
        const endZ = M.plus(highZ, build.extension);
        const slopedLength = M.times(stepCount, slant);
        const midZ = M.times(0.5, M.plus(lowZ, highZ));
        const midY = M.times(0.5, M.plus(lowY, highY));

        for (const { side, sign } of [
          { side: "left", sign: 1 as const },
          { side: "right", sign: -1 as const },
        ] as const) {
          if (rail !== "both" && rail !== side) continue;
          const x = M.times(
            sign,
            M.less(M.less(M.times(0.5, width), build.clearance), radius),
          );
          const bars = [
            ["rail", [x, lowY, lowZ], [x, highY, highZ], railDrawing],
            ["rail-top", [x, highY, highZ], [x, highY, endZ], railDrawing],
            ["post-low", [x, 0, lowZ], [x, lowY, lowZ], postDrawing],
            ["post-high", [x, fullRise, endZ], [x, highY, endZ], postDrawing],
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
              share: 0.4,
              drawing,
            };
          }
          const railSite = gripSite(
            slopedLength,
            radius,
            [x, midY, midZ],
            railTurn,
          );
          sites[`${side}Rail`] = railSite;
          sites[`${side}Handrail`] = railSite;
        }
      }

      return declareStandingBodies({
        base: "flight",
        totalKg: M.times(stepCount, mass),
        bodies: {
          flight: {
            solids,
            sites,
          },
        },
      });
    },
  );
}
