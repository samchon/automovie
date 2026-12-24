import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanTumblingCourse as Course,
  type AutoMovieMotionHumanFloor,
} from "@automovie/motions";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanThighTrap,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { ballRadius } from "./ballRadius";
import { chestCatch } from "./chestCatch";
import { INSTEP_KICK } from "./INSTEP_KICK";
import { SceneBuild } from "./SceneBuild";
import { sceneFrame } from "./sceneFrame";
import { SceneFloor } from "./SceneFloor";
import { preparePlacedObject } from "./preparePlacedObject";
import { SCENE_GESTURES } from "./SCENE_GESTURES";

const { act, at, object, person, scene, to }: typeof SceneBuild = SceneBuild;

const STANDING_GET_UP: {
  lead: "right";
  route: readonly [
    ...AutoMovieMotionHumanFloor.IRiseStep[],
    AutoMovieMotionHumanFloor.IRiseStep & { stage: "stood" },
  ];
} = {
  lead: "right",
  route: [
    { stage: "sit", seconds: 0.8, posture: { both: { hip: 90, knee: 90 } } },
    {
      stage: "squat",
      seconds: 0.8,
      posture: { trunk: { pitch: 30 }, both: { hip: 110, knee: 115 } },
    },
    { stage: "stood", seconds: 0.8, posture: { trunk: { pitch: 0 } } },
  ],
};

/** The vault hall's handspring, over its box and onto its mat. */
const VAULT = Course.handspringVault({
  box: { type: "site", entity: "box", site: "surface" },
  mat: { type: "site", entity: "mat", site: "surface" },
});

/** The keeper's mark on the goal line of the five-a-side pitch. */
const KEEPER: sceneFrame.IMark = { x: 0, z: 11, yaw: 180 };

/** Where the forward of the shoot-around takes the pass and shoots. */
const FORWARD: sceneFrame.IMark = { x: 0, z: 4, yaw: 180 };

/** The shot's aim: low inside the keeper's right post. */
const SHOT_TARGET: {
  kind: "point";
  at: IAutoMovieVector3;
  frame: "world";
} = {
  kind: "point",
  at: sceneFrame.before(KEEPER, 0, 0.5, -1.5),
  frame: "world",
};

/**
 * The instep shot's launch, m/s: the ball leaves at 18 m/s horizontally, the
 * low end of the 18 to 35 m/s of a maximal instep kick (Kellis and Katis
 * 2007, J Sports Sci Med 6:154), as a small-sided shot after a trap. The
 * 1 m/s lift keeps it low (the scene's choice).
 */
const SHOT: IShotVelocity = { speed: 18, lift: 1 };

/** The striker's receiving mark for the throw-in. */
const RECEIVING_MARK: ReturnType<typeof to> = to(0, 3);

/**
 * Where the striker takes the header on the chest as he faces it back at his
 * mark: below the chest's joint, as he leans back, and on the breast.
 *
 * @todo Waits for `chestTrap` to take a site of the performer. Then the breast
 *   itself replaces this world point.
 */
function chestMark({ chestHeight, chestDepth }: IAutoMovieBodyMeasure): IAutoMovieVector3 {
  return { x: 0, y: 0.9 * chestHeight, z: RECEIVING_MARK.z - 0.6 * chestDepth };
}

/**
 * Where the throw-in's ball passes: a quarter metre before the midfielder's
 * forehead toward the thrower (the scene's choice).
 *
 * @todo Waits for `throwIn` to take a place that a partner's body gives. Then
 *   the place before her forehead replaces this world point.
 */
function throwMark({ eyeHeight }: IAutoMovieBodyMeasure): IAutoMovieVector3 {
  return { x: -0.25, y: eyeHeight, z: 0 };
}

/**
 * Seconds from the throw-in's release to its ball passing {@link throwMark},
 * where the header meets it: 0.67 s, the scene's choice, near the flight a
 * throw-in rising at its 30 degrees takes over the 2.75 m from the thrower.
 */
const THROW_FLIGHT: number = 0.67;

/** How fast the nod-on leaves the forehead, metres per second (the scene's choice). */
const NOD_SPEED: number = 6;

/** Seconds each foot of the waiting keeper's shuffle takes. The scene keeps him unhurried, at just under three steps a second. */
const SLIDE: ISwingWindow = {
  leadSeconds: 0.35,
  followSeconds: 0.35,
};

