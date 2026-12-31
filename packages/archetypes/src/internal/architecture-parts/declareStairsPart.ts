import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import { MEASURE } from "../authored-measures/MEASURE";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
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
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { repeatedRow } from "../part-templates/repeatedRow";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareStairsPartParams } from "./IDeclareStairsPartParams";
import { edgeSite } from "./edgeSite";
import { gripSite } from "./gripSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeStairs.Dimension | "pitch" | "railVerticalDiameter";

/**
 * Declare a straight flight of stairs rising along `+Z` with numbered nosings
 * (`step1..stepN`), level top `landing`, and optional sloped handrails (`leftHandrail`,
 * `rightHandrail`).
 *
 * A refused number of steps builds none and has no nosing. The landing then stands one riser
 * high with its rails.
 */
export function declareStairsPart(
  params: IDeclareStairsPartParams = {},
): IAutoMoviePartAssembly {
  const stated: number = params.steps ?? 7;
  const rail: AutoMovieArchetypeStairs.Rail = params.rail ?? "both";
  const build: AutoMovieArchetypeStairs.IBuild = {
    ...STAIRS_BUILD,
    ...params.build,
  };
  const colors = { ...STAIRS_COLORS, ...params.colors };
  const hasRails: boolean = rail !== "none";
  const defaultWidth: number =
    STAIRS_OCCUPANCIES[params.occupancy ?? "over50"].figures.width!;

  return declareDrawnPart<Dimension>(
    {
      family: "stairs",
      units: { ...STAIRS_UNITS, pitch: "degrees", railVerticalDiameter: "m" },
      bands: hasRails ? STAIRS_BANDS : { riser: STAIRS_BANDS.riser },
      limits: {
        steps: countLimit(2, "A flight has at least one step below its landing.", MOST_COPIES),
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
        ...(hasRails ? {
          slant: { type: "distance", offsets: ["riser", "tread"] },
          pitch: { type: "inclination", rise: "riser", run: "tread" },
          railVerticalDiameter: { type: "incline", projection: "railDiameter", angle: "pitch", axis: "along" },
        } as const : {}),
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
      steps: stated,
      riser: params.riser,
      tread: params.tread ?? 0.3,
      width: params.width ?? defaultWidth,
      landing: params.landing,
      mass: params.mass ?? 40,
      // A bare flight has no rail defaults. Keep explicit sizes for the compiler's unused-input finding.
      railHeight: params.railHeight,
      railDiameter: params.railDiameter,
    },
    (q) => {
      const { steps, riser, tread, slant, width, landing, mass } = q;
      // A refused count reads as none here, and the landing then stands one riser high alone.
      const blocks = MEASURE.most(0, MEASURE.less(steps, 1));
      const risers = MEASURE.plus(blocks, 1);
      const landingDrawing = dressOf(FIXTURE_DETAILS.stairs, "landing");
      const postDrawing = dressOf(FIXTURE_DETAILS.stairs, "post-low");
      const railDrawing = dressOf(FIXTURE_DETAILS.stairs, "rail-left");

      const solids: Record<string, IStandingBodies.Solid> = {};
      const sites: Record<string, IStandingBodies.ISite> = {};
      const nosingTurn = facing("+y", "-x");

      // Each step reaches down to the floor, so it is as many risers high as its number.
      const number = { dimension: "stepNumber" } as const;
      const topY = MEASURE.times(number, riser);
      const step = declareStandingBodies({
        base: "step",
        bodies: {
          step: {
            solids: {
              block: {
                shape: { type: "box", width, height: topY, depth: tread },
                at: [0, MEASURE.times(0.5, topY), MEASURE.times(0.5, tread)],
                material: "wood",
                color: colors.steps,
                share: number,
                drawing: dressOf(FIXTURE_DETAILS.stairs, "step"),
              },
            },
          },
        },
      });
      // The last nosing belongs to the landing and has no extra block beneath it.
      const nosing = declareStandingBodies({
        base: "edge",
        bodies: {
          edge: {
            sites: { step: edgeSite(width, [0, topY, 0], nosingTurn) },
          },
        },
      });
      const nosings = { step: { use: "edges", name: "step", each: "copy" as const } };

      const fullRise = MEASURE.times(risers, riser);
      const lastFrontZ = MEASURE.times(blocks, tread);
      const landingCenterZ = MEASURE.plus(lastFrontZ, MEASURE.times(0.5, landing));

      solids["landing"] = {
        shape: { type: "box", width, height: fullRise, depth: landing },
        at: [0, MEASURE.times(0.5, fullRise), landingCenterZ],
        material: "wood",
        color: colors.steps,
        share: MEASURE.times(2, risers),
        drawing: landingDrawing,
      };
      sites["landing"] = padSite([width, landing], [0, fullRise, landingCenterZ]);

      if (hasRails) {
        const radius = MEASURE.times(0.5, q.railDiameter);
        const railDrop = MEASURE.times(0.5, q.railVerticalDiameter);
        const lowZ = MEASURE.times(-1, tread);
        const lowY = MEASURE.less(q.railHeight, railDrop);
        const highZ = lastFrontZ;
        const highY = MEASURE.plus(fullRise, lowY);
        const endZ = MEASURE.plus(highZ, build.extension);
        // The level rail may overhang the landing. Its post stands on the near half.
        const postZ = MEASURE.least(endZ, landingCenterZ);
        const slopedLength = MEASURE.times(risers, slant);
        const midZ = MEASURE.times(0.5, MEASURE.plus(lowZ, highZ));
        const midY = MEASURE.times(0.5, MEASURE.plus(lowY, highY));

        for (const { side, sign } of [
          { side: "left", sign: 1 as const },
          { side: "right", sign: -1 as const },
        ] as const) {
          if (rail !== "both" && rail !== side) continue;
          const x = MEASURE.times(
            sign,
            MEASURE.less(MEASURE.less(MEASURE.times(0.5, width), build.clearance), radius),
          );
          const bars = [
            ["rail", [x, lowY, lowZ], [x, highY, highZ], railDrawing],
            ["rail-top", [x, highY, highZ], [x, highY, endZ], railDrawing],
            ["post-low", [x, 0, lowZ], [x, lowY, lowZ], postDrawing],
            ["post-high", [x, fullRise, postZ], [x, highY, postZ], postDrawing],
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
          const railSite: IStandingBodies.ISite = {
            ...gripSite(slopedLength, radius, [x, midY, midZ]),
            turn: {
              out: [0, tread, MEASURE.times(-1, riser)],
              along: [0, riser, tread],
            },
          };
          sites[`${side}Handrail`] = railSite;
        }
      }

      return declareStandingBodies({
        base: "flight",
        ...(rail === "both" ? { rig: { symmetries: sidesAlike([["leftHandrail", "rightHandrail"]]) } } : {}),
        totalKg: MEASURE.times(risers, mass),
        bodies: {
          flight: {
            solids,
            sites,
          },
        },
        mounts: {
          steps: {
            body: "flight",
            part: repeatedRow("flight/step", step, {
              shape: { type: "line", along: "z", align: "min" },
              count: blocks,
              // The limit of `steps` already reports a count that it refuses.
              least: 0,
              spacing: tread,
              first: 1,
              ordinal: number.dimension,
            }, []),
          },
          edges: {
            body: "flight",
            part: repeatedRow("flight/nosing", nosing, {
              shape: { type: "line", along: "z", align: "min" },
              count: steps, least: 0, spacing: tread, first: 1, ordinal: number.dimension,
            }, ["step"]),
          },
        },
        exports: { ports: nosings, sites: nosings },
      });
    },
  );
}
