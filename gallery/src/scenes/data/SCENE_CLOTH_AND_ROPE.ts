import type { IAutoMovieMotionFrameTargetWorld, IAutoMovieRigidTransform } from "@automovie/interface";
import type { AutoMovieMotionHumanObject, AutoMovieMotionHumanTextile } from "@automovie/motions";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { sceneFrame } from "./sceneFrame";

const { act, object, person, scene } = SceneBuild;
/** The heights of the towel's bench and of the benches of the sheet and the rope, metres. */
const TOP = 0.914;
const BAR = 1.067;
const ROTATION = { x: 0, y: 0, z: 0, w: 1 };

function textile(
  subject: string,
  producer: "createCloth" | "createCord",
  model: string,
  x: number, y: number, z: number, yaw: number,
  dimensions: NonNullable<IPlaygroundComposition.IObject["params"]>,
  soft: AutoMovieMotionHumanObject.ITextile,
): IPlaygroundComposition.IObject {
  return { ...object(subject, producer, model, x, z, yaw, y, dimensions), soft };
}

/** An authored native material discretization at stations with a flat support. */
function grid(columns: number, rows: number, height: number, step: number, speed: number): AutoMovieMotionHumanObject.ITextile {
  return {
    columns, rows, friction: 0.4,
    solver: {
      fixedStepDuration: step, referenceSpeed: speed, maxSteps: 7200,
      gravity: { x: 0, y: -9.80665, z: 0 }, drag: 1.2, iterations: 6,
      stiffness: { structural: 0.95, shear: 0.7, bend: 0.12 },
      compliance: { structural: 0.000001, shear: 0.000015, bend: 0.0006 },
    },
    colliders: [{ kind: "plane", id: "station", normal: { x: 0, y: 1, z: 0 }, offset: height }],
  };
}

const PANEL_COLUMNS = 7;

/**
 * A particle of a panel of {@link PANEL_COLUMNS} columns. Column 0 is the
 * panel's own +X edge and row 0 its -Z edge.
 */
function particle(row: number, column: number): number {
  return row * PANEL_COLUMNS + column;
}

function spread(x: number, width: number, height: number, forward: number): AutoMovieMotionHumanTextile.Hands<IAutoMovieMotionFrameTargetWorld> {
  return { left: SceneBuild.world(x + width / 2, height, forward), right: SceneBuild.world(x - width / 2, height, forward) };
}

const TOWEL_X = -3;
const TOWEL_WIDTH = 0.6;
const TOWEL_LENGTH = 1.2;
const TOWEL_THICKNESS = 0.004;
const TOWEL_Z = 0.39;
/** Turned a quarter, so column 0 is the edge nearest the folder and the rows run to the folder's left. */
const TOWEL = textile("towel", "createCloth", "towel", TOWEL_X, TOP, TOWEL_Z, 90,
  { width: TOWEL_WIDTH, length: TOWEL_LENGTH, thickness: TOWEL_THICKNESS, arealMass: 0.55 },
  { ...grid(PANEL_COLUMNS, 5, TOP, 1 / 120, 1), anchors: [
    { id: "far-left", particle: particle(4, PANEL_COLUMNS - 1), position: null },
    { id: "far-right", particle: particle(0, PANEL_COLUMNS - 1), position: null },
  ] },
);
const TOWEL_EDGE = spread(TOWEL_X, TOWEL_LENGTH / 2,
  TOP + TOWEL_THICKNESS / 2, TOWEL_Z - TOWEL_WIDTH / 2);

const STAFF_TOP = 0.734;
const STAFF = object("staff", "createCloth", "flag", -0.22, 0.26, 0, STAFF_TOP,
  { width: 0.6, length: 0.95, staffLength: 1.6, staffDiameter: 0.026, thickness: 0.00035, arealMass: 0.105, staffMass: 0.695 });
const FLAG = textile("flag", "createCloth", "flag", STAFF.x, STAFF_TOP, STAFF.z, STAFF.yaw,
  STAFF.params!, { ...grid(7, 9, 0, 1 / 120, 1), staff: STAFF.subject });
/** Pose the staff around the gripped contact rather than the bottom of the shaft. */
function staffPose(grip: number, x: number, y: number, z: number, degrees: number): IAutoMovieRigidTransform {
  const rotation = sceneFrame.axisAngle({ x: 0, y: 0, z: 1 }, degrees);
  const offset = sceneFrame.rotateVector(rotation, { x: 0, y: grip, z: 0 });
  return { position: { x: x - offset.x, y: y - offset.y, z }, rotation };
}

const SHEET_X = 3;
const SHEET_WIDTH = 1.68;
const SHEET_LENGTH = 2.44;
const SHEET_THICKNESS = 0.0004;
const SHEET_EDGE = 0.24;
const SHEET = textile("sheet", "createCloth", "sheet", SHEET_X, BAR,
  SHEET_EDGE + SHEET_LENGTH / 2, 0,
  { width: SHEET_WIDTH, length: SHEET_LENGTH, thickness: SHEET_THICKNESS, arealMass: 0.13 }, grid(PANEL_COLUMNS, 11, BAR, 1 / 120, 2));
