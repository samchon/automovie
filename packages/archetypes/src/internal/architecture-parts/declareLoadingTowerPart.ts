import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLoadingTower } from "../../models/architecture/structure/AutoMovieArchetypeLoadingTower";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import { LOADING_TOWER_UNITS } from "../mounted-fixtures/LOADING_TOWER_UNITS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import { apertureSite } from "./apertureSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeLoadingTower.Dimension;

const REF = {
  width: 2.2,
  depth: 2.3,
  platformHeight: 2.7,
  gangwayDepth: 0.95,
  boardingHeight: 0.35,
  boardingDepth: 0.85,
  thickness: 0.12,
  doorWidth: 1.23,
  doorHeight: 2.05,
  parapetHeight: 0.94,
  wheelRadius: 0.44,
  wheelWidth: 0.16,
  mass: 200,
} as const;

/** Parameters for declaring a wheeled timber loading tower as a reusable part. */
export interface IDeclareLoadingTowerPartParams
  extends Partial<Record<Dimension, PartMeasure>> {
  /** Color overrides over {@link FIXTURE_COLORS.loadingTower}. */
  readonly colors?: Readonly<
    Partial<Record<"timber" | "floor" | "trim" | "hub", string>>
  >;
}

/**
 * Declare a wheeled timber loading tower with rear boarding slab, upper platform,
 * front doorway onto a level gangway, and four rolling wheels with wheel bands.
 */
