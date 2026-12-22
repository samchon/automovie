import {
  AutoMovieArchetypeCane,
  AutoMovieArchetypeCleaning,
  AutoMovieArchetypePourVessel,
} from "@automovie/archetypes";
import type {
  IAutoMovieBody,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import type { listMotionFeatureFamilies } from "./listMotionFeatureFamilies";

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/authoredFeatureStageEquipment.ts",
  line: 14,
  column: 7,
};

const ROPE_CROUCH: IAutoMovieMotionHumanExerciseKey.IKey = {
  pitch: 0,
  yaw: 0,
  roll: 0,
  lift: 0,
  joints: {
    leftUpperLeg: [30, 0, 0],
    rightUpperLeg: [30, 0, 0],
    leftLowerLeg: [60, 0, 0],
    rightLowerLeg: [60, 0, 0],
    leftFoot: [30, 0, 0],
    rightFoot: [30, 0, 0],
  },
};

function rigidBody(mass: number): IAutoMovieBody {
  return { mass, centerOfMass: null };
}

function headwearReady(region: "crown" | "noseBridge"): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: { type: "site", site: region },
    axes: "heading",
    y: { metres: region === "crown" ? 0.08 : 0 },
    z: { metres: region === "crown" ? 0 : 0.08 },
  };
}

/**
 * Authored equipment, household, wardrobe, terrain and riding stage inputs for
 * the feature case suite, drawn from the gallery scenes and model declarations.
 */
export function authoredFeatureStageEquipment(): Pick<
  listMotionFeatureFamilies.IStaging,
  | "machine"
  | "sportField"
  | "helmet"
  | "writing"
  | "household"
  | "dress"
  | "locomotion"
  | "terrain"
  | "ride"
