import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionFrameTarget, IAutoMovieRigidTransform } from "@automovie/interface";

import { galleryGestureStroke } from "../../motions/package/galleryGestureStroke";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, object, person, scene, to }: typeof SceneBuild = SceneBuild;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function world(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position: { x, y, z }, rotation: IDENTITY } };
}

/** The stove counter's saucepan, whose inside depth sets the stirring plane. */
const PAN_OBJECT: IPlaygroundComposition.IObject = {
  ...object(
    "pan",
    "createCookingPot",
    "saucepan",
    -2.18,
    0.39,
    0,
    SceneBuild.COUNTER_TOP,
    { mass: 1.2 },
  ),
  fixed: true,
};
const PAN_MODEL: SceneArchetype.Model = SceneArchetype.model(PAN_OBJECT);
const PAN_INSIDE = PAN_MODEL.affordance("inside");
const PAN_RIM = PAN_MODEL.affordance("rim");

/** Mid-depth inside the stove counter's saucepan, where the cook's spoon stirs. */
const PAN: IAutoMovieMotionFrameTarget = {
  type: "offset",
  of: { type: "site", entity: "pan", site: "inside" },
  axes: "world",
  transform: {
    position: {
      x: 0,
      y: (PAN_RIM.frame.translation.y - PAN_INSIDE.frame.translation.y) / 2,
      z: 0,
    },
    rotation: IDENTITY,
  },
};

const STIR_PATH = { type: "circle", radius: PAN_INSIDE.width! / 4, turns: 1, start: "near" } as const;

/** Inclined downward +112.5° about X in the pan frame so the spoon clears the rim. */
const STIR_OFFSET: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(112.5),
};

const WATCH_TARGET: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "link", link: "chest" },
  axes: "heading",
  y: { metres: 0.08 },
  z: { shares: { forearm: 0.85 } },
};

const OVERARM_SWING = {
  start: "start",
  point: {
    type: "proportional" as const,
    of: { type: "site" as const, site: "shoulderRight" },
    axes: "heading" as const,
    x: { metres: -0.08 },
    y: { shares: { forearm: 0.85 } },
    z: { shares: { forearm: 0.7 } },
  },
  follow: { metres: 0.3 },
  end: "end",
};

const OVERARM_APPROACH = [
  { name: "deliver", length: 0.45, fixed: true, event: false },
] as const;

