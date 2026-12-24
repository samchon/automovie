import { AutoMovieArchetypeFish, AutoMovieArchetypeSnake } from "@automovie/archetypes";
import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieMotionMovementGait,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionAircraft,
  AutoMovieMotionAnimalDraft,
  AutoMovieMotionBird,
  AutoMovieMotionFish,
  AutoMovieMotionFlock,
  AutoMovieMotionInvertebrate,
  AutoMovieMotionLegged,
  AutoMovieMotionMachine,
  AutoMovieMotionProp,
  AutoMovieMotionQuadruped,
  type AutoMovieMotionQuadrupedGait,
  AutoMovieMotionRail,
  AutoMovieMotionRotorcraft,
  AutoMovieMotionSail,
  AutoMovieMotionSnake,
  AutoMovieMotionSpacecraft,
  AutoMovieMotionTraffic,
  AutoMovieMotionVehicle,
} from "@automovie/motions";

import { GALLERY_GAITS } from "../../playground/data/GALLERY_GAITS";
import { playMovement } from "../../playground/package/playMovement";
import { slowestPace } from "../../playground/package/slowestPace";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IPlaygroundWaterLaw } from "../../playground/structures/IPlaygroundWaterLaw";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { GALLERY_STOCK } from "./GALLERY_STOCK";
import { SceneBuild } from "./SceneBuild";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
/** Where every study of one object places it. */
const GROUND: IAutoMovieRigidTransform = { position: ZERO, rotation: IDENTITY };
const FLOOR = { type: "plane" as const, height: 0 };
/** The one object of a study. */
const MODEL = playMovement.reference("model");
const SURFACE = { point: ZERO, normal: { x: 0, y: 1, z: 0 }, friction: 0.2, resistance: 0.02 };
const WING = {
  mode: "flapBound" as const,
  mass: 0.25,
  span: 0.647,
  area: 0.064,
  frequency: 2,
  amplitude: 75,
  duty: 0.5,
  shoulders: { left: "leftShoulder", right: "rightShoulder" },
  folds: {
    left: { link: "leftWrist", folded: 60 },
    right: { link: "rightWrist", folded: 60 },
  },
};
const BIRD_COURSE = {
  start: { time: 0.25, position: { x: 0, y: 1.5, z: -2.75 }, heading: 0, climb: 0, speed: 4 },
  legs: [{ type: "climb" as const, length: 5.5, angle: 0, speed: 4 }],
  acceleration: 2,
  deceleration: 2,
};
const HINGE = { type: "minimum-jerk" as const, from: 0, to: 25, start: 0.25, end: 2.75 };
const FLUTTER = {
  chord: 0.18,
  thickness: 0.004,
  density: 600,
  from: { position: { x: 0, y: 1.7, z: 0 }, rotation: IDENTITY },
  velocity: ZERO,
  spin: 30,
  start: 0.25,
  ground: 0,
};
const WIND = { mean: { x: 0, y: 0, z: 3 } };
const GUSTS = { ...WIND, gusts: { seed: "garden", intensity: 0.28, length: 1.8 } };
const STEM = { length: 0.36, radius: 0.003, tip: 0.003, stiffness: 1e7, density: 600, leaves: 0, damping: 0.2 };
const ORBIT = { semiMajor: 20, eccentricity: 0, inclination: 0, node: 0, periapsis: 0, anomaly: 0 };
const MU: number = 160;
const DOG = { mass: 22 };
/** The dog on the floor, with the feet and proportions its gait table names. */
const STANDING = { model: MODEL, table: GALLERY_GAITS.dog, ground: FLOOR };
const SEDAN = { kind: GALLERY_STOCK.sedan.kind, params: GALLERY_STOCK.sedan.params };
/** The one speed in m/s at which the walk of the oxen was measured. */
const OX_WALK: number = slowestPace(GALLERY_GAITS.ox);
const RAIL_LENGTH: number = 75 * 0.3048;
/** A carriage is modelled about its middle and runs by its front. */
const RAIL_MOUNT: IAutoMovieRigidTransform = fromFront(RAIL_LENGTH);
const RAIL_PATH = { points: [{ x: 0, y: 0, z: -55 }, { x: 0, y: 0, z: -5 }, { x: 15, y: 0, z: 45 }] };
const ROAD: IAutoMovieMotionTrajectory.ITrajectory = {
  start: { x: 0, z: -10, heading: 0 },
  time: 0,
  cruise: 3,
  startSpeed: 3,
  endSpeed: 3,
  legs: [{ kind: "straight", length: 24 }],
};
const CAR_LENGTH: number = 4.4;
const SLIP = { from: 8, to: 16, ramp: 2, friction: 0.85, peak: 10, front: 1.2 };
// Staged loading and hydrostatics for the stock two-person Feva hull.
const CREW: number = 146;
const HULL = { wetted: 4.2, metacentre: 0.4, keel: 0.29, depth: 0.45, vanishing: 70 };
const SAIL = {
  boom: "boom",
  sails: [{ area: 5.5, height: 1.8 }],
  wind: { x: 0, y: 0, z: 4 },
  heading: 135,
};

type ModelChoice = Pick<IPlaygroundComposition.IObject, "kind" | "params">;