> {
  const wornHat: IAutoMovieMotionFrameTarget = { type: "worn", prop: "item" };
  return {
    machine: {
      crouch: ROPE_CROUCH,
      bike: {
        seed: 1,
        model: {
          location: LOCATION,
          saddleHeight: 0.8,
          handlebarWidth: 0.48,
          crank: 0.165,
          handlebarHeight: 1.075,
          saddleWidth: 0.16,
          bracket: 0.3,
          reach: 0.45,
          setback: 0.2,
          stance: 0.16,
          grip: 0.03,
          hand: 0.12,
          pedalWidth: 0.09,
          pedalDepth: 0.08,
          pedalThickness: 0.02,
          saddleDepth: 0.26,
          saddleThickness: 0.03,
          baseHeight: 0.06,
          tube: 0.025,
          crankRadius: 0.01,
        },
      },
      rower: {
        seed: 1,
        model: {
          location: LOCATION,
          handleWidth: 0.5,
          rail: 0.08,
          seatWidth: 0.3,
          seatDepth: 0.25,
          seatThickness: 0.05,
          reach: 0.9,
          plateWidth: 0.12,
          plateHeight: 0.28,
          plateThickness: 0.02,
          tilt: 40,
          grip: 0.032,
          footDepth: 0.06,
          caseWidth: 0.5,
          caseHeight: 0.5,
          caseDepth: 0.3,
          handleRise: 0.35,
          handleInset: 0.32,
          plateInset: 0.55,
          plateGap: 0.04,
          seatTravel: 0.8,
          handleTravel: 1.1,
        },
      },
      rope: {
        seed: 1,
        model: {
          location: LOCATION,
          cable: "10ft",
          handle: "SR-1",
          mass: 0.15,
        },
      },
    },
    sportField: {
      bar: {
        location: LOCATION,
        uprightDensity: 2,
        barDensity: 0.3,
        mass: 20,
        uprightDiameter: 0.05,
        plateThickness: 0.02,
        seed: 1,
      },
      mat: {
        location: LOCATION,
        mass: 450,
        seed: 1,
      },
      arch: { trunk: { pitch: -15 } },
    },
    helmet: {
      location: LOCATION,
      width: 0.22,
      depth: 0.28,
      height: 0.14,
      mass: 0.28,
      thickness: 0.02,
      holdShare: 0.6,
    },
    writing: {
      table: { location: LOCATION, mass: 79, length: 1.8 },
      seed: 3,
      paper: {
        location: LOCATION,
        format: "sheet",
        width: 0.21,
        length: 0.29,
        thickness: 0.0002,
        mass: 0.005,
      },
      pen: {
        location: LOCATION,
        length: 0.14,
        thickness: 0.009,
        mass: 0.012,
      },
      pickup: 0,
    },
    household: {
      cloth: {
        model: AutoMovieArchetypeCleaning.create({ location: LOCATION, kind: "cloth" }, 1),
        lift: 0,
        setback: 0.12,
        retreat: 0.12,
      },
      sponge: {
        model: AutoMovieArchetypeCleaning.create(
          { location: LOCATION, kind: "sponge", mass: 0.02 },
          1,
        ),
        lift: 0,
      },
      cup: {
        model: AutoMovieArchetypePourVessel.create({ location: LOCATION, kind: "cup" }, 1),
        lift: 0,
      },
      knife: { body: rigidBody(0.18), lift: 0 },
      inhaler: { body: rigidBody(0.04), lift: 0 },
    },
    dress: {
      hat: {
        body: rigidBody(0.15),
        pickup: 0,
        dress: {
          ready: headwearReady("crown"),
          approach: 0.45,
          stroke: 0.35,
          hold: 0.25,
          recover: 0.45,
          setback: 0.08,
          retreat: 0.08,
        },
      },
      glasses: {
        body: rigidBody(0.03),
        pickup: 0,
        dress: {
          ready: headwearReady("noseBridge"),
          approach: 0.45,
          stroke: 0.35,
          hold: 0.25,
          recover: 0.45,
          setback: 0.06,
          retreat: 0.06,
        },
      },
      tip: {
        approach: 0.4,
        lift: 0.35,
        lower: 0.35,
        recover: 0.4,
        seat: wornHat,
        lifted: {
          type: "between",
          a: wornHat,
          b: {
            type: "proportional",
            of: wornHat,
            axes: "world",
            y: { shares: { headRadius: 1 / 3 } },
          },
          share: 1,
          axes: "a",
        },
      },
      present: {
        approach: 0.45,
        recover: 0.45,
        target: {
          type: "proportional",
          of: { type: "root" },
          axes: "heading",
          x: { shares: { shoulderHalfWidth: 0.6 } },
          y: { shares: { shoulderHeight: 1, upperArm: -1 } },
          z: { shares: { forearm: 1, hand: 0.5 } },
          facing: { z: { x: 0, y: 0, z: 1 }, y: { x: 0, y: -1, z: 0 } },
        },
      },
    },
    locomotion: {
      model: AutoMovieArchetypeCane.create(
        {
          location: LOCATION,
          height: 0.94,
          handleDiameter: 0.032,
          handleLength: 0.13,
          mass: 0.39,
        },
        1,
      ),
      clearance: 0.06,
      footLift: 0.06,
      reach: 0.45,
      stepAt: 0.6,
      plantAt: 1.4,
      trailAt: 2.6,
    },
    terrain: {
      stairs: { period: 0.7, swing: 0.6, settle: 0.4, clearance: 0.03, edge: 0.02 },
      allFours: { standingDuration: 0.6, allFoursDuration: 1.2, bear: 0.5 },
    },
    ride: {
      motorcycle: {
        location: LOCATION,
        seatWidth: 0.3,
        seatDepth: 0.35,
        gripDiameter: 0.022225,
        forkRise: 0.2,
        forkBack: 0.3,
        pegRadius: 0.012,
        footrestHeight: 0.18,
      },
      seed: 1,
      length: 6,
      sit: { descent: 0.6, forward: 0.4, settle: 0.3 },
      mount: { leave: 0.2, transfer: 0.5, dwell: 0.3, lift: 0.25 },
      approach: 0.7,
    },
  };
}