export function declareLoadingTowerPart(
  params: IDeclareLoadingTowerPartParams = {},
): IAutoMoviePartAssembly {
  const colors = { ...FIXTURE_COLORS.loadingTower, ...params.colors };

  return declareDrawnPart<Dimension>(
    {
      family: "loading tower",
      units: LOADING_TOWER_UNITS,
      laws: {
        ...(params.wheelbase === undefined
          ? { wheelbase: { operator: "*", left: 0.5, right: { dimension: "depth" } } }
          : {}),
        ...(params.hubRadius === undefined
          ? { hubRadius: { operator: "*", left: 0.24, right: { dimension: "wheelRadius" } } }
          : {}),
        ...(params.hubReach === undefined
          ? { hubReach: { operator: "*", left: 0.3, right: { dimension: "wheelWidth" } } }
          : {}),
      },
      limits: authoredLimits<Dimension>(LOADING_TOWER_UNITS, {
        width: "Tower shell width.",
        depth: "Tower shell depth.",
        platformHeight: "Upper platform height.",
        gangwayDepth: "Gangway length.",
        boardingHeight: "Lower boarding height.",
        boardingDepth: "Boarding slab depth.",
        thickness: "Timber board thickness.",
        doorWidth: "Front doorway width.",
        doorHeight: "Front doorway height.",
        parapetHeight: "Upper side parapet height.",
        wheelRadius: "Wheel radius.",
        wheelWidth: "Wheel tread width.",
        wheelbase: "Axle spacing.",
        hubRadius: "Wheel hub radius.",
        hubReach: "Wheel hub projection.",
        mass: "Loading tower mass.",
      }),
      constraints: [
        {
          terms: { wheelRadius: 1, hubRadius: -1 },
          minimum: 0,
          reason: "The hub is no wider than its wheel.",
        },
        {
          terms: { width: 1, thickness: -2, doorWidth: -1 },
          minimum: 0,
          reason: "The doorway opens between the side walls.",
        },
        {
          terms: { platformHeight: 1, boardingHeight: -1, thickness: -1 },
          minimum: 0,
          reason: "The platform lies over the boarding floor.",
        },
        {
          terms: { boardingHeight: 1, thickness: -1 },
          minimum: 0,
          reason: "The boarding floor lies above the ground.",
        },
        {
          terms: { wheelbase: 1, wheelRadius: -2 },
          minimum: 0,
          reason: "The wheels of one side stand apart.",
        },
      ],
    },
    {
      width: params.width ?? REF.width,
      depth: params.depth ?? REF.depth,
      platformHeight: params.platformHeight ?? REF.platformHeight,
      gangwayDepth: params.gangwayDepth ?? REF.gangwayDepth,
      boardingHeight: params.boardingHeight ?? REF.boardingHeight,
      boardingDepth: params.boardingDepth ?? REF.boardingDepth,
      thickness: params.thickness ?? REF.thickness,
      doorWidth: params.doorWidth ?? REF.doorWidth,
      doorHeight: params.doorHeight ?? REF.doorHeight,
      parapetHeight: params.parapetHeight ?? REF.parapetHeight,
      wheelRadius: params.wheelRadius ?? REF.wheelRadius,
      wheelWidth: params.wheelWidth ?? REF.wheelWidth,
      wheelbase: params.wheelbase,
      hubRadius: params.hubRadius,
      hubReach: params.hubReach,
      mass: params.mass ?? REF.mass,
    },
    (q) => {
      const {
        width,
        depth,
        platformHeight,
        gangwayDepth,
        boardingHeight,
        boardingDepth,
        thickness,
        doorWidth,
        doorHeight,
        parapetHeight,
        wheelRadius,
        wheelWidth,
        wheelbase,
        hubRadius,
        hubReach,
        mass,
      } = q;
      const halfW = M.times(0.5, width);
      const halfT = M.times(0.5, thickness);
      const rear = M.times(-0.5, depth);
      const front = M.times(0.5, depth);
      const inside = M.less(width, M.times(2, thickness));
      const jamb = M.times(0.5, M.less(width, doorWidth));
      const lower = M.less(platformHeight, boardingHeight);
      const treadDress = dressOf(FITTING_DETAILS.loadingTower, "platform");
      const jambDress = dressOf(FITTING_DETAILS.loadingTower, "front-jamb-left");
      const wheelDress = dressOf(FITTING_DETAILS.bin, "wheel-left");

      const towerSolids: Record<string, IStandingBodies.Solid> = {
        boarding: {
          shape: {
            type: "box",
            width: doorWidth,
            height: thickness,
            depth: boardingDepth,
          },
          at: [0, M.less(boardingHeight, halfT), M.less(rear, M.times(0.5, boardingDepth))],
          material: "wood",
          color: colors.floor,
          share: 1.5,
        },
        platform: {
          shape: { type: "box", width: inside, height: thickness, depth },
          at: [0, M.less(platformHeight, halfT), 0],
          material: "wood",
          color: colors.floor,
          share: 3,
          drawing: treadDress,
        },
        gangway: {
          shape: {
            type: "box",
            width: doorWidth,
            height: thickness,
            depth: gangwayDepth,
          },
          at: [0, M.less(platformHeight, halfT), M.plus(front, M.times(0.5, gangwayDepth))],
          material: "wood",
          color: colors.floor,
          share: 1.5,
          drawing: treadDress,
        },
        "lower-floor": {
          shape: { type: "box", width: inside, height: thickness, depth },
          at: [0, M.less(boardingHeight, halfT), 0],
          material: "wood",
          color: colors.floor,
          share: 3,
          drawing: treadDress,
        },
        "front-panel": {
          shape: { type: "box", width, height: lower, depth: thickness },
          at: [0, M.plus(boardingHeight, M.times(0.5, lower)), M.less(front, halfT)],
          material: "wood",
          color: colors.timber,
          share: 2.5,
        },
        "door-lintel": {
          shape: {
            type: "box",
            width: doorWidth,
            height: thickness,
            depth: thickness,
          },
          at: [0, M.plus(M.plus(platformHeight, doorHeight), halfT), M.less(front, halfT)],
          material: "wood",
          color: colors.trim,
          share: 0.6,
        },
      };

      const bodies: Record<string, IStandingBodies.IBody> = {
        tower: {
          solids: towerSolids,
          sites: {
            boarding: padSite(
              [doorWidth, boardingDepth],
              [0, boardingHeight, M.less(rear, M.times(0.5, boardingDepth))],
            ),
            platform: padSite([inside, depth], [0, platformHeight, 0]),
            gangway: padSite(
              [doorWidth, gangwayDepth],
              [0, platformHeight, M.plus(front, M.times(0.5, gangwayDepth))],
            ),
            door: apertureSite(
              [doorWidth, doorHeight, thickness],
              [0, platformHeight, front],
            ),
          },
        },
      };
      const joints: Record<string, IStandingBodies.IJoint> = {};
      const bands: Record<
        string,
        NonNullable<NonNullable<IStandingBodies["exports"]>["bands"]>[string]
      > = {};
      const wheelHalf = M.times(0.5, wheelWidth);

      for (const [side, out] of [
        ["left", -1 as const],
        ["right", 1 as const],
      ] as const) {
        const wallX = M.times(out, M.less(halfW, halfT));
        const jambX = M.times(out, M.less(halfW, M.times(0.5, jamb)));
        towerSolids[`lower-side-${side}`] = {
          shape: { type: "box", width: thickness, height: lower, depth },
          at: [wallX, M.plus(boardingHeight, M.times(0.5, lower)), 0],
          material: "wood",
          color: colors.timber,
          share: 2.5,
        };
        towerSolids[`rear-jamb-${side}`] = {
          shape: { type: "box", width: jamb, height: lower, depth: thickness },
          at: [jambX, M.plus(boardingHeight, M.times(0.5, lower)), M.plus(rear, halfT)],
          material: "wood",
          color: colors.trim,
          share: 1,
          drawing: jambDress,
        };
        const frontJambH = M.plus(doorHeight, thickness);
        towerSolids[`front-jamb-${side}`] = {
          shape: { type: "box", width: jamb, height: frontJambH, depth: thickness },
          at: [jambX, M.plus(platformHeight, M.times(0.5, frontJambH)), M.less(front, halfT)],
          material: "wood",
          color: colors.timber,
          share: 1,
          drawing: jambDress,
        };
        towerSolids[`upper-side-${side}`] = {
          shape: { type: "box", width: thickness, height: parapetHeight, depth },
          at: [wallX, M.plus(platformHeight, M.times(0.5, parapetHeight)), 0],
          material: "wood",
          color: colors.timber,
          share: 1.5,
        };

        for (const [end, zSign] of [
          ["rear", -1 as const],
          ["front", 1 as const],
        ] as const) {
          const z = M.times(zSign * 0.5, wheelbase);
          const wheelCenterX = M.times(out, M.plus(halfW, wheelHalf));
          const hubCenterX = M.times(out, M.plus(M.plus(halfW, wheelWidth), M.times(0.5, hubReach)));
          const jointId = `${side}-${end}-wheel`;
          bodies[jointId] = {
            solids: {
              [`wheel-${side}-${end}`]: {
                shape: {
                  type: "cylinder",
                  radius: wheelRadius,
                  height: wheelWidth,
                },
                at: [wheelCenterX, wheelRadius, z],
                turn: facing("+x", "+y"),
                material: "wood",
                color: colors.trim,
                share: 1.2,
                drawing: wheelDress,
              },
              [`wheel-${side}-${end}-hub`]: {
                shape: {
                  type: "cylinder",
                  radius: hubRadius,
                  height: hubReach,
                },
                at: [hubCenterX, wheelRadius, z],
                turn: facing("+x", "+y"),
                material: "steel",
                color: colors.hub,
                share: 0.3,
              },
            },
          };
          joints[jointId] = {
            type: "hinge",
            parent: "tower",
            child: jointId,
            at: [wheelCenterX, wheelRadius, z],
            turn: facing("+x", "+y"),
            range: "endless",
          };
          bands[jointId] = {
            at: A.ref(jointId, `joint/${jointId}`),
            axis: { joint: jointId },
            coaxialGap: 0.001,
            coaxialAngle: 0.5,
            radius: wheelRadius,
            interval: [M.times(-1, wheelHalf), wheelHalf],
            material: "wood",
          };
        }
      }

      return declareStandingBodies({
        base: "tower",
        totalKg: mass,
        bodies,
        joints,
        exports: { bands },
      });
    },
  );
}
