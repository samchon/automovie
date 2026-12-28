import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { countLimit } from "../authored-measures/countLimit";
import { LADDER_BANDS } from "../building-access/LADDER_BANDS";
import { LADDER_COLOR } from "../building-access/LADDER_COLOR";
import { LADDER_LEANS } from "../building-access/LADDER_LEANS";
import { LADDER_UNITS } from "../building-access/LADDER_UNITS";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { composedTurn } from "../part-templates/composedTurn";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { turnedFrame } from "../part-templates/turnedFrame";
import { dressOf } from "../sport-parts/dressOf";
import { gripSite } from "./gripSite";

type Dimension = AutoMovieArchetypeLadder.Dimension;

/** Parameters for declaring a fixed or leaning ladder as a reusable part. */
export interface IDeclareLadderPartParams
  extends Partial<Record<Dimension, PartMeasure>> {
  /** Upright `"fixed"` or tilted `"leaning"` ladder. Default `"fixed"`. */
  readonly kind?: AutoMovieArchetypeLadder.Kind;

  /** Number of rungs (>= 1). Default `8`. */
  readonly rungs?: number;

  /** Horizontal wall offset as a share of working length in `[0, 1)`. */
  readonly lean?: number;

  /** Ladder color as `#rrggbb`. */
  readonly color?: string;
}

/**
 * Declare an aluminium fixed or leaning ladder with feet at `Y = 0`,
 * `rung1..rungN` ribbed round grips facing `+Z`, and `leftRail`/`rightRail` tubes.
 */
export function declareLadderPart(
  params: IDeclareLadderPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeLadder.Kind = params.kind ?? "fixed";
  const rungCount: number = Math.max(1, Math.floor(params.rungs ?? 8));
  const lean: number = params.lean ?? LADDER_LEANS[kind];
  const color: string = params.color ?? LADDER_COLOR;
  const sinLean: number = lean;
  const cosLean: number = Math.sqrt(Math.max(0, 1 - lean * lean));
  const tiltDeg = lean === 0 ? 0 : M.arcsine(Math.min(0.999, Math.max(0, lean)));

  return declareDrawnPart<Dimension>(
    {
      family: "ladder",
      units: LADDER_UNITS,
      bands: LADDER_BANDS[kind],
      limits: {
        rungs: countLimit(1, "A ladder has rungs."),
        width: authoredLimit("m", "The rungs are clear between the rails."),
        rungDiameter: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "A positive rung and rail diameter.",
        },
        mass: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "A positive ladder mass per rung.",
        },
      },
    },
    {
      rungs: rungCount,
      spacing: params.spacing,
      width: params.width ?? (kind === "fixed" ? 0.41 : 0.35),
      rungDiameter: params.rungDiameter ?? 0.03,
      mass: params.mass ?? (kind === "fixed" ? 1.5 : 1),
    },
    ({ spacing, width, rungDiameter, mass }) => {
      const length = M.times(rungCount + 1, spacing);
      const radius = M.times(0.5, rungDiameter);
      const railHalfX = M.times(0.5, M.plus(width, rungDiameter));
      const railDrawing = dressOf(FIXTURE_DETAILS.ladder, "rail-left");
      const rungDrawing = dressOf(FIXTURE_DETAILS.ladder, "rung");

      // Tilt about -X moves +Y toward -Z and +Z toward +Y: R_x(-tilt) * (0,1,0) = (0, cos, -sin).
      const leanTurn = tiltDeg === 0 ? undefined : turnedFrame("x", M.times(-1, tiltDeg));
      const railSiteTurn =
        leanTurn === undefined
          ? facing("+z", "+y")
          : composedTurn(leanTurn, facing("+z", "+y"));
      const rungSiteTurn =
        leanTurn === undefined
          ? facing("+z", "+x")
          : composedTurn(leanTurn, facing("+z", "+x"));

      const solids: Record<string, IStandingBodies.Solid> = {};
      const sites: Record<string, IStandingBodies.ISite> = {};

      for (const { name, sign } of [
        { name: "left", sign: 1 as const },
        { name: "right", sign: -1 as const },
      ] as const) {
        const x = M.times(sign, railHalfX);
        const topY = M.times(cosLean, length);
        const topZ = M.times(-sinLean, length);
        solids[`rail-${name}`] = {
          shape: {
            type: "strut",
            radius,
            from: { part: null, offset: { x, y: 0, z: 0 } },
            to: { part: null, offset: { x, y: topY, z: topZ } },
          },
          material: "aluminum",
          color,
          share: rungCount * 0.5,
          drawing: railDrawing,
        };
        sites[`${name}Rail`] = gripSite(
          length,
          radius,
          [x, M.times(0.5, topY), M.times(0.5, topZ)],
          railSiteTurn,
        );
      }

      for (let i = 1; i <= rungCount; i += 1) {
        const s = M.times(i, spacing);
        const y = M.times(cosLean, s);
        const z = M.times(-sinLean, s);
        solids[`rung-${i}`] = {
          shape: { type: "cylinder", radius, height: width },
          at: [0, y, z],
          turn: facing("+x", "+y"),
          material: "aluminum",
          color,
          share: 0.4,
          drawing: rungDrawing,
        };
        sites[`rung${i}`] = gripSite(width, radius, [0, y, z], rungSiteTurn);
      }

      return declareStandingBodies({
        base: "ladder",
        totalKg: M.times(rungCount, mass),
        bodies: {
          ladder: {
            solids,
            sites,
          },
        },
      });
    },
  );
}
