import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeMovingWalkway } from "../../models/architecture/building/AutoMovieArchetypeMovingWalkway";
import { MEASURE } from "../authored-measures/MEASURE";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { MOVING_WALKWAY_BANDS } from "../passenger-conveyance/MOVING_WALKWAY_BANDS";
import { MOVING_WALKWAY_BUILD } from "../passenger-conveyance/MOVING_WALKWAY_BUILD";
import { MOVING_WALKWAY_COLORS } from "../passenger-conveyance/MOVING_WALKWAY_COLORS";
import { MOVING_WALKWAY_SIDES } from "../passenger-conveyance/MOVING_WALKWAY_SIDES";
import { MOVING_WALKWAY_UNITS } from "../passenger-conveyance/MOVING_WALKWAY_UNITS";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareMovingWalkwayPartParams } from "./IDeclareMovingWalkwayPartParams";
import { declarePassengerBand } from "./declarePassengerBand";
import { gripSite } from "./gripSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeMovingWalkway.Dimension;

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
  const drop = MEASURE.times(2, turn);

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
      const across = MEASURE.plus(width, MEASURE.times(2, railOffset));
      const halfW = MEASURE.times(0.5, width);
      const railX = MEASURE.plus(halfW, railOffset);
      const halfLen = MEASURE.times(0.5, length);
      const sheetDress = (name: string) => dressOf(FIXTURE_DETAILS.conveyance, name);
      const railDress = dressOf(FIXTURE_DETAILS.conveyance, "leftRail");

      const solids: Record<string, IStandingBodies.Solid> = {
        entryLanding: {
          shape: { type: "box", width: across, height: plate, depth: landing },
          at: [0, MEASURE.times(-0.5, plate), MEASURE.times(-0.5, landing)],
          material: "steel",
          color: colors.landings,
          share: 2,
          drawing: sheetDress("entryLanding"),
        },
        exitLanding: {
          shape: { type: "box", width: across, height: plate, depth: landing },
          at: [0, MEASURE.times(-0.5, plate), MEASURE.plus(length, MEASURE.times(0.5, landing))],
          material: "steel",
          color: colors.landings,
          share: 2,
          drawing: sheetDress("exitLanding"),
        },
        soffit: {
          shape: {
            type: "box",
            width: across,
            height: skirt.thickness,
            depth: MEASURE.plus(length, MEASURE.times(2, landing)),
          },
          at: [0, MEASURE.less(MEASURE.times(-1, drop), MEASURE.times(0.5, skirt.thickness)), halfLen],
          material: "steel",
          color: colors.skirts,
          share: 3,
        },
      };

      const sites: Record<string, IStandingBodies.ISite> = {
        entryLanding: padSite([width, landing], [0, 0, MEASURE.times(-0.5, landing)]),
        exitLanding: padSite([width, landing], [0, 0, MEASURE.plus(length, MEASURE.times(0.5, landing))]),
        band: padSite([width, length], [0, 0, halfLen]),
      };

      for (const [sideName, sign] of [
        ["left", 1 as const],
        ["right", -1 as const],
      ] as const) {
        const sx = MEASURE.times(sign, railX);
        const skirtX = MEASURE.times(sign, MEASURE.plus(halfW, MEASURE.plus(skirt.gap, MEASURE.times(0.5, skirt.thickness))));
        const panelX = MEASURE.times(sign, MEASURE.less(railX, MEASURE.times(0.5, balustrade.thickness)));
        const panelH = MEASURE.less(handrail, skirt.above);
        solids[`${sideName}Skirt`] = {
          shape: {
            type: "box",
            width: skirt.thickness,
            height: MEASURE.plus(drop, skirt.above),
            depth: length,
          },
          at: [skirtX, MEASURE.times(0.5, MEASURE.less(skirt.above, drop)), halfLen],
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
          at: [panelX, MEASURE.plus(skirt.above, MEASURE.times(0.5, panelH)), halfLen],
          material: "glass",
          color: colors.panels,
          opacity: balustrade.opacity,
          share: 1,
        };
        solids[`${sideName}Rail`] = {
          shape: {
            type: "strut",
            radius: MEASURE.times(0.5, railDiameter),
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
          MEASURE.times(0.5, railDiameter),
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
        ...declarePassengerBand({
          name: "pallet", pitch, width, rail: railX, handrail, railDiameter,
          shape: {
            type: "path", closed: true, link: pitch,
            pieces: [
              { length }, { radius: turn, turn: 180 },
              { length }, { radius: turn, turn: 180 },
            ],
          },
          solid: {
            shape: { type: "box", width: plate, height: width, depth: pitch },
            at: [MEASURE.times(0.5, plate), 0, 0],
            material: "steel", color: colors.pallets, share: 0.4,
          },
        }),
      });
    },
  );
}