/** How far the keeper goes with each shuffle, metres. Staging: as many go left as right, so he waits about the middle of his goal. */
const KEEPER_SHUFFLE: number = 0.5;

/** The keeper's shuffle to his own left, facing the pitch along -Z. */
const KEEPER_LEFT: IAutoMovieVector3 = { x: -KEEPER_SHUFFLE, y: 0, z: 0 };

/** The keeper's shuffle to his own right, facing the pitch along -Z. */
const KEEPER_RIGHT: IAutoMovieVector3 = { x: KEEPER_SHUFFLE, y: 0, z: 0 };

/** The chest's descending touch feeds the near thigh in the same stance. */
const THIGH_UPRIGHT: IAutoMovieMotionHumanExerciseKey.IKey = {
  yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {},
};
const THIGH_RAISED: IAutoMovieMotionHumanExerciseKey.IKey = {
  ...THIGH_UPRIGHT,
  joints: { rightUpperLeg: [48, 0, 0], rightLowerLeg: [72, 0, 0], rightFoot: [18, 0, 0] },
};
const THIGH_CONTROL: IAutoMovieMotionHumanThighTrap = {
  ball: "ball",
  side: "right",
  share: 0.55,
  gather: { seconds: 0.025, posture: THIGH_UPRIGHT },
  lift: { seconds: 0.04, posture: THIGH_RAISED },
  receive: { seconds: 0.015, posture: THIGH_RAISED },
  lower: { seconds: 0.24, posture: THIGH_UPRIGHT },
  settle: { seconds: 0.24, posture: THIGH_UPRIGHT },
};

/** World-space centre and dimensions of the Swim Strokes pool, in metres. */
const SWIM_POOL: Readonly<IPoolLane> = { x: 1.2, z: 0.5, water: 1.1, length: 13, edgeWidth: 2.5, freeboard: 0.3 };

const FIVE_A_SIDE_ABOUT: SceneBuild.IAbout = {
  id: "five-a-side",
  title: "Throw-in and goal",
  summary:
    "A throw-in is headed on and chest-trapped, and the striker scores past a diving keeper.",
  setting: "sport",
  roles: {
    ali: "winger",
    bea: "midfielder",
    cyr: "striker",
    dag: "goalkeeper",
  },
  needs: [],
};

