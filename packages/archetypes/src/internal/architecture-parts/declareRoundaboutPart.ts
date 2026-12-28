import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import { ROUNDABOUT_UNITS } from "../mounted-fixtures/ROUNDABOUT_UNITS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { composedTurn } from "../part-templates/composedTurn";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { turnedFrame } from "../part-templates/turnedFrame";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import { gripSite } from "./gripSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeRoundabout.Dimension;

const REF = {
  height: 0.2,
  radius: 1.5,
  mass: 290,
  discMass: 235,
  spindleRadius: 0.06,
  deck: 0.03,
  inboard: 0.1,
  barHeight: 0.8,
  barDiameter: 0.03,
  gripLength: 0.2,
} as const;

/** Parameters for declaring a playground roundabout as a reusable part. */
export interface IDeclareRoundaboutPartParams
  extends Partial<Record<Exclude<Dimension, "barReach">, PartMeasure>> {
  /** Number of upright grab bars evenly spaced around the disc (>= 1). Default `4`. */
  readonly bars?: number;

  /** Color overrides over {@link FIXTURE_COLORS.roundabout}. */
  readonly colors?: Readonly<
    Partial<Record<"spindle" | "platform" | "bar", string>>
  >;
}

/**
 * Declare a playground roundabout with fixed spindle, endless rotating `disc`
 * hinge about `+Y`, `platform` deck site and `bar0..bar{N-1}` upright grab bars.
 */
export function declareRoundaboutPart(
  params: IDeclareRoundaboutPartParams = {},
): IAutoMoviePartAssembly {
  const barCount: number = Math.max(1, Math.floor(params.bars ?? 4));
  const colors = { ...FIXTURE_COLORS.roundabout, ...params.colors };

  return declareDrawnPart<Dimension>(
    {
      family: "roundabout",
      units: ROUNDABOUT_UNITS,
      laws: {
        barReach: {
          operator: "-",
          left: { dimension: "radius" },
          right: { dimension: "inboard" },
        },
      },
      limits: authoredLimits<Dimension>(ROUNDABOUT_UNITS, {
        radius: "Disc radius.",
        height: "Platform height.",
        deck: "Deck thickness.",
        spindleRadius: "Spindle radius.",
        inboard: "Bar inset from rim.",
        barHeight: "Grab bar height.",
        barDiameter: "Grab bar diameter.",
        gripLength: "Grab grip length.",
        mass: "Total roundabout mass.",
        discMass: "Rotating disc mass.",
      }),
      constraints: [
        {
          terms: { height: 1, deck: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The platform turns above the ground.",
        },
        {
          terms: { radius: 1, spindleRadius: -1 },
          minimum: 0,
          reason: "The spindle stands inside the platform.",
        },
        {
          terms: { radius: 1, inboard: -1 },
          minimum: 0,
          reason: "The grab bars stand on their own side of the spindle.",
        },
        {
          terms: { barHeight: 1, gripLength: -1 },
          minimum: 0,
          reason: "A hand's hold lies on its bar.",
        },
        {
          terms: { mass: 1, discMass: -1 },
          minimum: 0,
          reason: "The disc is a part of the roundabout's mass.",
        },
      ],
    },
    {
      radius: params.radius ?? REF.radius,
      height: params.height ?? REF.height,
      deck: params.deck ?? REF.deck,
      spindleRadius: params.spindleRadius ?? REF.spindleRadius,
      inboard: params.inboard ?? REF.inboard,
      barHeight: params.barHeight ?? REF.barHeight,
      barDiameter: params.barDiameter ?? REF.barDiameter,
      gripLength: params.gripLength ?? REF.gripLength,
      mass: params.mass ?? REF.mass,
      discMass: params.discMass ?? REF.discMass,
    },
    (q) => {
      const {
        radius,
        height,
        deck,
        spindleRadius,
        barHeight,
        barDiameter,
        gripLength,
        barReach,
        mass,
        discMass,
      } = q;
      const spindleH = M.less(height, deck);
      const across = M.times(2, radius);
      const barR = M.times(0.5, barDiameter);
      const barMidY = M.plus(height, M.times(0.5, barHeight));
      const gripY = M.plus(height, M.less(barHeight, M.times(0.5, gripLength)));
      const spindleMass = M.less(mass, discMass);

      const discSolids: Record<string, IStandingBodies.Solid> = {
        platform: {
          shape: { type: "cylinder", radius, height: deck },
          at: [0, M.less(height, M.times(0.5, deck)), 0],
          material: "steel",
          color: colors.platform,
          share: 6,
          drawing: dressOf(FITTING_DETAILS.roundabout, "platform"),
        },
      };
      const discSites: Record<string, IStandingBodies.ISite> = {
        platform: padSite([across, across], [0, height, 0]),
      };
      const barDress = dressOf(FITTING_DETAILS.roundabout, "bar");

      for (let k = 0; k < barCount; k += 1) {
        const deg = (k * 360) / barCount;
        const rad = (deg * Math.PI) / 180;
        const bx = M.times(Math.sin(rad), barReach);
        const bz = M.times(Math.cos(rad), barReach);
        discSolids[`bar${k}Post`] = {
          shape: { type: "cylinder", radius: barR, height: barHeight },
          at: [bx, barMidY, bz],
          material: "steel",
          color: colors.bar,
          share: 0.4,
          drawing: barDress,
        };
        discSites[`bar${k}`] = gripSite(
          gripLength,
          barR,
          [bx, gripY, bz],
          deg === 0
            ? facing("+z", "+y")
            : composedTurn(turnedFrame("y", deg), facing("+z", "+y")),
        );
      }

      return declareStandingBodies({
        base: "spindle",
        totalKg: mass,
        bodies: {
          spindle: {
            solids: {
              spindle: {
                shape: {
                  type: "cylinder",
                  radius: spindleRadius,
                  height: spindleH,
                },
                at: [0, M.times(0.5, spindleH), 0],
                material: "steel",
                color: colors.spindle,
                weight: { type: "measured", kg: spindleMass },
                drawing: dressOf(FITTING_DETAILS.roundabout, "spindle"),
              },
            },
          },
          disc: {
            solids: discSolids,
            sites: discSites,
          },
        },
        joints: {
          disc: {
            type: "hinge",
            parent: "spindle",
            child: "disc",
            at: [0, 0, 0],
            range: "endless",
          },
        },
      });
    },
  );
}