/** A named movement, or one that needs the measures of the placed model. */
type Moving = Omit<IPlaygroundComposition.IMovement, "subjects">;
type Measured = (model: SceneArchetype.Model, compiler: AutoMovieCompiler) => Moving;

const FLOCK = {
  agents: [
    { at: { x: 0, y: 1.5, z: 0 }, velocity: { x: 0.5, y: 0, z: 0.5 } },
    { at: { x: 0.3, y: 1.65, z: 0.05 }, velocity: { x: -0.5, y: 0.1, z: 0.5 } },
    { at: { x: -0.18, y: 1.45, z: 0.1 }, velocity: { x: 0, y: -0.1, z: 0.5 } },
  ],
  repulsion: 0.14, orientation: 0.4, attraction: 0.9,
  vision: 300, speed: 1, turn: 180, noise: 5, seed: "entity-study",
};

const FISH = {
  length: 0.3175, peduncle: 0.269875,
  widths: [0.012, 0.025, 0.038, 0.034, 0.027, 0.019, 0.014],
  depths: [0.022, 0.046, 0.07, 0.062, 0.049, 0.037, 0.025],
  caudalSpread: 0.076, dorsalHeight: 0.025, pectoralLength: 0.025, finThickness: 0.002,
} as const;

const SNAKE = {
  length: 0.99, mass: 0.45, headRadius: 0.012,
  radii: [0.009, 0.01, 0.011, 0.012, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.008, 0.002],
} as const;

const AIRCRAFT = {
  spinnerAheadRatio: 0.3, firewallAheadRatio: 0.18, wingLeadAheadRatio: 0.1,
  fuselageBottomRatio: 0.25, roofRatio: 0.72, tailBottomRatio: 0.42, tailTopRatio: 0.53,
  fuselageWidthRatio: 0.1, tailHalfWidthRatio: 0.15, cowlHalfWidthRatio: 0.55, cowlHalfHeight: 0.25,
  wingThicknessRatio: 0.12, strutChordRatio: 0.3, strutRootRatio: 0.2, strutReachRatio: 0.55,
  strutRadius: 0.04, tailplaneSpanRatio: 0.42, tailplaneChordRatio: 0.13, tailplaneThicknessRatio: 0.08,
  finRootRatio: 0.17, finTipRatio: 0.07, finThickness: 0.08, trackRatio: 0.23,
  mainTyreRadius: 0.22, noseTyreRadius: 0.18, tyreWidth: 0.15, gearLegRadius: 0.03,
  spinnerRadius: 0.17, bladeChord: 0.12, bladeThickness: 0.03,
} as const;

const HELICOPTER = {
  noseAheadRatio: 0.16, shoulderBehindRatio: 0.07, cabinBackRatio: 0.06, skidAheadRatio: 0.03,
  finRatio: 0.05, floorRatio: 0.15, roofRatio: 0.64, boomRatio: 0.42, chinRatio: 0.15,
  noseTopRatio: 0.6, noseHalfRatio: 0.4, boomHalfRatio: 0.25, boomTaperRatio: 0.4,
  treadRatio: 1.7, hubRadius: 0.15, mastRadius: 0.07, skidRadius: 0.04, mainChord: 0.254,
  tailChord: 0.1, bladeThickness: 0.03, tailHubOffset: 0.12, finThickness: 0.05,
} as const;

const TREBUCHET = {
  release: 70, armMass: 450, frameWidth: 2, winchRadius: 0.4, winchRatio: 15, mass: 6000,
} as const;

/** A model centred on its own length, placed by its front. */
function fromFront(length: number): IAutoMovieRigidTransform {
  return { position: { x: 0, y: 0, z: -length / 2 }, rotation: IDENTITY };
}

/** The hinges of a body of segments, each named after the segment it moves. */
function hinges(segments: number): string[] {
  return Array.from({ length: segments - 1 }, (_, index): string => `segment${index + 1}`);
}

/** Walk a four-legged animal along a course over the level floor. */
function walk(
  subject: string,
  table: AutoMovieMotionQuadrupedGait.ITable,
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
): IAutoMovieMotionMovementGait {
  return AutoMovieMotionLegged.move({
    table, trajectory, model: playMovement.reference(subject), ground: FLOOR, neck: "neck",
  });
}

/** Move one stock object. */
function study(
  id: string,
  title: string,
  summary: string,
  producer: string,
  moving: Moving | Measured,
  end: number,
  model: ModelChoice = {},
): IScene {
  const about = {
    id: `entity-${id}`, title, summary, setting: "entity" as const, cast: [],
    camera: { view: "three-quarter" as const }, needs: [],
  };
  const object: IPlaygroundComposition.IObject = { subject: "model", producer, x: 0, z: 0, yaw: 0, ...model };
  function played(movement: Moving): Pick<IScene, "composition" | "takes"> {
    return {
      composition: {
        version: 3, seed: id, performers: [], mutuals: [], objects: [object],
        entityMotion: { end, movements: [{ ...movement, subjects: [object.subject] }] },
      },
      takes: [{ label: "Staged take" }],
    };
  }
  return typeof moving === "function"
    ? SceneBuild.lazy(about, (compiler) =>
      played(moving(SceneArchetype.model(object, undefined, compiler), compiler)))
    : { ...about, ...played(moving) };
}