/** The work scenes of the labour templates: a kitchen and a yard. */
const KITCHEN_AND_YARD: IScene = scene(
    {
      id: "kitchen-and-yard",
      title: "Kitchen and yard",
      summary:
        "At an inn a cook stirs, a server wipes the bar, a porter carries a guest's two cases up the yard, and a stable hand throws him an apple.",
      setting: "work",
      roles: { kat: "cook", lev: "server", mak: "porter", nel: "stable hand" },
      needs: [],
    },
    "kitchen-and-yard",
    [
      person("kat", "f1", -2, 0, 0, [
        act("pickUp", {
          prop: "spoon",
          hand: "right",
          handle: "grip",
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
          on: PAN,
          count: 3,
          cycleSeconds: 0.7,
          approach: 0.45,
          recover: 0.45,
          path: STIR_PATH,
          offset: STIR_OFFSET,
          manner: { pace: 0.4 },
        }),
        act("overShoulderGlance", { target: { type: "site", entity: "lev", site: "face" }, rise: 0.3, hold: 0.5, fall: 0.3 }),
        act("gesture", galleryGestureStroke({ kind: "nod" })),
        act("useTool", {
          tool: "stir",
          prop: "spoon",
          side: "right",
          on: PAN,
          count: 6,
          cycleSeconds: 0.7,
          approach: 0.45,
          recover: 0.45,
          path: STIR_PATH,
          offset: STIR_OFFSET,
          manner: { pace: 0.4 },
        }),
        act("overShoulderGlance", { target: { type: "site", entity: "mak", site: "face" }, rise: 0.3, hold: 0.5, fall: 0.3 }),
        act("useTool", {
          tool: "stir",
          prop: "spoon",
          side: "right",
          on: PAN,
          count: 6,
          cycleSeconds: 0.7,
          approach: 0.45,
          recover: 0.45,
          path: STIR_PATH,
          offset: STIR_OFFSET,
          manner: { pace: 0.4 },
        }),
      ]),
      person("lev", "m2", 0, 0, 0, [
        act("wipe", {
          hand: "right",
          on: world(0, SceneBuild.COUNTER_TOP, 0.45),
          count: 6,
          radius: 0.09,
          speed: 0.45,
          approachSeconds: 0.45,
          recoverSeconds: 0.45,
        }),
        act("gesture", galleryGestureStroke({ kind: "touchFace" })),
        act("wipe", {
          hand: "right",
          on: world(-0.1, SceneBuild.COUNTER_TOP, 0.42),
          count: 3,
          radius: 0.09,
          speed: 0.45,
          approachSeconds: 0.45,
          recoverSeconds: 0.45,
        }),
        act("gesture", galleryGestureStroke({ kind: "squareShoulders" })),
        act("wipe", {
          hand: "right",
          on: world(-0.2, SceneBuild.COUNTER_TOP, 0.4),
          count: 1,
          radius: 0.09,
          speed: 0.45,
          approachSeconds: 0.45,
          recoverSeconds: 0.45,
        }),
      ]),
      // The porter carries the cases up the yard hanging at his sides, the
      // carry's 4 s outlasting the 3.4 m walk at a comfortable pace so they
      // hang still until he stands, and sets them down before his feet.
      person("mak", "m2", 2, -1, 0, [
        act("pickUp", { prop: "caseR", handle: "handle", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("pickUp", { prop: "caseL", handle: "handle", hand: "left", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("left") }),
        act(
          "walk",
          { to: to(2, 2.4) },
          {
            over: [
              act("carryHang", {
                loads: [
                  {
                    prop: "caseL",
                    side: "left",
                    pose: { position: { x: 0.28, y: 0.7, z: 0 }, rotation: IDENTITY },
                  },
                  {
                    prop: "caseR",
                    side: "right",
                    pose: { position: { x: -0.28, y: 0.7, z: 0 }, rotation: IDENTITY },
                  },
                ],
                seconds: 0.5,
                hold: 1.5,
              }),
            ],
          },
        ),
        act("putDown", { type: "world", prop: "caseR", hand: "right", to: { x: 1.74, y: 0, z: 2.75 }, carry: 0.45, releaseSeconds: 0.2, release: 0.35, setback: 0.05, retreat: 0.05 }),
        act("putDown", { type: "world", prop: "caseL", hand: "left", to: { x: 2.26, y: 0, z: 2.75 }, carry: 0.45, releaseSeconds: 0.2, release: 0.35, setback: 0.05, retreat: 0.05 }),
        act("gesture", galleryGestureStroke({ kind: "touchFace" })),
        act("gesture", galleryGestureStroke({ kind: "raiseHand" }), { anchor: "ky-ready" }),
        // The right hand takes the apple 0.5 s after its release, a little
        // short of his chest: the scene's choice, which the bake checks.
        act(
          "stageCatch",
          { partner: { performer: "nel", action: "ky-throw" }, give: 1.15, ball: "apple", hand: "right", intercept: 0.5 },

        ),
        act("thumbsUp", { hand: "left" }),
        act("gesture", galleryGestureStroke({ kind: "nod" })),
      ]),
      person("nel", "f2", 2, 6, 180, [
        act("checkWatch", { approach: 0.4, hold: 0.8, recover: 0.4, target: WATCH_TARGET }),
        act("gesture", galleryGestureStroke({ kind: "rubHands" })),
        act("gesture", galleryGestureStroke({ kind: "raiseHand" })),
        act("pickUp", { prop: "apple", handle: "grip", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("stand", { hold: 1.5 }),
        // She answers the porter's raised hand once it is down, so his hand
        // is free to take the apple.
        act(
          "throwObject",
          {
            prop: "apple",
            side: "right",
            aim: {
              type: "angle",
              target: { type: "site", entity: "mak", site: "sternum" },
              elevation: 25,
            },
            swing: OVERARM_SWING,
            approach: OVERARM_APPROACH,
            recover: 0.4,
          },
          {
            anchor: "ky-throw",
            sync: { of: "ky-ready", event: "end", latency: "reaction" },
          },
        ),
        act("gesture", galleryGestureStroke({ kind: "wave" })),
        act("gesture", galleryGestureStroke({ kind: "nod" })),
      ]),
    ],
    [
      object("stove", "createTable", "counter", -2, 0.6, 180, 0, { length: 1.8, mass: 65 }),
      PAN_OBJECT,
      // The spoon lies flat and transverse (+X) on the counter beside the pan,
      // bowl facing up, so a palm-down right hand grips the handle naturally.
      {
        ...object(
          "spoon",
          "createSpoon",
          undefined,
          -2.28,
          0.32,
          0,
          SceneBuild.COUNTER_TOP + 0.005,
          { length: 0.15, bowl: 0.04, gripDiameter: 0.0095, mass: 0.04 },
        ),
        rotation: { x: -0.5, y: -0.5, z: -0.5, w: 0.5 },
      },
      object("bar", "createTable", "counter", 0, 0.65, 180, 0, { length: 1.8, mass: 65 }),
      // The guest's two cases stand on end beside the porter's feet, clear
      // of them, their handles along his heading as a hanging hand holds one.
      object("caseL", "createBag", "briefcase", 2.26, -0.65, 90, 0, {
        width: 0.42, height: 0.31, depth: 0.1, handleDiameter: 0.02, mass: 1.4,
      }),
      object("caseR", "createBag", "briefcase", 1.74, -0.65, 90, 0, {
        width: 0.42, height: 0.31, depth: 0.1, handleDiameter: 0.02, mass: 1.4,
      }),
      // The stable hand's counter stands before her as `SceneBuild.counter`
      // lays one out, turned to face her, the apple near its front edge in
      // line with her right shoulder.
      object("yard-counter", "createTable", "counter", 2, 5.47, 0, 0, { length: 1.8, mass: 65 }),
      object(
        "apple",
        "createFood",
        "apple",
        2.18,
        5.7,
        0,
        SceneBuild.COUNTER_TOP,
      ),
    ],
  );

export const SCENES_LABOUR: readonly IScene[] = [
  {
    ...KITCHEN_AND_YARD,
    takes: KITCHEN_AND_YARD.takes.map((take: IScene.ITake): IScene.ITake =>
      take.bodies?.kat === "m2"
        ? { ...take, objects: { ...take.objects, pan: { z: 0.47 } } }
        : take,
    ),
  },
];
