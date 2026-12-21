import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, object, person, scene, to }: typeof SceneBuild = SceneBuild;

/** Height of the fixed kitchen and laundry worktops, metres. */
const TOP: number = SceneBuild.COUNTER_TOP;

// The pan stands on the stirring right hand's side, as the useTool law's
// own stir case stages it: stirred at the body's midline, the right
// forearm would cross the belly.
const KITCHEN_PAN: IPlaygroundComposition.IObject = fixture(
  "pan",
  "createVessel",
  "saucepan",
  -0.18,
  0.39,
  0,
  TOP,
  { mass: 1.2 },
);
const KITCHEN_PAN_MODEL: SceneArchetype.Model = SceneArchetype.model(KITCHEN_PAN);
const KITCHEN_PAN_INSIDE = KITCHEN_PAN_MODEL.affordance("inside");
const KITCHEN_PAN_RIM = KITCHEN_PAN_MODEL.affordance("rim");
const KITCHEN_STIR_CENTRE: IAutoMovieMotionFrameTarget = {
  type: "offset",
  of: { type: "site", entity: "pan", site: "inside" },
  axes: "world",
  transform: {
    position: {
      x: 0,
      y: (KITCHEN_PAN_RIM.frame.translation.y - KITCHEN_PAN_INSIDE.frame.translation.y) / 2,
      z: 0,
    },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};
const KITCHEN_STIR_RADIUS: number = KITCHEN_PAN_INSIDE.width! / 4;

/** Inclined downward +112.5° about X in the pan frame so the spoon clears the rim. */
const KITCHEN_STIR_OFFSET: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(112.5),
};

