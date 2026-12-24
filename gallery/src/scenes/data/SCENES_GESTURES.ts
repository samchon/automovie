import type { IAutoMovieMotionFrameTargetSite } from "@automovie/interface";
import { AutoMovieMotionHumanSocial } from "@automovie/motions";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { SCENE_GESTURES } from "./SCENE_GESTURES";
import { prepareTabletop } from "./prepareTabletop";
import { StageBuild } from "./StageBuild";

const { act, counter, mutual, object, person, scene, staged, to, world }: typeof SceneBuild =
  SceneBuild;

/** The portrait's subject at both exposure cues. */
const PORTRAIT: IAutoMovieMotionFrameTargetSite = {
  type: "site",
  entity: "gil",
  site: "face",
};

/** The everyday scenes of emblems, habits and resting poses, and of social mutual actions: hands that talk, care for the face, a photograph, sitting low without a seat, games of the hands and toasts. */
export const SCENES_GESTURES: readonly IScene[] = [
  StageBuild.scene(
    {
      id: "talking-hands",
      title: "Talking hands",
      summary: "Three friends across a room talk only in hand signs, from pleading to a wave to come over.",
      setting: "everyday",
      roles: { amy: "friend", bob: "friend", cat: "friend" },
    },
    [
      ...StageBuild.shows("amy", "f-average", { yaw: 30 }, ["gesture-plead-beg", "gesture-cross-fingers-hopeful", "touch-blown-kiss", "gesture-raise-classroom", "gesture-thumbs-up", "gesture-ok-sign", "gesture-beckon-headJerk"]),
      ...StageBuild.shows("bob", "m-average", { x: 1.8, z: 0.6, yaw: 270 }, ["gesture-thumbs-down", "co-speech-enumerate-extend-index-first", "co-speech-metaphoric-weigh", "gesture-ok-sign", "gesture-victory-chest-out"]),
      ...StageBuild.shows("cat", "m-tall", { x: 0.6, z: 1.8, yaw: 200 }, ["gesture-fist-pump", "hand-face-cover-mouth", "gesture-time-out", "gesture-stop-palm"]),
    ],
  ),
  StageBuild.scene(
    {
      id: "powder-room",
      title: "Powder room",
      summary: "Two guests freshen up side by side: lipstick and cream, a nose blown and eyes rubbed.",
      setting: "everyday",
      roles: { dot: "guest", eli: "guest" },
    },
    [
      ...StageBuild.shows("dot", "f-tall-light", { x: -0.6 }, ["face-apply-lipstick", "head-gesture-shake-left", "face-apply-cream", "face-check-watch"]),
      ...StageBuild.shows("eli", "m-average", { x: 0.6 }, ["face-blow-nose", "face-rub-eyes", "face-rub-other-eye", "gesture-wave-friendly"]),
    ],
  ),
  staged(
    {
      id: "snapshot",
      title: "Snapshot",
      summary:
        "A tourist photographs a friend twice as she poses, then waves her over to see the shot.",
      setting: "everyday",
      roles: { fay: "photographer", gil: "subject" },
      needs: [],
    },
    "snapshot",
    { fay: "m2", gil: "f1" },
    ({ fay, gil }, compiler) => ({ performers: [
      person("fay", fay.body, 0, 0.12, 0, [
        act("pickUp", {
          prop: "camera",
          handle: "grip",
          hand: "right",
          lift: 0.08,
          reach: 0.45,
          gripClosed: 0.12,
          liftOff: 0.2,
          lifted: 0.35,
          carry: SceneBuild.carryTarget("right"),
          use: { tip: "screen", line: "across", at: { type: "region", region: "noseBridge" } },
        }),
        act(
          "photograph",
          {
            prop: "camera",
            target: PORTRAIT,
            approach: 0.5,
            hold: 0.8,
            recover: 0.5,
          },
          { anchor: "sn-shot1" },
        ),
        // Keep the camera steady as Fay silently asks for a different pose.
        act(
          "stand",
          { hold: 2.05, sway: 0 },
          {
            anchor: "sn-no",
            over: [act("shakeHead", SCENE_GESTURES.shakeHead)],
          },
        ),
        act(
          "photograph",
          {
            prop: "camera",
            target: PORTRAIT,
            approach: 0.5,
            hold: 0.8,
            recover: 0.5,
          },
          { anchor: "sn-shot2" },
        ),
        act("stand", { hold: 0.4, sway: 0 }),
        act("beckon", { ...SCENE_GESTURES.beckon, side: "left" }, { anchor: "sn-come" }),
        act("look", {
          target: { type: "site", entity: "gil", site: "face" },
          rise: 0.3,
          hold: 0.4,
          fall: 0.3,
        }),
      ]),
      person("gil", gil.body, 0, 2.5, 180, [
        act("stand", { hold: 0.2 }),
        act("crossFingers", SCENE_GESTURES.crossFingers, { sync: { of: "sn-shot1", event: "atCamera", align: "stroke" } }),
        act("stand", { hold: 0.2 }),
        act(
          "shrug",
          SCENE_GESTURES.shrug,
          { sync: { of: "sn-no", event: "start", offset: 0.3 } },
        ),
        act("stand", { hold: 0.2 }),
        act("gestureVictorySign", SCENE_GESTURES.victorySign, { sync: { of: "sn-shot2", event: "atCamera", align: "stroke" } }),
        act("gestureThumbsUp", SCENE_GESTURES.sign),
        act(
          "walk",
          { to: to(0.2, 1.8) },
          // Gil finishes the thumbs-up and steps out on the completed beckon.
          { sync: { of: "sn-come", event: "strokeEnd" } },
        ),
        act("look", {
          target: { type: "site", entity: "camera", site: "screen" },
          rise: 0.2,
          hold: 0.2,
          fall: 0.2,
        }),
      ]),
    ],
    objects: counter("counter", { x: 0, z: 0.12, yaw: 0, measure: fay.measure }, [
      { subject: "camera", producer: "createCamera" },
    ], compiler) }),
  ),
  scene(
    {
      id: "park-rest",
      title: "Resting in the park",
      summary:
        "Three walkers stop on the grass to kneel, sit and squat; she stays and the two men walk on.",
      setting: "everyday",
      roles: { hal: "walker", ida: "walker", jon: "walker" },
      needs: [],
    },
    "park-rest",
    [
      person("hal", "m1", -1.2, -2, 0, [
        act("walk", { to: to(-1.2, 0) }),
        act("kneel", {
          kind: "one",
          knee: "right",
          step: 0.5,
          lower: 0.5,
          settle: 0.5,
          hands: 0.5,
          hold: 2,
          rise: true,
          posture: { left: { hip: 90, knee: 90 }, right: { knee: 90 } },
        }),
        act("casualStretch", SCENE_GESTURES.neckRoll),
        act("look", {
          target: { type: "site", entity: "ida", site: "face" },
          cue: "seen",
          rise: 0.3,
          hold: 0.6,
          fall: 0.3,
        }),
        act("nod", SCENE_GESTURES.nod),
        act("walk", { to: to(-1.2, 2) }),
      ]),
      person("ida", "f1", 0, 2.6, 180, [
        act("walk", { to: to(0, 0.6) }),
        act("wave", { ...SCENE_GESTURES.wave, repeat: { ...SCENE_GESTURES.wave.repeat, count: 6 } }),
        act("look", {
          target: { type: "site", entity: "hal", site: "face" },
          cue: "seen",
          rise: 0.3,
          hold: 0.6,
          fall: 0.3,
        }),
        act("nod", SCENE_GESTURES.nod),
        act("sitSideways", { lead: "right", side: "right", kneel: 1.2, stage: 1.2, hold: 2 }),
      ]),
      person("jon", "m2", 2.8, -1.7, 330, [
        act("walk", { to: to(1.8, 0) }),
        act("crouch", {
          depth: { type: "knee", degrees: 145, heels: "up" },
          pitch: 25,
          descend: 0.7,
          hold: 2,
          ascend: 0.7,
        }),
        act("gesture", SCENE_GESTURES.touchFace),
        act("checkWatch", SCENE_GESTURES.watch),
        act("walk", { to: to(1.8, 2) }),
      ]),
    ],
  ),
  scene(
    {
      id: "schoolyard-games",
      title: "Schoolyard games",
      summary:
        "Two pairs at break, one game after the other: first one pair plays rock, paper, scissors on a shared count, then the other clasps hands for a thumb war.",
      setting: "everyday",
      roles: { kas: "player", lin: "player", mia: "player", ned: "player" },
      needs: [],
    },
    "schoolyard-games",
    [
      person("kas", "f1", -1, 0, 0, [act("stand", { hold: 0.5 })]),
      person("lin", "m1", -1, 0.8, 180, [act("stand", { hold: 0.5 })]),
      person("mia", "f2", 1, 0, 0, [act("stand", { hold: 0.5 })]),
      person("ned", "m2", 1, 0.95, 180, [act("stand", { hold: 0.5 })]),
    ],
    [],
    [
      mutual({
        name: "rockPaperScissors",
        cast: { one: "kas", other: "lin" },
        params: {
          ...AutoMovieMotionHumanSocial.ROUNDS.open,
          players: { one: { side: "right", sign: "scissors" }, other: { side: "right", sign: "paper" } },
        },
      }),
      mutual({
        name: "thumbWrestle",
        cast: { one: "mia", other: "ned" },
        params: {
          side: "right",
          approach: 0.4,
          hold: 1.6,
          withdraw: 0.35,
          width: 0.08,
          amplitude: 0.02,
          count: 3,
          pumpSeconds: 1.0,
        },
      }),
    ],
  ),
  StageBuild.scene(
    {
      id: "toasts",
      title: "Toasts",
      summary: "Four friends standing in a circle raise their fists as glasses: two clink first, then all four meet at one point.",
      setting: "everyday",
      roles: { ora: "host" },
    },
    StageBuild.shows("ora", "f-average", {}, ["social-toast-mimed", "social-toast-of-four-at"]),
  ),
  SceneBuild.lazyScene(
    {
      id: "wine-toast",
      title: "Wine toast",
      summary:
        "Four friends take up wine glasses from a table; two clink first, then all four bring their glasses together over it.",
      setting: "everyday",
      roles: { val: "host", wes: "guest", xio: "friend", yeo: "friend" },
      needs: [],
    },
    (compiler, about) => {
      const table = { ...object("table", "createTable", "dining", 0, 0, 0, 0, { length: 0.8, height: 0.736, mass: 34 }), fixed: true };
      const top = prepareTabletop(table, compiler);
      const GLASS = { producer: "createDrinkware", kind: "wineGlass", params: { mass: 0.18, wall: 0.002 } } as const;
      return scene(
        about,
        "wine-toast",
        [
          // Each takes the glass by its bowl: a precision pinch on the thin stem
          // closes the thumb inside it.
          person("val", "f1", 0, -0.62, 0, [
            act("pickUp", { prop: "g1", handle: "body", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
          ]),
          person("wes", "m1", 0, 0.62, 180, [
            act("pickUp", { prop: "g2", handle: "body", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
          ]),
          person("xio", "m2", -0.62, 0, 90, [
            act("pickUp", { prop: "g3", handle: "body", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
          ]),
          person("yeo", "f2", 0.62, 0, 270, [
            act("pickUp", { prop: "g4", handle: "body", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
          ]),
        ],
        [
          table,
          // One place per side. Each bowl sits in front of its owner's right
          // shoulder, with a shared destination over the centre of the table.
          top.lay({ subject: "g1", ...GLASS, yaw: 180 }, 0.15, 0.71),
          top.lay({ subject: "g2", ...GLASS, yaw: 0 }, -0.15, 0.09),
          top.lay({ subject: "g3", ...GLASS, yaw: 270 }, 0.31, 0.25),
          top.lay({ subject: "g4", ...GLASS, yaw: 90 }, -0.31, 0.55),
        ],
        [
          mutual({
            name: "toast",
            cast: { host: "val", guest: "wes" },
            params: {
              approach: 0.45,
              hold: 0.4,
              withdraw: 0.4,
              width: 0.07,
              at: world(0, 1.15, 0),
              sides: { host: "right", guest: "right" },
              glasses: {
                host: { prop: "g1", rim: "lip" },
                guest: { prop: "g2", rim: "lip" },
              },
            },
          }),
          mutual({
            name: "toastOfFour",
            cast: { host: "val", guest: "wes", third: "xio", fourth: "yeo" },
            params: {
              approach: 0.45,
              hold: 0.4,
              withdraw: 0.4,
              sides: { host: "right", guest: "right", third: "right", fourth: "right" },
              glasses: {
                host: { prop: "g1", rim: "lip" },
                guest: { prop: "g2", rim: "lip" },
                third: { prop: "g3", rim: "lip" },
                fourth: { prop: "g4", rim: "lip" },
              },
              first: { width: 0.07, at: world(0, 1.15, 0) },
              second: { width: 0.07, at: world(0, 1.15, 0) },
            },
          }),
        ],
      );
    },
  ),
  StageBuild.scene(
    {
      id: "arm-wrestle",
      title: "Arm wrestle",
      summary: "A challenger rubs his hands and squares his shoulders, then sits down to the champion, who wins.",
      setting: "everyday",
      roles: { tad: "challenger" },
    },
    StageBuild.shows("tad", "m-average", {}, ["gesture-rub-hands-anticipation", "gesture-square-shoulders", "social-arm-wrestle-other-wins"]),
  ),
];
