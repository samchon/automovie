import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeMovingWalkway } from "../../models/architecture/building/AutoMovieArchetypeMovingWalkway";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { MOVING_WALKWAY_BANDS } from "../passenger-conveyance/MOVING_WALKWAY_BANDS";
import { MOVING_WALKWAY_BUILD } from "../passenger-conveyance/MOVING_WALKWAY_BUILD";
import { MOVING_WALKWAY_COLORS } from "../passenger-conveyance/MOVING_WALKWAY_COLORS";
import { MOVING_WALKWAY_SIDES } from "../passenger-conveyance/MOVING_WALKWAY_SIDES";
import { MOVING_WALKWAY_UNITS } from "../passenger-conveyance/MOVING_WALKWAY_UNITS";
import { dressOf } from "../sport-parts/dressOf";
import { gripSite } from "./gripSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeMovingWalkway.Dimension;

/** Parameters for declaring a horizontal moving walkway as a reusable part. */
export interface IDeclareMovingWalkwayPartParams
  extends Partial<Record<Dimension, PartMeasure>> {
  /** Landing plate thickness in metres. Default `0.05`. */
  readonly plate?: number;

  /** Entry/exit landing depth along Z in metres. Default `1`. */
  readonly landing?: number;

  /** Lateral offset from pallet edge to handrail centre in metres. Default `0.1`. */
  readonly railOffset?: number;

  /** Handrail diameter in metres. Default `0.08`. */
  readonly railDiameter?: number;

  /** Pallet pitch and return radius overrides over {@link MOVING_WALKWAY_BUILD}. */
  readonly pallets?: Partial<AutoMovieArchetypeMovingWalkway.IPallets>;

  /** Skirt and balustrade overrides over {@link MOVING_WALKWAY_SIDES}. */
  readonly sides?: Partial<AutoMovieArchetypeMovingWalkway.ISides>;

  /** Color overrides over {@link MOVING_WALKWAY_COLORS}. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeMovingWalkway.Colored, string>>
  >;
}

/**
 * Declare a horizontal moving walkway (autowalk) with entry/exit landings,
 * pallet band, side skirts, balustrades, handrails, numbered pallet/grip sites
 * and independent `run` channel.
 */
export function declareMovingWalkwayPart(
  params: IDeclareMovingWalkwayPartParams = {},
): IAutoMoviePartAssembly {
  const plate: number = params.plate ?? 0.05;
  const landing: number = params.landing ?? 1;
  const railOffset: number = params.railOffset ?? 0.1;
  const railDiameter: number = params.railDiameter ?? 0.08;
  const { pitch, turn } = { ...MOVING_WALKWAY_BUILD, ...params.pallets };
  const { skirt, balustrade } = {
    skirt: { ...MOVING_WALKWAY_SIDES.skirt, ...params.sides?.skirt },
    balustrade: {
      ...MOVING_WALKWAY_SIDES.balustrade,
      ...params.sides?.balustrade,
    },
  };
  const colors = { ...MOVING_WALKWAY_COLORS, ...params.colors };
  const drop: number = 2 * turn;

  return declareDrawnPart<Dimension>(
    {
      family: "movingWalkway",
      units: MOVING_WALKWAY_UNITS,
      bands: MOVING_WALKWAY_BANDS,
      limits: {
        mass: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "Installed moving walkway mass.",
        },
      },
      constraints: [
        {
          terms: { length: 1 },
          minimum: pitch,
          reason: "A pallet lies level between the two combs.",
        },
        {
          terms: { handrail: 1 },
          minimum: skirt.above,
          open: "minimum",
          reason: "The handrail runs above the deck beside the pallets.",
        },
      ],
    },
    {
      length: params.length,
      width: params.width,
      handrail: params.handrail,
      mass: params.mass ?? 7500,
    },
    ({ length, width, handrail, mass }) => {
      const across = M.plus(width, 2 * railOffset);
      const halfW = M.times(0.5, width);
      const railX = M.plus(halfW, railOffset);
      const halfLen = M.times(0.5, length);
      const sheetDress = (name: string) => dressOf(FIXTURE_DETAILS.conveyance, name);
      const railDress = dressOf(FIXTURE_DETAILS.conveyance, "leftRail");

      const solids: Record<string, IStandingBodies.Solid> = {
        entryLanding: {
          shape: { type: "box", width: across, height: plate, depth: landing },
          at: [0, -plate / 2, -landing / 2],
          material: "steel",
          color: colors.landings,
          share: 2,
          drawing: sheetDress("entryLanding"),
        },
        exitLanding: {
          shape: { type: "box", width: across, height: plate, depth: landing },
          at: [0, -plate / 2, M.plus(length, landing / 2)],
          material: "steel",
          color: colors.landings,
          share: 2,
          drawing: sheetDress("exitLanding"),
        },
        pallets: {
          shape: { type: "box", width, height: plate, depth: length },
          at: [0, -plate / 2, halfLen],
          material: "steel",
          color: colors.pallets,
          share: 6,
        },
        soffit: {
          shape: {
            type: "box",
            width: across,
            height: skirt.thickness,
            depth: M.plus(length, 2 * landing),
          },
          at: [0, -(drop + skirt.thickness / 2), halfLen],
          material: "steel",
          color: colors.skirts,
          share: 3,
        },
      };

      const sites: Record<string, IStandingBodies.ISite> = {
        entryLanding: padSite([width, landing], [0, 0, -landing / 2]),
        exitLanding: padSite([width, landing], [0, 0, M.plus(length, landing / 2)]),
        band: padSite([width, length], [0, 0, halfLen]),
      };

      const lengthNum: number = typeof params.length === "number" ? params.length : 12;
      const palletSamples: number = Math.max(4, Math.min(24, Math.round(lengthNum / pitch)));
      for (let i = 0; i < palletSamples; i += 1) {
        const z = M.times((i + 0.5) / palletSamples, length);
        sites[`pallet${i}`] = padSite([width, pitch], [0, 0, z]);
        sites[`leftGrip${i}`] = gripSite(
          pitch,
          railDiameter / 2,
          [railX, handrail, z],
          facing("+y", "+z"),
        );
        sites[`rightGrip${i}`] = gripSite(
          pitch,
          railDiameter / 2,
          [M.times(-1, railX), handrail, z],
          facing("+y", "+z"),
        );
      }

      for (const [sideName, sign] of [
        ["left", 1 as const],
        ["right", -1 as const],
      ] as const) {
        const sx = M.times(sign, railX);
        const skirtX = M.times(sign, M.plus(halfW, skirt.gap + skirt.thickness / 2));
        const panelX = M.times(sign, M.less(railX, balustrade.thickness / 2));
        const panelH = M.less(handrail, skirt.above);
        solids[`${sideName}Skirt`] = {
          shape: {
            type: "box",
            width: skirt.thickness,
            height: drop + skirt.above,
            depth: length,
          },
          at: [skirtX, (skirt.above - drop) / 2, halfLen],
          material: "steel",
          color: colors.skirts,
          share: 1.5,
        };
        solids[`${sideName}Panel`] = {
          shape: {
            type: "box",
            width: balustrade.thickness,
            height: panelH,
            depth: length,
          },
          at: [panelX, M.plus(skirt.above, M.times(0.5, panelH)), halfLen],
          material: "glass",
          color: colors.panels,
          share: 1,
        };
        solids[`${sideName}Rail`] = {
          shape: {
            type: "strut",
            radius: railDiameter / 2,
            from: { part: null, offset: { x: sx, y: handrail, z: 0 } },
            to: { part: null, offset: { x: sx, y: handrail, z: length } },
          },
          material: "rubber",
          color: colors.rails,
          share: 0.4,
          drawing: railDress,
        };
        sites[`${sideName}Handrail`] = gripSite(
          length,
          railDiameter / 2,
          [sx, handrail, halfLen],
          facing("+y", "+z"),
        );
      }

      return declareStandingBodies({
        base: "truss",
        totalKg: mass,
        bodies: {
          truss: {
            solids,
            sites,
          },
        },
        exports: {
          controls: {
            run: { channel: "run" },
          },
        },
        rig: {
          channels: [{ id: "run", unit: "m", range: null, rest: 0 }],
        },
      });
    },
  );
}
