import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { builtCount } from "../authored-measures/builtCount";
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
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { repeatedRow } from "../part-templates/repeatedRow";
import { turnedFrame } from "../part-templates/turnedFrame";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareStairsPartParams } from "./IDeclareStairsPartParams";
import { edgeSite } from "./edgeSite";
import { gripSite } from "./gripSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeStairs.Dimension;

/**
 * Declare a straight flight of stairs rising along `+Z` with numbered nosings
 * (`step1..stepN`), level top `landing`, and optional sloped handrails (`leftRail`,
 * `rightRail`, `leftHandrail`, `rightHandrail`).
 *
 * A refused number of steps builds none and has no nosing. The landing then stands one riser
 * high with its rails.
 */
export function declareStairsPart(
  params: IDeclareStairsPartParams = {},
): IAutoMoviePartAssembly {
  const stated: number = params.steps ?? 7;
  const last: number = builtCount(stated, 2);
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
    width: STAIRS_UNITS.width,
    landing: STAIRS_UNITS.landing,
    mass: STAIRS_UNITS.mass,
    ...(hasRails
      ? {
          slant: STAIRS_UNITS.slant,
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
        ...(hasRails ? { slant: { type: "distance" as const, offsets: ["riser", "tread"] as const } } : {}),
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
      ...(hasRails
        ? {
            railHeight: params.railHeight,
            railDiameter: params.railDiameter,
          }
        : {}),
    },
    (q) => {
      const { steps, riser, tread, slant, width, landing, mass } = q;
      // A refused count reads as none here, and the landing then stands one riser high alone.
      const blocks = M.most(0, M.less(steps, 1));
      const risers = M.plus(blocks, 1);
      const landingDrawing = dressOf(FIXTURE_DETAILS.stairs, "landing");
      const postDrawing = dressOf(FIXTURE_DETAILS.stairs, "post-low");
      const railDrawing = dressOf(FIXTURE_DETAILS.stairs, "rail-left");

      const solids: Record<string, IStandingBodies.Solid> = {};
      const sites: Record<string, IStandingBodies.ISite> = {};
      const nosingTurn = facing("+y", "-x");

      // Each step reaches down to the floor, so it is as many risers high as its number.
      const number = { dimension: "stepNumber" } as const;
      const topY = M.times(number, riser);
      const step = declareStandingBodies({
        base: "step",
        bodies: {
          step: {
            solids: {
              block: {
                shape: { type: "box", width, height: topY, depth: tread },
                at: [0, M.times(0.5, topY), M.times(0.5, tread)],
                material: "wood",
                color: colors.steps,
                share: number,
                drawing: dressOf(FIXTURE_DETAILS.stairs, "step"),
              },
            },
            sites: { step: edgeSite(width, [0, topY, 0], nosingTurn) },
          },
        },
      });
      const nosings = { step: { use: "steps", name: "step", each: "copy" as const } };

      const fullRise = M.times(risers, riser);
      const lastFrontZ = M.times(blocks, tread);
      const landingCenterZ = M.plus(lastFrontZ, M.times(0.5, landing));

      solids["landing"] = {
        shape: { type: "box", width, height: fullRise, depth: landing },
        at: [0, M.times(0.5, fullRise), landingCenterZ],
        material: "wood",
        color: colors.steps,
        share: M.times(2, risers),
        drawing: landingDrawing,
      };
      if (last > 0)
        sites[`step${last}`] = edgeSite(width, [0, fullRise, lastFrontZ], nosingTurn);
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
        const slopedLength = M.times(risers, slant);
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
        totalKg: M.times(risers, mass),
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
            }, ["step"]),
          },
        },
        exports: { ports: nosings, sites: nosings },
      });
    },
  );
}