/** Move several objects of one kind by one movement. */
function groupStudy(
  id: string,
  title: string,
  summary: string,
  producer: string,
  group: IPlaygroundComposition.IMovement,
  end: number,
  model: ModelChoice = {},
): IScene {
  const objects: IPlaygroundComposition.IObject[] = group.subjects.map((subject) =>
    ({ subject, producer, x: 0, z: 0, yaw: 0, ...model }),
  );
  return {
    id: `entity-${id}`,
    title,
    summary,
    setting: "entity",
    cast: [],
    composition: {
      version: 3, seed: id, performers: [], mutuals: [], objects,
      entityMotion: { end, movements: [group] },
    },
    takes: [{ label: "Staged take" }],
    camera: { view: "three-quarter" },
    needs: [],
  };
}

/** A dynamic surface uses the stock pool's rectangular footprint. */
function waterStudy(
  id: string,
  title: string,
  summary: string,
  law: IPlaygroundWaterLaw,
): IScene {
  return {
    id: `entity-${id}`,
    title,
    summary,
    setting: "entity",
    cast: [],
    composition: {
      version: 3,
      seed: id,
      performers: [],
      mutuals: [],
      objects: [SceneBuild.object(law.subject, "createPoolWater", undefined, 0, 0, 0, 0, {
        width: 3.5, length: 5,
      })],
      entityMotion: { end: 3, movements: [], water: [law] },
    },
    takes: [{ label: "Staged take" }],
    camera: { view: "three-quarter" },
    needs: [],
  };
}

/** Sail the stock hull on an authored patch of water. */
function sailingStudy(
  id: string,
  title: string,
  summary: string,
  sail: (hull: ISailed) => Moving,
  end: number,
  options?: {
    readonly poolZ?: number;
    readonly water?: readonly IPlaygroundWaterLaw[];
  },
): IScene {
  const water: readonly IPlaygroundWaterLaw[] | undefined = options?.water;
  const dinghy = SceneBuild.object("dinghy", "createDinghy", undefined, 0, 0, 0, 0, { mass: 82 });
  return SceneBuild.lazy({
    id: `entity-${id}`,
    title, summary, setting: "entity", cast: [],
    camera: { view: "three-quarter" },
    needs: [],
  }, (compiler) => {
    const { dimensions: { beam, length }, properties } = SceneArchetype.model(dinghy, undefined, compiler);
    const movement: Moving = sail({
      run: { model: playMovement.reference(dinghy.subject), placement: GROUND, start: 0, end },
      beam: beam!, length: length!, mass: properties!.mass + CREW,
    });
    return {
      composition: {
        version: 3, seed: id, performers: [], mutuals: [],
        objects: [
          dinghy,
          SceneBuild.object("water", "createPoolWater", undefined, 0, options?.poolZ ?? 0, 0, 0, {
            width: 10, length: 21,
          }),
        ],
        entityMotion: {
          end, movements: [{ ...movement, subjects: [dinghy.subject] }],
          ...(water === undefined ? {} : { water: [...water] }),
        },
      },
      takes: [{ label: "Staged take" }],
    };
  });
}

/** The hull with its crew, in metres and kilograms, and the run it makes. */
interface ISailed {
  readonly run: Pick<AutoMovieMotionSail.IPlane, "model" | "placement" | "start" | "end">;
  readonly beam: number;
  readonly length: number;
  readonly mass: number;
}

