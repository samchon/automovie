import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieMotionMovementGait,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionAnimalDraft,
  AutoMovieMotionBird,
  AutoMovieMotionFlock,
  AutoMovieMotionInvertebrate,
  AutoMovieMotionLegged,
  AutoMovieMotionProp,
  AutoMovieMotionQuadruped,
  type AutoMovieMotionQuadrupedGait,
  AutoMovieMotionRail,
  AutoMovieMotionSail,
  AutoMovieMotionSpacecraft,
  AutoMovieMotionVehicle,
} from "@automovie/motions";

import { GALLERY_GAITS } from "../../playground/data/GALLERY_GAITS";
import { playMovement } from "../../playground/package/playMovement";
import { slowestPace } from "../../playground/package/slowestPace";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IPlaygroundWaterLaw } from "../../playground/structures/IPlaygroundWaterLaw";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
/** Where every study of one object places it. */
const GROUND: IAutoMovieRigidTransform = { position: ZERO, rotation: IDENTITY };
const FLOOR = { type: "plane" as const, height: 0 };
/** The one object of a study. */
const MODEL = playMovement.reference("model");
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
const MU: number = 160;
const DOG = { mass: 22 };
/** The dog on the floor, with the feet and proportions its gait table names. */
const STANDING = { model: MODEL, table: GALLERY_GAITS.dog, ground: FLOOR };
/** The one speed in m/s at which the walk of the oxen was measured. */
const OX_WALK: number = slowestPace(GALLERY_GAITS.ox);
const RAIL_LENGTH: number = 75 * 0.3048;
/** A carriage is modelled about its middle and runs by its front. */
const RAIL_MOUNT: IAutoMovieRigidTransform = fromFront(RAIL_LENGTH);
const RAIL_PATH = { points: [{ x: 0, y: 0, z: -55 }, { x: 0, y: 0, z: -5 }, { x: 15, y: 0, z: 45 }] };
// Staged loading and hydrostatics for the stock two-person Feva hull.
const CREW: number = 146;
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

/** A model centred on its own length, placed by its front. */
function fromFront(length: number): IAutoMovieRigidTransform {
  return { position: { x: 0, y: 0, z: -length / 2 }, rotation: IDENTITY };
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
  study("bird-flight", "Bounding bird flight", "The bird alternates wing beats and tucked bounds as it crosses the shot.", "createBird", {
    name: "AutoMovieMotionBird.flight",
    movement: AutoMovieMotionBird.flight({ model: MODEL, course: BIRD_COURSE, wings: WING }),
  }, 2),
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
  study("spacecraft-orbit-state", "Orbit from an entry state", "The same circular arc is authored with position and velocity.", "createSpacecraft", {
    name: "AutoMovieMotionSpacecraft.orbitFromState", movement: AutoMovieMotionSpacecraft.orbitFromState({
      model: MODEL, epoch: 0, mu: MU,
      state: { position: { x: 0, y: 0, z: 20 }, velocity: { x: Math.sqrt(MU / 20), y: 0, z: 0 } },
    }),
  }, 7),
  study("spacecraft-land", "Spacecraft powered landing", "The craft brakes its descent and settles onto the pad.", "createSpacecraft", {
    name: "AutoMovieMotionSpacecraft.land", movement: AutoMovieMotionSpacecraft.land({ model: MODEL, course: {
      from: { position: { x: 0, y: 3, z: 0 }, velocity: { x: 0, y: -2, z: 0 } },
      start: 0, pad: ZERO, touchdown: 3, sink: 0, minimum: 0, maximum: 20, tilt: 20, gravity: 9.81,
    } }),
  }, 3.5),
  study("quadruped-stand", "Dog stands", "The seated dog rises from its haunches and holds a square stance.", "createDog", {
    name: "AutoMovieMotionQuadruped.stand",
    movement: AutoMovieMotionQuadruped.stand({ ...STANDING, start: 0.25, end: 3.25 }),
  }, 3.5, { params: DOG }),
];