/** The world frame the mop's stroke poses are authored in. */
const MOP_FRAME: IAutoMovieMotionFrameTargetWorld = {
  type: "world",
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

/** The mop standing upright on its pad where the scene places it. */
const MOP_PARKED: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0.35 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** A spoon lying flat and transverse (+X) on the counter, bowl up, palm-down grip. */
const SPOON_TRANSVERSE = { x: -0.5, y: -0.5, z: -0.5, w: 0.5 } as const;

/** The rigid 120 mm pad of createMopArchetype pivots on its trailing edge. */
const MOP_TILT: number = 20;
const MOP_LIFT: number = 0.06 * Math.sin(MOP_TILT * AutoMovieGeometryQuaternion.DEG2RAD);

/** A fixture keeps its authored frame while hands use its contacts. */
function fixture(
  subject: string,
  producer: string,
  kind: string,
  x: number,
  z: number,
  yaw: number = 0,
  y: number = 0,
  params?: Record<string, IPlaygroundComposition.IObjectParameter>,
): IPlaygroundComposition.IObject {
  return { ...object(subject, producer, kind, x, z, yaw, y, params), fixed: true };
}

/** Move the same hinge's riding handle by a relative swing in degrees. */
function washerDoor(
  hand: AutoMovieHumanSide,
  swing: number,
): SceneBuild.Action {
  return act("operate", {
    type: "drive",
    target: { type: "site", entity: "washer", site: "doorHandle" },
    effector: { type: "hand", side: hand, surface: "grip" },
    mechanism: { type: "swing", angle: swing },
    grip: true,
    reach: 0.35,
    gripClosed: 0.14,
    stroke: 0.55,
    relax: 0.35,
  });
}

/**
 * Three played household sequences with real object handoffs.
 *
 * Charades supplies the everyday task taxonomy and ParaHome shows connected
 * stages and operated household fixtures. The floor pass is a straight
 * two-handed push, one documented mopping pattern.
 *
 * https://arxiv.org/abs/1604.01753 https://jlogkim.github.io/parahome/
 * https://pubmed.ncbi.nlm.nih.gov/2753016/
 * https://pubmed.ncbi.nlm.nih.gov/11733124/
 */
const KITCHEN_PREP_AND_CLEAR: IScene = scene(
    {
      id: "kitchen-prep-and-clear",
      title: "Kitchen prep and cleanup",
      summary:
        "A cook stirs a saucepan, sets the spoon in a cleanup tray, and clears the counter.",
      setting: "work",
      roles: { cook: "cook" },
      needs: [],
    },
    "kitchen-prep-and-clear",
    [
      person("cook", "f1", 0, 0, 0, [
        act("pickUp", {
          prop: "spoon",
          handle: "grip",
          hand: "right",
          lift: 0.08,
          reach: 0.45,
          gripClosed: 0.12,
          liftOff: 0.2,
          lifted: 0.35,
          carry: SceneBuild.carryTarget("right"),
          use: { tip: "face", line: "square" },
        }),
        act("useTool", {
          tool: "stir",
          prop: "spoon",
          side: "right",
          on: KITCHEN_STIR_CENTRE,
          count: 2,
          cycleSeconds: 0.7,
          approach: 0.45,
          recover: 0.45,
          path: { type: "circle", radius: KITCHEN_STIR_RADIUS, turns: 1, start: "near" },
          offset: KITCHEN_STIR_OFFSET,
        }),
        act("putDown", {
          type: "world",
          prop: "spoon",
          hand: "right",
          to: { x: -0.32, y: TOP + 0.017, z: 0.345 },
          rotation: SPOON_TRANSVERSE,
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
        act("wipe", {
          hand: "left",
          on: {
            type: "world",
            transform: {
              position: { x: 0.28, y: TOP, z: 0.35 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          count: 1,
          radius: 0.09,
          speed: 0.45,
          approachSeconds: 0.45,
          recoverSeconds: 0.45,
        }),
        act("stand", { hold: 0.3 }),
      ]),
    ],
    [
      fixture("counter", "createTable", "counter", 0, 0.6, 180, 0, { length: 1.8, mass: 65 }),
      KITCHEN_PAN,
      fixture("tray", "createTray", "tray", -0.43, 0.42, 0, TOP, { mass: 0.4, wall: 0.004 }),
      {
        ...object("spoon", "createTool", "spoon", -0.28, 0.32, 0, TOP + 0.005, {
          length: 0.15,
          bowl: 0.04,
          gripDiameter: 0.01,
          mass: 0.04,
        }),
        rotation: SPOON_TRANSVERSE,
      },
    ],
  );

export const SCENES_HOUSEHOLD: readonly IScene[] = [
  {
    ...KITCHEN_PREP_AND_CLEAR,
    takes: KITCHEN_PREP_AND_CLEAR.takes.map((take: IScene.ITake): IScene.ITake =>
      take.bodies?.cook === "m2"
        ? { ...take, objects: { ...take.objects, pan: { z: 0.47 } } }
        : take,
    ),
  },
  scene(
    {
      id: "load-the-washer",
      title: "Load the washer",
      summary:
        "A folded cloth goes from a basket through the open washer door and stays in the drum after the door closes.",
      setting: "everyday",
      roles: { resident: "resident" },
      needs: [],
    },
    "load-the-washer",
    [
      // Stand between the laundry basket and the shut handle. The left
      // forearm can open the door without crossing the chest, and the right
      // hand takes the bundle on its own side before stepping to the drum.
      person("resident", "f1", -0.26, -0.065, 0, [
        washerDoor("left", 94),
        act("pickUp", {
          prop: "cloth",
          handle: "grip",
          hand: "right",
          lift: 0.29,
          reach: 0.45,
          gripClosed: 0.12,
          liftOff: 0.25,
          lifted: 0.35,
          carry: SceneBuild.carryTarget("right"),
        }),
        // Far enough back that the cloth's crossing to the port clears every
        // stock body's chest; a shorter arm stoops to the drum floor.
        act("walk", {
          to: to(0.02, -0.08),
          facing: { type: "yaw", yaw: 0 },
          pace: "slow",
        }),
        act("stand", { hold: 0.2 }),
        // The hand carries the cloth about 0.6 m from its carry to the drum
        // floor and back, each way on the free-space transport rule's
        // 0.25 + 0.5 D seconds (provisional); the 0.2 s dwell is provisional.
        act("loadLaundry", {
          bundle: "cloth",
          side: "right",
          baseSite: "face",
          receiving: { type: "site", entity: "washer", site: "drumSeat" },
          setback: 0.12,
          retreat: 0.12,
          approachSeconds: 0.55,
          dwellSeconds: 0.2,
          retractSeconds: 0.55,
        }),
        act("walk", {
          to: to(0.12, -0.13),
          facing: { type: "yaw", yaw: 0 },
          pace: "slow",
        }),
        act("stand", { hold: 0.2 }),
        washerDoor("right", -94),
        act("stand", { hold: 0.3 }),
      ]),
    ],
    [
      fixture("stand", "createTable", "counter", -0.04, 0.56, 180, 0, { length: 1.8, mass: 65 }),
      fixture("washer", "createAppliance", "washingMachine", 0, 0.77, 180, TOP),
      {
        ...fixture("basket", "createTray", "basket", -0.54, 0.38, 90, TOP, {
          mass: 0.8,
          wall: 0.006,
          grip: 0.02,
          clearance: 0.06,
        }),
        seed: 1,
      },
      object("cloth", "createCleaning", "cloth", -0.535, 0.28, 90, TOP + 0.012),
    ],
  ),
  scene(
    {
      id: "mop-the-floor",
      title: "Mop the floor",
      summary:
        "A resident takes the mop in both hands, pushes the pad across the floor and draws it back upright.",
      setting: "everyday",
      roles: { resident: "resident" },
      needs: [],
    },
    "mop-the-floor",
    [
      person("resident", "f1", 0, 0, 0, [
        // Both hands take the stationary shaft before the pad moves 0.25 m.
        act("mop", {
          tool: "mop",
          approachSeconds: 0.8,
          frame: MOP_FRAME,
          ready: MOP_PARKED,
          far: {
            position: { x: MOP_PARKED.position.x, y: MOP_LIFT, z: MOP_PARKED.position.z + 0.25 },
            rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-MOP_TILT),
          },
          recovered: MOP_PARKED,
          strokeSeconds: 1,
          recoverSeconds: 0.8,
          leftGrip: "upperGrip",
          rightGrip: "lowerGrip",
        }),
        act("stand", { hold: 0.35 }),
      ]),
    ],
    [
      // A long shaft raises the lower grip for the taller resident at full push.
      object("mop", "createLongTool", "mop", MOP_PARKED.position.x, MOP_PARKED.position.z, 0, 0, {
        length: 1.4,
        mass: 0.9,
        width: 0.35,
        shaftDiameter: 0.025,
      }),
    ],
  ),
];