const SHEET_GRIPS = spread(SHEET_X, SHEET_WIDTH / 3, BAR + SHEET_THICKNESS / 2, SHEET_EDGE);

const ROPE_X = 6;
const ROPE_DEPTH = 0.3;
const ROPE_DIAMETER = 0.02;
const ROPE = textile("rope", "createCord", "rope", ROPE_X + 1.1, BAR, ROPE_DEPTH, 0,
  { length: 3, diameter: ROPE_DIAMETER, linearMass: 0.25 }, grid(1, 31, BAR, 1 / 180, 0.7));
const ROPE_GRIPS = spread(ROPE_X, 0.4, BAR, ROPE_DEPTH);

const SHOE = object("shoe", "createLaceUpShoe", undefined, ROPE_X, 0.44, 0, BAR, { length: 0.27, width: 0.115, mass: 0.24 });
const LACE_DIAMETER = 0.0048;

const BANNER_X = -6;
const BANNER_WIDTH = 0.4;
const BANNER_COLUMNS = 5;
const BANNER_ROWS = 13;
const POLE = object("pole", "createPolearm", "staff", BANNER_X - 0.24, 0.36, 0, 0,
  { length: 2.4, diameter: 0.028, mass: 0.9 });

const CLOTH_AND_ROPE_ABOUT: SceneBuild.IAbout = {
  id: "cloth-and-rope", title: "Cloth and rope", setting: "work", needs: [],
  summary: "A towel folded, a flag waved, a sheet shaken out, a rope pulled, a shoelace tied and a banner carried on its pole.",
  roles: {
    folder: "folds the towel", waver: "waves the flag", shaker: "shakes the sheet",
    cord: "pulls the rope and ties the lace", bearer: "carries the banner",
  },
};

