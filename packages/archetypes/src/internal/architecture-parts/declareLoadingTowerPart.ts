import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeLoadingTower } from "../../models/architecture/structure/AutoMovieArchetypeLoadingTower";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { LOADING_TOWER_REFERENCE } from "../mounted-fixtures/LOADING_TOWER_REFERENCE";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import { LOADING_TOWER_UNITS } from "../mounted-fixtures/LOADING_TOWER_UNITS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareLoadingTowerPartParams } from "./IDeclareLoadingTowerPartParams";
import { apertureSite } from "./apertureSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeLoadingTower.Dimension;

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
      width: params.width ?? LOADING_TOWER_REFERENCE.width,
      depth: params.depth ?? LOADING_TOWER_REFERENCE.depth,
      platformHeight: params.platformHeight ?? LOADING_TOWER_REFERENCE.platformHeight,
      gangwayDepth: params.gangwayDepth ?? LOADING_TOWER_REFERENCE.gangwayDepth,
      boardingHeight: params.boardingHeight ?? LOADING_TOWER_REFERENCE.boardingHeight,
      boardingDepth: params.boardingDepth ?? LOADING_TOWER_REFERENCE.boardingDepth,
      thickness: params.thickness ?? LOADING_TOWER_REFERENCE.thickness,
      doorWidth: params.doorWidth ?? LOADING_TOWER_REFERENCE.doorWidth,
      doorHeight: params.doorHeight ?? LOADING_TOWER_REFERENCE.doorHeight,
      parapetHeight: params.parapetHeight ?? LOADING_TOWER_REFERENCE.parapetHeight,
      wheelRadius: params.wheelRadius ?? LOADING_TOWER_REFERENCE.wheelRadius,
      wheelWidth: params.wheelWidth ?? LOADING_TOWER_REFERENCE.wheelWidth,
      wheelbase: params.wheelbase,
      hubRadius: params.hubRadius,
      hubReach: params.hubReach,
      mass: params.mass ?? LOADING_TOWER_REFERENCE.mass,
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
      const halfW = MEASURE.times(0.5, width);
      const halfT = MEASURE.times(0.5, thickness);
      const rear = MEASURE.times(-0.5, depth);
      const front = MEASURE.times(0.5, depth);
      const inside = MEASURE.less(width, MEASURE.times(2, thickness));
      const jamb = MEASURE.times(0.5, MEASURE.less(width, doorWidth));
      const lower = MEASURE.less(platformHeight, boardingHeight);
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
          at: [0, MEASURE.less(boardingHeight, halfT), MEASURE.less(rear, MEASURE.times(0.5, boardingDepth))],
          material: "wood",
          color: colors.floor,
          share: 1.5,
        },
        platform: {
          shape: { type: "box", width: inside, height: thickness, depth },
          at: [0, MEASURE.less(platformHeight, halfT), 0],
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
          at: [0, MEASURE.less(platformHeight, halfT), MEASURE.plus(front, MEASURE.times(0.5, gangwayDepth))],
          material: "wood",
          color: colors.floor,
          share: 1.5,
          drawing: treadDress,
        },
        "lower-floor": {
          shape: { type: "box", width: inside, height: thickness, depth },
          at: [0, MEASURE.less(boardingHeight, halfT), 0],
          material: "wood",
          color: colors.floor,
          share: 3,
          drawing: treadDress,
        },
        "front-panel": {
          shape: { type: "box", width, height: lower, depth: thickness },
          at: [0, MEASURE.plus(boardingHeight, MEASURE.times(0.5, lower)), MEASURE.less(front, halfT)],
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
          at: [0, MEASURE.plus(MEASURE.plus(platformHeight, doorHeight), halfT), MEASURE.less(front, halfT)],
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
              [0, boardingHeight, MEASURE.less(rear, MEASURE.times(0.5, boardingDepth))],
            ),
            platform: padSite([inside, depth], [0, platformHeight, 0]),
            gangway: padSite(
              [doorWidth, gangwayDepth],
              [0, platformHeight, MEASURE.plus(front, MEASURE.times(0.5, gangwayDepth))],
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
      const wheelHalf = MEASURE.times(0.5, wheelWidth);

      for (const [side, out] of [
        ["left", -1 as const],
        ["right", 1 as const],
      ] as const) {
        const wallX = MEASURE.times(out, MEASURE.less(halfW, halfT));
        const jambX = MEASURE.times(out, MEASURE.less(halfW, MEASURE.times(0.5, jamb)));
        towerSolids[`lower-side-${side}`] = {
          shape: { type: "box", width: thickness, height: lower, depth },
          at: [wallX, MEASURE.plus(boardingHeight, MEASURE.times(0.5, lower)), 0],
          material: "wood",
          color: colors.timber,
          share: 2.5,
        };
        towerSolids[`rear-jamb-${side}`] = {
          shape: { type: "box", width: jamb, height: lower, depth: thickness },
          at: [jambX, MEASURE.plus(boardingHeight, MEASURE.times(0.5, lower)), MEASURE.plus(rear, halfT)],
          material: "wood",
          color: colors.trim,
          share: 1,
          drawing: jambDress,
        };
        const frontJambH = MEASURE.plus(doorHeight, thickness);
        towerSolids[`front-jamb-${side}`] = {
          shape: { type: "box", width: jamb, height: frontJambH, depth: thickness },
          at: [jambX, MEASURE.plus(platformHeight, MEASURE.times(0.5, frontJambH)), MEASURE.less(front, halfT)],
          material: "wood",
          color: colors.timber,
          share: 1,
          drawing: jambDress,
        };
        towerSolids[`upper-side-${side}`] = {
          shape: { type: "box", width: thickness, height: parapetHeight, depth },
          at: [wallX, MEASURE.plus(platformHeight, MEASURE.times(0.5, parapetHeight)), 0],
          material: "wood",
          color: colors.timber,
          share: 1.5,
        };

        for (const [end, zSign] of [
          ["rear", -1 as const],
          ["front", 1 as const],
        ] as const) {
          const z = MEASURE.times(MEASURE.times(zSign, 0.5), wheelbase);
          const wheelCenterX = MEASURE.times(out, MEASURE.plus(halfW, wheelHalf));
          const hubCenterX = MEASURE.times(out, MEASURE.plus(MEASURE.plus(halfW, wheelWidth), MEASURE.times(0.5, hubReach)));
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
            at: AutoMovieArchetypePart.ref(jointId, `joint/${jointId}`),
            axis: { joint: jointId },
            coaxialGap: 0,
            coaxialAngle: 0,
            radius: wheelRadius,
            interval: [MEASURE.times(-1, wheelHalf), wheelHalf],
            material: "wood",
          };
        }
      }

      return declareStandingBodies({
        base: "tower",
        rig: { symmetries: sidesAlike([["left-front-wheel", "right-front-wheel"], ["left-rear-wheel", "right-rear-wheel"]]) },
        totalKg: mass,
        bodies,
        joints,
        exports: { bands },
      });
    },
  );
}