/** Entity motions that the gallery prepares and the website bakes. */
export const SCENES_ENTITY: readonly IScene[] = [
  {
    id: "entity-cloth-capsule",
    title: "Rounded prop lifts a pinned towel",
    summary: "A stock pike's padded tip lifts the center of a towel held at its four corners. The cloth reacts to the rounded contact and slows the prop.",
    setting: "entity",
    cast: [],
    composition: {
      version: 3, seed: "capsule-cloth", performers: [], mutuals: [],
      objects: [
        SceneBuild.object("towel", "createCloth", "towel", 0, 0, 0, 2.12, {
          width: 0.65, length: 1.25, thickness: 0.0045, arealMass: 0.55,
        }),
        SceneBuild.object("pike", "createStageWeaponProp", "pike", 0.04, 0, 0, 0, {
          height: 2.1, mass: 1.8,
        }),
      ],
      entityMotion: {
        end: 1.5, movements: [],
        cloth: {
          name: "AutoMovieMotionCloth.capsuleExchange",
          subject: "towel", capsule: "pike", velocity: { x: 0, y: 0.52, z: 0 },
        },
      },
    },
    takes: [{ label: "Staged take" }],
    camera: { view: "three-quarter" },
    needs: [],
  },
  waterStudy("ocean", "Crossing gravity waves", "Two waves cross a stretch of water with different wavelengths and speeds.", {
    name: "AutoMovieMotionWave.ocean", subject: "water",
    params: {
      type: "gerstner", level: 0,
      waves: [
        { amplitude: 0.16, length: 2.8, direction: { x: 0.4, y: 0, z: 1 }, steepness: 0.28 },
        { amplitude: 0.06, length: 1.35, direction: { x: 1, y: 0, z: 0.2 }, steepness: 0.12 },
      ],
    },
  }),
  waterStudy("water-spray", "Water spray above a still basin", "A seeded fountain follows the film clock over the stock water surface.", {
    name: "AutoMovieMotionWave.spray", subject: "water",
    params: {
      id: "nozzle", rate: 100, lifetime: 0.78, speed: 3.6,
      direction: { x: 0.18, y: 1, z: 0.1 }, spread: 0.17,
      size: 0.027, seed: 129, maxParticles: 100, lodDistance: 35,
    },
  }),
  sailingStudy("sailing-steady", "Dinghy on a steady reach", "Wind loads the sail and heels the hull as it makes leeway.", ({ run, ...hull }) => ({
    name: "AutoMovieMotionSail.steady",
    movement: AutoMovieMotionSail.steady({ ...run, ...SAIL, hull: { ...HULL, ...hull } }),
  }), 4),
  sailingStudy("sailing-tack", "Dinghy tacks through the wind", "The hull turns through the wind line and its boom crosses on the tack clock.", ({ run, ...hull }) => ({
    name: "AutoMovieMotionSail.turn",
    movement: AutoMovieMotionSail.turn({
      ...run, ...SAIL, hull: { ...HULL, ...hull }, turn: { heading: 225, start: 0.2, rate: 30, acceleration: 45 },
    }),
  }), 4),
  sailingStudy("sailing-wake", "Planing hull and wake", "The dinghy rises onto its planing trim and leaves a wake behind the moving hull.", ({ run, beam, mass }) => ({
    name: "AutoMovieMotionSail.plane",
    movement: AutoMovieMotionSail.plane({ ...run, beam, mass, deadrise: 12, draft: 0.2, centre: 1.65, speed: 4.8 }),
  }), 3, {
    poolZ: 6,
    water: [{
      name: "AutoMovieMotionSail.prepareWake",
      subject: "water",
      params: { hull: "dinghy", speed: 4.8, height: 0.08 },
    }],
  }),
  {
    id: "entity-ox-cart",
    title: "Ox draws a cart",
    summary: "The ox walks straight ahead. The cart follows the hook on the yoke through each stride.",
    setting: "entity",
    cast: [],
    composition: {
      version: 3,
      seed: "ox-cart",
      performers: [],
      mutuals: [],
      objects: [
        SceneBuild.stock("ox", "ox", 0, 0, 0, {
          mass: 300,
          equipment: { yoke: {
            width: 0.8, radius: 0.04, neckAt: 0.28, clearance: 0.01,
            hook: { radius: 0.01, opening: 0.06, depth: 0.05 },
          } },
        }),
        SceneBuild.object("cart", "createCart", "cart", 0, -2, 0, 0, {
          mass: 98, seatHeight: 1.2954, girth: 1.9, withersHeight: 1.6,
          saddleBehind: 0.45, terretX: 0.08, terretHeight: 1.54, tugHeight: 1.12,
          draftHeight: 1.016, buttockLength: 1.72, halfWidthPerGirth: 0.125735,
          lineGripHeight: 1.55, lineGripAhead: 0.35, singleTreeAhead: 0.9,
        }),
      ],
      entityMotion: {
        end: 4,
        movements: [{
          name: "AutoMovieMotionAnimalDraft.prepare",
          subjects: ["ox", "cart"],
          movement: AutoMovieMotionAnimalDraft.prepare({
            animal: walk("ox", GALLERY_GAITS.ox, {
              start: { x: 0, z: 0, heading: 0 },
              cruise: OX_WALK, startSpeed: OX_WALK, endSpeed: OX_WALK,
              legs: [{ kind: "straight", length: 4 * OX_WALK }],
            }),
            cart: { model: playMovement.reference("cart"), site: "hitch" },
          }),
        }],
      },
    },
    takes: [{ label: "Staged take" }],
    camera: { view: "three-quarter" },
    needs: [],
  },
  {
    id: "entity-horse-cart",
    title: "Horse draws a cart",
    summary: "A harnessed horse pulls a two-wheeled cart around a gentle turn. The shaft stays on its hitch while the cart's wheels follow the turn.",
    setting: "entity",
    cast: [],
    composition: {
      version: 3,
      seed: "horse-cart",
      performers: [],
      mutuals: [],
      objects: [
        SceneBuild.stock("horse", "harnessedHorse", 0, 0),
        SceneBuild.object("cart", "createCart", "cart", 0, 0, 0, 0, {
          mass: 98, seatHeight: 1.2954, girth: 1.9, withersHeight: 1.6,
          saddleBehind: 0.45, terretX: 0.08, terretHeight: 1.54, tugHeight: 1.12,
          draftHeight: 1.016, buttockLength: 1.72, halfWidthPerGirth: 0.125735,
          lineGripHeight: 1.55, lineGripAhead: 0.35, singleTreeAhead: 0.9,
        }),
      ],
      entityMotion: {
        end: 5,
        movements: [{
          name: "AutoMovieMotionVehicle.tow",
          subjects: ["horse", "cart"],
          movement: AutoMovieMotionVehicle.tow({
            model: playMovement.reference("cart"),
            site: "hitch",
            leader: walk("horse", GALLERY_GAITS.equine, {
              start: { x: 0, z: -3, heading: 0 },
              time: 0, cruise: 1.8, startSpeed: 1.8, endSpeed: 1.8,
              legs: [
                { kind: "straight", length: 3 },
                { kind: "turn", radius: 8, angle: 35 },
              ],
            }),
          }),
        }],
      },
    },
    takes: [{ label: "Staged take" }],
    camera: { view: "three-quarter" },
    needs: [],
  },
  study("aircraft-climb", "Propeller aircraft climb", "A stock aircraft climbs on a straight course with its propeller turning.", "createAircraft", {
    name: "AutoMovieMotionAircraft.flight",
    movement: AutoMovieMotionAircraft.flight({
      model: MODEL,
      propeller: { link: "propeller", unit: "rpm", keys: [{ at: "start", rate: 1800 }] },
      course: {
        start: { time: 0, position: { x: 0, y: 3, z: -12 }, heading: 0, climb: 3, speed: 15 },
        legs: [{ type: "climb", length: 24, angle: 6, speed: 16 }],
        acceleration: 2, deceleration: 2,
      },
    }),
  }, 1.8, { params: AIRCRAFT }),
  study("aircraft-bank", "Banked aircraft pass", "A powered aircraft banks into a curved pass.", "createAircraft", {
    name: "AutoMovieMotionAircraft.along",
    movement: AutoMovieMotionAircraft.along({
      model: MODEL,
      propeller: { link: "propeller", unit: "rpm", keys: [{ at: "start", rate: 1800 }] },
      bank: 30,
      trajectory: {
        start: { x: 0, z: -10, heading: 0 }, time: 0, cruise: 8,
        startSpeed: 8, endSpeed: 8, legs: [{ kind: "turn", radius: 16, angle: 65 }],
      },
    }),
  }, 2.4, { params: AIRCRAFT }),
  study("helicopter-autorotation", "Helicopter autorotation", "The helicopter flares, levels and settles onto its skids while its main rotor turns.", "createHelicopter", {
    name: "AutoMovieMotionRotorcraft.autorotate",
    movement: AutoMovieMotionRotorcraft.autorotate({
      model: MODEL,
      rotor: "mainRotor",
      descent: {
        position: { x: -3, y: 5, z: 0 }, velocity: { x: 2, y: -1, z: 0 },
        time: 0, heading: 90, pitch: 0, speed: 3, spin: "clockwise",
        keys: [
          { time: 2, position: { x: 1, y: 2, z: 0 }, velocity: { x: 2, y: -2, z: 0 }, pitch: -20, speed: 5 },
          { time: 3, position: { x: 2.5, y: 0.5, z: 0 }, velocity: { x: 1, y: -1, z: 0 }, pitch: -8, speed: 7 },
          { time: 4, position: { x: 3, y: 0, z: 0 }, velocity: { x: 0, y: -0.25, z: 0 }, pitch: 0, speed: 1 },
        ],
      },
    }),
  }, 4.5, { params: HELICOPTER }),
  study("bird-flight", "Bounding bird flight", "The bird alternates wing beats and tucked bounds as it crosses the shot.", "createBird", {
    name: "AutoMovieMotionBird.flight",
    movement: AutoMovieMotionBird.flight({ model: MODEL, course: BIRD_COURSE, wings: WING }),
  }, 2),
  study("bird-wing-binding", "Wings on a prepared course", "The prepared course carries the bird as both wings beat.", "createBird", {
    name: "AutoMovieMotionBird.bindWings",
    movement: AutoMovieMotionBird.bindWings(
      { model: MODEL, wings: { ...WING, mode: "flap" } }, { type: "flight", ...BIRD_COURSE },
    ),
  }, 2),
  study("bird-walk", "Two-footed bird steps", "A bird alternates its two feet along a straight course with its head carried level.", "createBird", (bird, compiler) => ({
    name: "AutoMovieMotionBird.walk", movement: AutoMovieMotionBird.walk({
      model: MODEL,
      ground: FLOOR,
      feet: { left: "leftFoot", right: "rightFoot" },
      // The gait is scaled to the height of the knee.
      reference: compiler.model.product(bird.declaration, { type: "restLinks" }).value!.leftKnee!.position.y,
      trajectory: {
        start: { x: 0, z: -0.12, heading: 0 },
        legs: [{ kind: "straight", length: 0.24 }],
        cruise: 0.15, startSpeed: 0.15, endSpeed: 0.15,
      },
      gait: {
        // A 0.4 s stride with the walk's 62.5% duty factor holds for 0.25 s.
        rows: [{ speed: 0.15, stride: 0.4, deviation: 0, stance: 0.25 }],
        phases: { left: 0, right: 0.5 },
        // @todo A walking pigeon keeps its head still in the world while the body passes under it, then
        //   thrusts it ahead. `nod` pitches the head and moves it nowhere. Once the engine can hold a
        //   link at a place in the world for a part of the stride, hold the head here.
        bob: 0, nod: { range: 0, timing: "bob" }, fold: { legs: 0 }, lift: { legs: 0.1 },
      },
    }),
  }), 1.6),
  study("fish-tail", "Body and tail wave", "A lateral wave grows toward the fish's tail while the snout stays in place.", "createFish", {
    name: "AutoMovieMotionFish.bodyTailPose",
    // The body holds one wave, and the tail sweeps a tenth of the length to each side.
    movement: AutoMovieMotionFish.bodyTailPose({
      model: MODEL, placement: GROUND, hinges: hinges(AutoMovieArchetypeFish.SEGMENTS),
      length: "length", wavelengthRatio: 1, tailRatio: 0.1, frequency: 3, start: 0, end: 3,
    }),
  }, 3, { params: FISH }),
  study("snake-serpentine", "Serpentine body wave", "The snake's articulated body carries a wave from head to tail.", "createSnake", {
    name: "AutoMovieMotionSnake.serpentinePose",
    movement: AutoMovieMotionSnake.serpentinePose({
      model: MODEL, placement: GROUND, hinges: hinges(AutoMovieArchetypeSnake.SEGMENTS),
      length: "length", wavelengthRatio: 2 / 3, frequency: 1, winding: 40, start: 0, end: 3,
    }),
  }, 3, { params: SNAKE }),
  groupStudy("flock", "Birds align in a flock", "The birds turn toward a shared destination while keeping space between neighbours.", "createBird", {
    name: "AutoMovieMotionFlock.plan", subjects: ["lead", "left", "right"],
    movement: AutoMovieMotionFlock.plan({
      ...FLOCK, start: 0, end: 4,
      goal: { type: "placement", placement: { position: { x: 0, y: 1.5, z: 6 }, rotation: IDENTITY } },
    }),
  }, 4),
  groupStudy("guided-flock", "Birds follow a guide", "Three birds follow the course of a moving guide.", "createBird", {
    name: "AutoMovieMotionFlock.birds", subjects: ["lead", "left", "right"],
    movement: AutoMovieMotionFlock.birds({ ...FLOCK, guide: { type: "flight", ...BIRD_COURSE } }),
  }, 2),
  groupStudy("fish-school", "Fish school between two depths", "The moving school stays between the riverbed and its surface.", "createFish", {
    name: "AutoMovieMotionFlock.school", subjects: ["lead", "left", "right"],
    movement: AutoMovieMotionFlock.school({ ...FLOCK, bottom: 1, surface: 2, start: 0, end: 4 }),
  }, 4, { params: FISH }),
  groupStudy("insect-swarm", "Bees in a swarm", "Bees attract and avoid one another without aligning their headings.", "createInsect", {
    name: "AutoMovieMotionFlock.swarm", subjects: ["lead", "left", "right"],
    movement: AutoMovieMotionFlock.swarm({ ...FLOCK, start: 0, end: 4 }),
  }, 4),
  study("insect-wings", "Insect wing sweep", "The bee's coupled wing pairs sweep forward and back on their root hinges.", "createInsect", {
    name: "AutoMovieMotionInvertebrate.insectWings", movement: {
      ...AutoMovieMotionInvertebrate.insectWings({
        mode: "hover", mass: 0.0001, span: 0.025, area: 0.00012, amplitude: 70, frequency: 4,
        shoulders: { left: "leftWing", right: "rightWing" },
      }),
      model: MODEL, course: { type: "placement", placement: GROUND }, start: 0, end: 1,
    },
  }, 1),
  study("flower-wind", "Flower bending in wind", "The flower's stem bends downwind at its own hinge.", "createFlower", {
    name: "AutoMovieMotionProp.vegetationPose",
    movement: AutoMovieMotionProp.vegetationPose({
      model: MODEL, placement: GROUND, link: "stem", branch: STEM, wind: GUSTS, start: 0, end: 3,
    }),
  }, 3, { params: { mass: 0.00213 } }),
  study("shrub-wind", "Shrub in wind", "Separate branches respond to a common wind at their own rest hinges.", "createShrub", {
    name: "AutoMovieMotionProp.vegetationSiblingPose",
    movement: AutoMovieMotionProp.vegetationSiblingPose({ model: MODEL, placement: GROUND, branches: [
      { link: "stem0", branch: { ...STEM, length: 0.55, radius: 0.009, tip: 0.006 } },
      { link: "stem1", branch: { ...STEM, length: 0.45, radius: 0.008, tip: 0.005 } },
      { link: "stem2", branch: { ...STEM, length: 0.51, radius: 0.009, tip: 0.006 } },
    ], wind: GUSTS, start: 0, end: 3 }),
  }, 3),
  study("hinge", "Articulated throwing arm", "A joint profile raises the trebuchet's arm and its mechanical followers.", "createSiegeEngine", {
    name: "AutoMovieMotionProp.articulate",
    movement: AutoMovieMotionProp.articulate({
      model: MODEL, placement: GROUND, tracks: [{ link: "arm", profile: HINGE }],
    }),
  }, 3, { kind: "trebuchet", params: TREBUCHET }),
  study("mechanism", "Motor-driven arm", "The motor moves between two rests on a jerk-limited stroke.", "createSiegeEngine", {
    name: "AutoMovieMotionMachine.stroke",
    movement: AutoMovieMotionMachine.stroke({ model: MODEL, placement: GROUND, motor: "arm", stroke: {
      from: 0, to: 35, start: 0, rate: 30, acceleration: 45, jerk: 80,
    } }),
  }, 3, { kind: "trebuchet", params: TREBUCHET }),
  study("rolling-ball", "Rolling ball", "The ball rolls forward and slows from rolling resistance.", "createSphericalBall", {
    name: "AutoMovieMotionProp.roll", movement: AutoMovieMotionProp.roll({ model: MODEL, motion: {
      from: { position: { x: 0, y: 0.12, z: -2 }, rotation: IDENTITY },
      radius: 0.12, gyration: 2 / 3, velocity: { x: 0, y: 0, z: 1.6 },
      surface: SURFACE, start: 0, end: 3,
    } }),
  }, 3),
  study("sliding-puck", "Sliding puck", "The puck slides without rotating until friction brings it to rest.", "createPuck", {
    name: "AutoMovieMotionProp.slide", movement: AutoMovieMotionProp.slide({ model: MODEL, motion: {
      from: GROUND, velocity: { x: 0, y: 0, z: 1.2 }, surface: SURFACE, start: 0, end: 2,
    } }),
  }, 2),
  study("spinning-disc", "Disc spin-down", "The disc precesses around its contact and settles flat.", "createDiscus", ({ dimensions, properties }) => ({
    name: "AutoMovieMotionProp.spinDown", movement: AutoMovieMotionProp.spinDown({ model: MODEL, motion: {
      tilt: 18, point: ZERO, surface: SURFACE, start: 0,
      radius: dimensions.diameter! / 2, thickness: dimensions.thickness!, mass: properties!.mass,
    } }),
  }), 4, { kind: "women" }),
  study("flutter", "Falling plate", "The plate turns and swings in still air before landing.", "createTablet", {
    name: "AutoMovieMotionProp.flutter", movement: AutoMovieMotionProp.flutter({ model: MODEL, motion: FLUTTER }),
  }, 3),
  study("wind-flutter", "Plate falling across the wind", "The same model falls with the wind applied during preparation.", "createTablet", {
    name: "AutoMovieMotionProp.flutterInWind",
    movement: AutoMovieMotionProp.flutterInWind({ model: MODEL, motion: FLUTTER, wind: WIND }),
  }, 3),
  study("tram", "Tram follows its track", "The tram's front and rear reference points follow one curved track.", "createRailCarriage", {
    name: "AutoMovieMotionRail.tram", movement: AutoMovieMotionRail.tram({
      path: RAIL_PATH, car: { model: MODEL, length: RAIL_LENGTH, mount: RAIL_MOUNT },
      run: { from: 30, to: 75, start: 0, rate: 8, acceleration: 3, jerk: 8 },
    }),
  }, 10),
  groupStudy("train", "Train follows its track", "Two coupled carriages follow one track and keep their order through the turn.", "createRailCarriage", {
    name: "AutoMovieMotionRail.train", subjects: ["front", "rear"], movement: AutoMovieMotionRail.train({
      path: RAIL_PATH,
      cars: ["front", "rear"].map((car) =>
        ({ model: playMovement.reference(car), length: RAIL_LENGTH, mount: RAIL_MOUNT })),
      run: { from: 47, to: 88, start: 0, rate: 8, acceleration: 3, jerk: 8 },
    }),
  }, 9),
  groupStudy("traffic", "Two cars share a lane", "A following car adjusts its speed to the one ahead on the street.", "createCar", {
    name: "AutoMovieMotionTraffic.street", subjects: ["front", "rear"], movement: AutoMovieMotionTraffic.street({
      lanes: [{ id: "through", width: 3, limit: 5, trajectory: ROAD }],
      vehicles: [
        { id: "front", lane: "through", distance: 10, speed: 2, start: 0, length: CAR_LENGTH, width: 1.75 },
        { id: "rear", lane: "through", distance: 3, speed: 3, start: 0, length: CAR_LENGTH, width: 1.75 },
      ], start: 0, end: 2.5,
    }),
    mounts: [fromFront(CAR_LENGTH), fromFront(CAR_LENGTH)],
  }, 2.5, SEDAN),
  study("vehicle-drift", "Car countersteers through a slide", "The chassis yaws across the route while the wheels keep rolling.", "createCar", {
    name: "AutoMovieMotionVehicle.drift",
    movement: AutoMovieMotionVehicle.drift({ model: MODEL, trajectory: ROAD, slide: { ...SLIP, angle: 15 } }),
  }, 8, SEDAN),
  study("vehicle-skid", "Car skids in a straight line", "The rear wheels lock over a named stretch of road without yawing the chassis.", "createCar", {
    name: "AutoMovieMotionVehicle.skid",
    movement: AutoMovieMotionVehicle.skid({ model: MODEL, trajectory: ROAD, slide: SLIP }),
  }, 8, SEDAN),
  study("vehicle-handbrake", "Car turns under the handbrake", "The rear wheels lock while the chassis turns through the slide.", "createCar", {
    name: "AutoMovieMotionVehicle.handbrakeTurn",
    movement: AutoMovieMotionVehicle.handbrakeTurn({ model: MODEL, trajectory: ROAD, slide: { ...SLIP, angle: 20 } }),
  }, 8, SEDAN),
  study("spacecraft-slew", "Spacecraft attitude change", "The spacecraft turns between two still orientations without changing its position.", "createSpacecraft", {
    name: "AutoMovieMotionSpacecraft.slew", movement: AutoMovieMotionSpacecraft.slew({ model: MODEL, position: ZERO, turn: {
      from: IDENTITY, to: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      start: 0.2, rate: 35, acceleration: 50, jerk: 100,
    } }),
  }, 4),
  study("spacecraft-orbit", "Orbit from elements", "The spacecraft follows an authored circular arc around the origin.", "createSpacecraft", {
    name: "AutoMovieMotionSpacecraft.orbit",
    movement: AutoMovieMotionSpacecraft.orbit({ model: MODEL, course: { elements: ORBIT, epoch: 0, mu: MU } }),
  }, 7),
  study("spacecraft-orbit-state", "Orbit from an entry state", "The same circular arc is authored with position and velocity.", "createSpacecraft", {
    name: "AutoMovieMotionSpacecraft.orbitFromState", movement: AutoMovieMotionSpacecraft.orbitFromState({
      model: MODEL, epoch: 0, mu: MU,
      state: { position: { x: 0, y: 0, z: 20 }, velocity: { x: Math.sqrt(MU / 20), y: 0, z: 0 } },
    }),
  }, 7),
  study("spacecraft-launch", "Spacecraft launch", "The craft lifts vertically and pitches over during its first burn.", "createSpacecraft", {
    name: "AutoMovieMotionSpacecraft.launch", movement: AutoMovieMotionSpacecraft.launch({ model: MODEL, course: {
      pad: ZERO, start: 0.25, stages: [{ dry: 1_000, propellant: 100, thrust: 20_000, impulse: 100 }],
      payload: 20, heading: 90, pitchTime: 1, pitch: 15,
    } }),
  }, 4),
  study("spacecraft-land", "Spacecraft powered landing", "The craft brakes its descent and settles onto the pad.", "createSpacecraft", {
    name: "AutoMovieMotionSpacecraft.land", movement: AutoMovieMotionSpacecraft.land({ model: MODEL, course: {
      from: { position: { x: 0, y: 3, z: 0 }, velocity: { x: 0, y: -2, z: 0 } },
      start: 0, pad: ZERO, touchdown: 3, sink: 0, minimum: 0, maximum: 20, tilt: 20, gravity: 9.81,
    } }),
  }, 3.5),
  study("spacecraft-dock", "Spacecraft docking approach", "The spacecraft aligns with the port and closes along its approach axis.", "createSpacecraft", {
    name: "AutoMovieMotionSpacecraft.dock", movement: AutoMovieMotionSpacecraft.dock({ model: MODEL, course: {
      rate: 0.001, from: { position: { x: 2, y: 0, z: -14 }, velocity: ZERO },
      port: ZERO, axis: { x: 0, y: 0, z: -1 }, corridor: 5, contact: 0.25,
      start: 0, corridorTime: 5, end: 12,
    } }),
  }, 12),
  study("quadruped-pose", "Quadruped posture keys", "The dog bends its head and returns through declared posture keys.", "createDog", {
    name: "AutoMovieMotionLegged.pose", movement: AutoMovieMotionLegged.pose({
      ...STANDING,
      keys: [
        { time: 0, posture: "stand" },
        { time: 1.5, posture: "stand", turns: { head: [12, 0, 0] } },
        { time: 3, posture: "stand" },
      ],
    }),
  }, 3, { params: DOG }),
  study("quadruped-sit", "Dog sits", "The dog settles onto its haunches.", "createDog", {
    name: "AutoMovieMotionQuadruped.sit",
    movement: AutoMovieMotionQuadruped.sit({ ...STANDING, start: 0.25, end: 3.25 }),
  }, 3.5, { params: DOG }),
  study("quadruped-stand", "Dog stands", "The seated dog rises from its haunches and holds a square stance.", "createDog", {
    name: "AutoMovieMotionQuadruped.stand",
    movement: AutoMovieMotionQuadruped.stand({ ...STANDING, start: 0.25, end: 3.25 }),
  }, 3.5, { params: DOG }),
  study("quadruped-attend", "Dog turns toward a cue", "The dog holds its stance and turns its head when the cue arrives.", "createDog", {
    name: "AutoMovieMotionQuadruped.attend", movement: AutoMovieMotionQuadruped.attend({ ...STANDING, start: 0, end: 3, attention: {
      links: ["neck", "head"], start: 0.5, end: 3, ease: 1,
      target: { type: "world", transform: { position: { x: 1, y: 0.6, z: 1.5 }, rotation: IDENTITY } },
    } }),
  }, 3, { params: DOG }),
  study("quadruped-shake", "Dog shakes in place", "The dog shakes its head and returns to rest with its feet planted.", "createDog", {
    name: "AutoMovieMotionQuadruped.shake", movement: AutoMovieMotionQuadruped.shake({
      ...STANDING,
      window: {
        start: 0.25, end: 1.5, links: ["neck"], rate: 3, amplitude: 9,
      },
    }),
  }, 2, { params: DOG }),
];