export const SCENE_CLOTH_AND_ROPE: IScene = SceneBuild.lazyScene(
  CLOTH_AND_ROPE_ABOUT,
  (compiler) => {
    const grip: number = SceneArchetype.model(STAFF, undefined, compiler).affordance("grip").frame.translation.y;
    const shoeModel: SceneArchetype.Model = SceneArchetype.model(SHOE, undefined, compiler);
    const leftEye = shoeModel.affordance("laceLeft").frame.translation;
    const rightEye = shoeModel.affordance("laceRight").frame.translation;
    const laceZ = SHOE.z + (leftEye.z + rightEye.z) / 2;
    const laceHeight = BAR + (leftEye.y + rightEye.y) / 2;
    const lace = textile("lace", "createCord", "lace", ROPE_X, laceHeight, laceZ, 0,
      { length: 1, diameter: LACE_DIAMETER, linearMass: 0.00175 }, { ...grid(1, 81, BAR, 1 / 480, 0.85), anchors: [
        { id: "left-eye", particle: 38, position: null,
          binding: { kind: "node", node: SHOE.subject, offset: leftEye } },
        { id: "right-eye", particle: 42, position: null,
          binding: { kind: "node", node: SHOE.subject, offset: rightEye } },
      ] });
    // Draped from the eyelet anchors onto the bar, particles 20 and 60 rest 0.438 m
    // apart at bar height, comfortably inside shoulder-width reach for every body.
    const laceGrips = spread(ROPE_X, 0.438, BAR, laceZ);
    // The banner's inner edge is tied to the pole at its top and at its middle, so the
    // cloth follows the pole's own places wherever the bearer takes it.
    const poleModel: SceneArchetype.Model = SceneArchetype.model(POLE, undefined, compiler);
    const poleTop: number = poleModel.affordance("tip").frame.translation.y;
    const poleMiddle: number = poleModel.affordance("shaft").frame.translation.y;
    const banner: IPlaygroundComposition.IObject = {
      ...textile("banner", "createCloth", "sheet", POLE.x - BANNER_WIDTH / 2, (poleTop + poleMiddle) / 2, POLE.z, 0,
        { width: BANNER_WIDTH, length: poleTop - poleMiddle, thickness: 0.00035, arealMass: 0.105 },
        { ...grid(BANNER_COLUMNS, BANNER_ROWS, 0, 1 / 120, 1), anchors: [
          { id: "upper-tie", particle: 0, position: null,
            binding: { kind: "site", prop: POLE.subject, site: "tip" } },
          { id: "lower-tie", particle: BANNER_COLUMNS * (BANNER_ROWS - 1), position: null,
            binding: { kind: "site", prop: POLE.subject, site: "shaft" } },
        ] }),
      // The panel hangs upright, its length down the pole.
      rotation: sceneFrame.axisAngle({ x: 1, y: 0, z: 0 }, 90),
    };
    return scene(
      CLOTH_AND_ROPE_ABOUT,
      "cloth-and-rope",
      [
        person("folder", "f1", TOWEL_X, 0, 0, [act("foldTowel", {
          prop: TOWEL.subject, approach: 0.5, hold: 0.55, withdraw: 0.4,
          grasp: { left: { particle: particle(3, 0), at: TOWEL_EDGE.left }, right: { particle: particle(1, 0), at: TOWEL_EDGE.right } },
          lift: { seconds: 0.42, to: spread(TOWEL_X, 0.58, 1.26, 0.29) },
          fold: { seconds: 0.55, to: spread(TOWEL_X, 0.58, 1.17, 0.5) },
        })]),
        person("waver", "m1", 0, 0, 0, [
          act("pickUp", { prop: STAFF.subject, hand: "right", handle: "grip", lift: 0.06, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
          act("waveFlag", {
            flag: FLAG.subject, staff: STAFF.subject, side: "right", frame: SceneBuild.world(0, 0, 0),
            outward: { seconds: 0.45, pose: staffPose(grip, -0.4, 1.2, 0.29, 24) },
            inward: { seconds: 0.55, pose: staffPose(grip, -0.08, 1.26, 0.35, -24) },
            settle: { seconds: 0.45, pose: staffPose(grip, -0.24, 1.22, 0.3, 0) },
          }),
        ]),
        person("shaker", "m2", SHEET_X, 0, 0, [act("shakeSheet", {
          prop: SHEET.subject, approach: 0.48, hold: 0.4, withdraw: 0.5,
          grasp: { left: { particle: particle(0, 2), at: SHEET_GRIPS.left }, right: { particle: particle(0, 4), at: SHEET_GRIPS.right } },
          open: { seconds: 0.45, to: spread(SHEET_X, 0.6, 1.39, 0.2) },
          snap: { seconds: 0.29, to: spread(SHEET_X, 0.6, 1.18, 0.47) },
          catch: { seconds: 0.4, to: spread(SHEET_X, 0.58, 1.29, 0.33) },
        })]),
        person("cord", "f2", ROPE_X, 0, 0, [
          act("pullRope", {
            prop: ROPE.subject, approach: 0.45, hold: 0.28, withdraw: 0.38,
            grasp: { left: { particle: 24, at: ROPE_GRIPS.left }, right: { particle: 28, at: ROPE_GRIPS.right } },
            pull: { seconds: 0.6, to: spread(ROPE_X, 0.4, 1.21, 0.14) },
          }),
          act("tieShoelace", {
            prop: lace.subject, approach: 0.5, hold: 0.46, withdraw: 0.42,
            grasp: { left: { particle: 20, at: laceGrips.left }, right: { particle: 60, at: laceGrips.right } },
            cross: { seconds: 0.62, to: { left: SceneBuild.world(ROPE_X - 0.08, laceHeight + 0.10, laceZ - 0.08),
              right: SceneBuild.world(ROPE_X + 0.10, laceHeight + 0.015, laceZ + 0.03) } },
            thread: { seconds: 0.58, to: { left: SceneBuild.world(ROPE_X - 0.07, laceHeight + 0.02, laceZ + 0.03),
              right: SceneBuild.world(ROPE_X + 0.06, laceHeight + 0.1, laceZ - 0.09) } },
            cinch: { seconds: 0.64, to: spread(ROPE_X, 0.6, laceHeight + 0.025, laceZ - 0.04) },
          }),
        ]),
        person("bearer", "m1", BANNER_X, 0, 0, [
          // The hand closes 1.05 m up the pole, below the lower tie.
          act("pickUp", { prop: POLE.subject, hand: "right", handle: "shaft", along: 0.44, lift: 0, reach: 0.6, gripClosed: 0.2 }),
          act("walkWithLoad", {
            loads: [{ prop: POLE.subject, side: "right", pose: { position: { x: -0.24, y: 0.12, z: 0.32 }, rotation: ROTATION } }],
            route: { target: SceneBuild.world(BANNER_X, 0, 3) }, seconds: 3.2, hold: 1.2,
          }),
        ]),
      ],
      [
        TOWEL, STAFF, FLAG, SHEET, ROPE, SHOE, lace, POLE, banner,
        object("towel-bench", "createTable", "counter", TOWEL_X, TOWEL_Z, 0, 0, { height: TOP, length: 1.3, depth: 0.625, mass: 65 }),
        object("flag-table", "createTable", "dining", -0.22, 0.65, 0, 0, { height: STAFF_TOP, mass: 34 }),
        ...[0.65, 1.49, 2.33].map((z, i) => object(`sheet-bench-${i}`, "createTable", "bar", SHEET_X, z, 0, 0, { height: BAR, length: 1.7, depth: 0.84, mass: 80 })),
        ...[6.35, 7.9].map((x, i) => object(`cord-bench-${i}`, "createTable", "bar", x, 0.54, 0, 0, { height: BAR, length: 1.55, depth: 0.84, mass: 80 })),
      ],
    );
  },
);