/** The sport scenes of football, basketball, gymnastics and swimming. */
export const SCENES_FIELD: readonly IScene[] = [
  SceneBuild.staged(
    FIVE_A_SIDE_ABOUT,
    "five-a-side",
    { ali: "m1", bea: "f1", cyr: "m2", dag: "m1" },
    ({ ali, bea, cyr, dag }, compiler) => {
      // On the touchline before the thrower's feet; the traps carry it on to
      // the striker's.
      const ball: IPlaygroundComposition.IObject = object("ball", "createSphericalBall", "football", -2.7, 0);
      const breast: IAutoMovieVector3 = chestMark(cyr.measure);
      const forehead: IAutoMovieVector3 = throwMark(bea.measure);
      const nodTarget: IAutoMovieVector3 = {
        ...breast,
        // The ball's centre stands one radius over its lowest point.
        z: breast.z - ballRadius(ball, compiler),
      };
      /** @todo Waits for `header` to take a partner's breast and the seconds of the flight. Then the strike's own launch replaces this solved one. */
      const nodResult = compiler.motion.physics.ballistic({
        from: forehead,
        to: nodTarget,
        speed: NOD_SPEED,
        constraint: "horizontal",
      });
      if (!nodResult.success)
        throw new Error(nodResult.errors.map((error) => error.reason).join("\n"));
      const nod = nodResult.value;
      return {
        performers: [
          person("ali", ali.body, -3, -5.4, 0, [
            act("jog", { to: to(-3, 0), face: 90 }),
            act("pickUp", { prop: "ball", handle: "grip", hand: "right", lift: 0.15, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
            act("look", {
              recruit: "trunk",
              target: { type: "site", entity: "bea", site: "face" },
              rise: 0.35,
              hold: 0.6,
              fall: 0.35,
            }),
            act(
              "gesture",
              { ...SCENE_GESTURES.point, target: AutoMovieMotionHumanFrame.of({ target: {
                  kind: "point",
                  frame: "world",
                  at: { ...RECEIVING_MARK, y: 1.4 },
                } }) },
            ),
            act(
              "throwIn",
              {
                prop: "ball",
                at: forehead,
                flightDuration: THROW_FLIGHT,
              },
              { anchor: "fs-throw" },
            ),
            act("jog", { to: to(-1.5, 1.5) }),
            act("cheer", SCENE_GESTURES.cheer),
          ]),
          // She faces between the thrower and the striker, so the nod-on turns
          // the ball through her heading.
          person("bea", bea.body, 2.5, -2, 270, [
            act("jog", { to: to(0.5, -3) }),
            act("jog", { to: to(0, 0), face: 315 }),
            act("raiseHand", { ...SCENE_GESTURES.raiseHand, side: "left" }),
            act(
              "header",
              {
                ball: "ball",
                target: { kind: "point", at: nodTarget, frame: "world" },
                impact: 0.4,
                recovery: 0.5,
                speed: NOD_SPEED,
                lift: nod.velocity.y,
              },
              {
                anchor: "fs-header",
                sync: {
                  of: "fs-throw",
                  event: "stroke",
                  align: "stroke",
                  offset: THROW_FLIGHT,
                },
              },
            ),
            act("jog", { to: to(0.9, 2.6) }),
            act("cheer", SCENE_GESTURES.cheer),
          ]),
          person("cyr", cyr.body, 2, 1, 0, [
            act("jog", { to: to(2.3, 4) }),
            act("jog", { to: RECEIVING_MARK, face: 180 }),
            act("raiseHand", { ...SCENE_GESTURES.raiseHand, side: "left" }),
            act(
              "chestTrap",
              { ball: "ball", point: breast, impact: 0.28, recovery: 0.035 },
              {
                sync: {
                  of: "fs-header",
                  event: "stroke",
                  align: "trap",
                  offset: nod.time,
                },
              },
            ),
            act("thighTrap", THIGH_CONTROL),
            act("walk", { to: to(-0.02, 2.18), via: [to(-0.55, 2.84), to(-0.55, 2.2)], face: 0 }),
            act(
              "kickLeft",
              {
                ball: "ball",
                target: SHOT_TARGET,
                speed: SHOT.speed,
                lift: SHOT.lift,
                contactSpeed: 18,
                follow: 0.3,
                ...INSTEP_KICK,
              },
              { anchor: "shot" },
            ),
            act(
              "fistPump",
              { ...SCENE_GESTURES.fistPump, repeat: { ...SCENE_GESTURES.fistPump.repeat, count: 3 } },
            ),
          ]),
          person("dag", dag.body, KEEPER.x, KEEPER.z, KEEPER.yaw, [
            act("clap", { ...SCENE_GESTURES.clap, repeat: { ...SCENE_GESTURES.clap.repeat, count: 2 } }),
            act("gesture", { ...SCENE_GESTURES.point, target: AutoMovieMotionHumanFrame.of({ target: at("bea", "face") }) }),
            // The keeper shuffles across the goal mouth half a metre at a time.
            act("sideShuffle", { travel: KEEPER_LEFT, ...SLIDE }),
            act("sideShuffle", { travel: KEEPER_RIGHT, ...SLIDE }),
            act("sideShuffle", { travel: KEEPER_RIGHT, ...SLIDE }),
            act("sideShuffle", { travel: KEEPER_LEFT, ...SLIDE }),
            act("clap", { ...SCENE_GESTURES.clap, repeat: { ...SCENE_GESTURES.clap.repeat, count: 2 } }),
            act("stopPalm", SCENE_GESTURES.stopPalm),
            act("sideShuffle", { travel: KEEPER_RIGHT, ...SLIDE }),
            act("sideShuffle", { travel: KEEPER_LEFT, ...SLIDE }),
            /** @todo Waits for `goalkeeperDive` to take the place the hands reach. Then the ball's way past the goal replaces this launch. */
            act("goalkeeperDiveRight", {
              feet: "both", push: 0.21, velocity: { x: 2.65, y: 1.36, z: -0.1 },
              friction: 0.55, settle: 0.62,
            }, { sync: { of: "shot", event: "stroke" } }),
            act("getUp", STANDING_GET_UP),
          ]),
        ],
        objects: [ball],
      };
    },
  ),
  SceneBuild.lazyScene(
    {
      id: "shoot-around",
      title: "Shoot-around",
      summary:
        "A guard passes to a forward, contests his shot at the rim and shakes her head.",
      setting: "sport",
      roles: { eli: "guard", fen: "forward" },
      needs: [],
    },
    (compiler, about) => {
      const hoop: IPlaygroundComposition.IObject = {
        ...object("hoop", "createBasketballHoop", undefined, 0, -0.85, 0, 0, {
          ring: 0.45,
          thickness: 0.013,
          mass: 40,
        }),
        fixed: true,
      };
      const ring: IAutoMovieVector3 = preparePlacedObject(hoop, compiler).at()("rimOpening").position;
      return scene(about, "shoot-around",
    [
      person("eli", "f2", 0, -0.6, 0, [
        act("clap", { ...SCENE_GESTURES.clap, repeat: { ...SCENE_GESTURES.clap.repeat, count: 3 } }),
        act("jog", { to: to(0, 1.2), face: 0 }),
        act("pickUp", { prop: "ball", handle: "grip", hand: "right", lift: 0.15, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("look", {
          recruit: "trunk",
          target: { type: "site", entity: "fen", site: "face" },
          rise: 0.35,
          hold: 2,
          fall: 0.35,
        }),
        act(
          "chestPass",
          {
            hold: 0.85,
            prop: "ball",
            at: chestCatch(FORWARD),
            flightDuration: 0.42,
          },
          { anchor: "chest" },
        ),
        // A defensive slide: one sideways step and its follow.
        act("sideShuffle", {
          travel: { x: 0.5, y: 0, z: 0 },
          leadSeconds: 0.3,
          followSeconds: 0.3,
        }),
        act(
          "highHandContest",
          {
            at: sceneFrame.before(FORWARD, 0, 1.9),
          },
          { anchor: "contest" },
        ),
        act("look", {
          recruit: "trunk",
          cue: "seen",
          target: { type: "site", entity: "hoop", site: "rimOpening" },
          rise: 0.35,
          hold: 0.8,
          fall: 0.35,
        }),
        act("shakeHead", SCENE_GESTURES.shakeHead),
      ]),
      person("fen", "m1", 2.4, 5.2, 270, [
        act("jog", { to: to(1.6, 6.6) }),
        act("jog", { to: to(FORWARD.x, FORWARD.z), face: FORWARD.yaw }),
        act("raiseHand", { ...SCENE_GESTURES.raiseHand, side: "left" }),
        act(
          "stageCatch",
          {
            partner: { performer: "eli", action: "chest" },
            give: 1.15,
            ball: "ball",
            hands: ["left", "right"],
            intercept: 0.42,
          },
          {
            // Lower the signalling hand into the receiving pose before the pass.
            sync: { of: "chest", offset: -0.5 },

          },
        ),
        // The shot leaves the hands as the guard's contest reaches its height.
        act(
          "setShot",
          {
            prop: "ball",
            at: ring,
            flightDuration: 1.12,
          },
          {
            anchor: "basket-shot",
            sync: { of: "contest", event: "stroke", align: "stroke" },
          },
        ),
        act(
          "fistPump",
          { ...SCENE_GESTURES.fistPump, repeat: { ...SCENE_GESTURES.fistPump.repeat, count: 3 } },
        ),
      ]),
    ],
    [
      object("ball", "createSphericalBall", "basketball", 0, 1.69),
      hoop,
      {
        // The pier meets the back of the board, beside the ball's path.
        ...object("hoop-pier", "createWall", "low", 0.8, -0.962, 0, 1.5, {
          height: 0.43,
          length: 3,
          thickness: 0.2,
          mass: 600,
        }),
        fixed: true,
        rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    ]);
    },
  ),
  scene(
    {
      id: "vault-hall",
      title: "Vault hall",
      summary:
        "One gymnast tumbles a floor line; the other vaults the box twice onto a mat.",
      setting: "sport",
      roles: { eun: "gymnast", flo: "gymnast" },
      needs: [],
      view: "side",
    },
    "vault-hall",
    [
      person("eun", "f1", -3, -3.5, 90, [
        act("raiseHand", SCENE_GESTURES.raiseHand),
        act("tumble", { ...Course.cartwheel({ lead: "right" }), blend: 0.15 }),
        act("tumble", { ...Course.roundOff({ lead: "right" }), blend: 0.15 }),
        act("stand", { hold: 0.3 }),
        act("tumble", { ...Course.frontHandspring({ lead: "right" }), blend: 0.15 }),
        act("handstand", {
          hold: 0.5,
          ...SceneFloor.HANDSTAND,
        }),
        act("cheer", SCENE_GESTURES.cheer),
      ]),
      person("flo", "f2", -1.5, 1, 90, [
        act("raiseHand", SCENE_GESTURES.raiseHand),
        act("tumble", { ...VAULT, blend: 0.15 }),
        act("jog", { to: to(-0.3, 2.2) }),
        act("jog", { to: to(-1.5, 1), face: 90 }),
        act("tumble", { ...VAULT, blend: 0.15 }),
        act("raiseHand", SCENE_GESTURES.raiseHand),
      ]),
    ],
    [
      { ...object("box", "createPlyoBox", "wood", 0, 1, 90, 0, { height: 0.6, width: 0.7, depth: 0.55, mass: 19 }), fixed: true },
      { ...object("mat", "createExerciseMat", "gym", 1.4, 1, 90), fixed: true },
    ],
  ),
  scene(
    {
      id: "swim-strokes",
      title: "Swim strokes",
      summary:
        "Five swimmers switch between breaststroke, backstroke, crawl, treading water and floating.",
      setting: "sport",
      roles: {
        hed: "swimmer",
        ivo: "swimmer",
        jul: "swimmer",
        kip: "swimmer",
        lum: "swimmer",
      },
      needs: [],
    },
    "swim-strokes",
    [
      person("hed", "f1", -1.2, -4.5, 0, [
        act("breaststroke", { count: 6, water: SWIM_POOL.water }),
        act("treadWater", { cycles: 3, water: SWIM_POOL.water }),
        act("backstroke", { count: 3, water: SWIM_POOL.water }),
      ]),
      person("ivo", "m1", 0, 4.5, 0, [
        act("backstroke", { count: 6, water: SWIM_POOL.water }),
        act("treadWater", { cycles: 2, water: SWIM_POOL.water }),
        act("frontCrawl", { count: 3, water: SWIM_POOL.water }),
      ]),
      // A surface stroke ends immersed, so treading and floating, which
      // start immersed, follow it directly.
      person("jul", "f2", 1.2, -4.5, 0, [
        act("breaststroke", { count: 2, water: SWIM_POOL.water }),
        act("treadWater", { cycles: 2, water: SWIM_POOL.water }),
        act("floating", { cycles: 3, water: SWIM_POOL.water }),
        act("treadWater", { cycles: 2, water: SWIM_POOL.water }),
        act("breaststroke", { count: 2, water: SWIM_POOL.water }),
      ]),
      person("kip", "m2", 2.4, -4.5, 0, [
        act("frontCrawl", { count: 6, water: SWIM_POOL.water }),
        act("treadWater", { cycles: 2, water: SWIM_POOL.water }),
        act("backstroke", { count: 3, water: SWIM_POOL.water }),
      ]),
      person("lum", "f1", 3.6, -4.5, 0, [
        act("frontCrawl", { count: 2, water: SWIM_POOL.water }),
        act("treadWater", { cycles: 3, water: SWIM_POOL.water }),
        act("frontCrawl", { count: 3, water: SWIM_POOL.water }),
        act("treadWater", { cycles: 5, water: SWIM_POOL.water }),
      ]),
    ],
    [
      object(
        "water",
        "createPoolWater",
        undefined,
        SWIM_POOL.x,
        SWIM_POOL.z,
        0,
        SWIM_POOL.water,
        {
          width: 3 * SWIM_POOL.edgeWidth,
          length: SWIM_POOL.length,
        },
      ),
      ...([-1, 1] as const).flatMap(
        (end: -1 | 1): ReturnType<typeof object>[] =>
          [-1, 0, 1].map(
            (segment: number): ReturnType<typeof object> =>
              object(
                `deck-${end < 0 ? "south" : "north"}-${segment + 2}`,
                "createPoolEdge",
                "deckEdge",
                SWIM_POOL.x + segment * SWIM_POOL.edgeWidth,
                SWIM_POOL.z + (end * SWIM_POOL.length) / 2,
                end < 0 ? 0 : 180,
                SWIM_POOL.water + SWIM_POOL.freeboard,
                {
                  width: SWIM_POOL.edgeWidth,
                  freeboard: SWIM_POOL.freeboard,
                  deck: 1,
                  ledge: 0.1,
                  mass: 3050,
                },
              ),
          ),
      ),
    ],
  ),
];

interface IShotVelocity {
  speed: number;
  lift: number;
}

interface ISwingWindow {
  leadSeconds: number;
  followSeconds: number;
}

interface IPoolLane {
  x: number;
  z: number;
  water: number;
  length: number;
  edgeWidth: number;
  freeboard: number;
}
