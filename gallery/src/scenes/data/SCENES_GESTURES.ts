import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanRepeatBetween,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieMotionHumanExpression } from "@automovie/motions";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { galleryGestureStroke } from "../../motions/package/galleryGestureStroke";
import type { IScene } from "../structures/IScene";
import { HUSH } from "./HUSH";
import { SceneBuild } from "./SceneBuild";

const { act, mutual, object, person, scene, seat, to }: typeof SceneBuild =
  SceneBuild;

/** The portrait's subject at both exposure cues. */
const PORTRAIT: IAutoMovieMotionFrameTargetSite = {
  type: "site",
  entity: "gil",
  site: "face",
};

/** A world-space target frame with neutral rotation. */
function worldAt(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

/** Performer-relative wrist frame for reading a watch. */
const WATCH_FRAME: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "link", link: "chest" },
  axes: "heading",
  x: { shares: { shoulderHalfWidth: 0.4 } },
  y: { metres: 0.05 },
  z: { shares: { forearm: 0.85 } },
};

/** One fist shake stroke for rock, paper, scissors. */
const RPS_STROKE: IAutoMovieMotionHumanRepeatBetween = {
  type: "between",
  from: {
    effector: { type: "hand", side: "right", surface: "fist" },
    target: {
      type: "proportional",
      of: { type: "link", link: "chest" },
      axes: "heading",
      x: { shares: { shoulderHalfWidth: -0.7 } },
      y: { metres: -0.05 },
      z: { shares: { forearm: 0.9 } },
    },
    align: "frame",
  },
  to: {
    effector: { type: "hand", side: "right", surface: "fist" },
    target: {
      type: "proportional",
      of: { type: "link", link: "chest" },
      axes: "heading",
      x: { shares: { shoulderHalfWidth: -0.7 } },
      y: { metres: -0.18 },
      z: { shares: { forearm: 0.9 } },
    },
    align: "frame",
  },
};

/** One full neck roll orbit. */
const NECK_ORBIT: AutoMovieMotionHumanExpression.IOrbit = {
  enter: { duration: 0.3, angles: { neck: [15, 0, 0] } },
  peak: { duration: 0.3, angles: { neck: [0, 15, 0] } },
  leave: { duration: 0.4, peak: 0.2, angles: { neck: [-10, 0, 0] } },
};

/** The everyday scenes of emblems, habits and resting poses, and of social mutual actions: hands that talk, care for the face, a photograph, sitting low without a seat, games of the hands and toasts. */
export const SCENES_GESTURES: readonly IScene[] = [
  scene(
    {
      id: "talking-hands",
      title: "Talking hands",
      summary:
        "Three friends across a room talk only in hand signs, from pleading to a wave to come over.",
      setting: "everyday",
      roles: { amy: "friend", bob: "friend", cat: "friend" },
      needs: [],
    },
    "talking-hands",
    [
      person("amy", "f1", 0, 0, 30, [
        act("palmsTogether"),
        act("crossedFingers"),
        act("blownKiss", { approach: 0.35, hold: 0.4 }),
        act("blownKissSend", {
          approach: 0.35,
          hold: 0.4,
          withdraw: 0.35,
          to: {
            type: "proportional",
            of: { type: "site", site: "mouth" },
            axes: "heading",
            z: { shares: { forearm: 1.1 } },
          },
        }),
        act("gesture", galleryGestureStroke({ kind: "raiseHand" })),
        act("thumbsUp"),
        act("okSign"),
        act("gestureBeckon"),
      ]),
      person("bob", "m1", 1.2, 0.4, 270, [
        act("thumbsDown"),
        act("countFour"),
        act("countFive"),
        act("touch", {
          approach: 0.35,
          hold: 0.8,
          withdraw: 0.35,
          hands: [
            {
              side: "right",
              surface: "palm",
              target: { type: "site", site: "forehead" },
            },
          ],
        }),
        act("dontKnow"),
        act("okSign"),
        act("victorySign"),
      ]),
      person("cat", "m2", 0.4, 1.2, 200, [
        act("shakeFist"),
        act("touch", {
          approach: 0.35,
          hold: 0.8,
          withdraw: 0.35,
          hands: [
            {
              side: "right",
              surface: "palm",
              target: { type: "site", site: "earRight" },
            },
            {
              side: "left",
              surface: "palm",
              target: { type: "site", site: "earLeft" },
            },
          ],
        }),
        act("touch", {
          approach: 0.35,
          hold: 0.8,
          withdraw: 0.35,
          hands: [
            {
              side: "right",
              surface: "palm",
              target: { type: "site", site: "mouth" },
            },
          ],
        }),
        // Hush: a fingertip held on the lips.
        act("gesture", HUSH),
        act("gestureStopPalm"),
      ]),
    ],
  ),
  scene(
    {
      id: "powder-room",
      title: "Powder room",
      summary:
        "Two guests freshen up side by side: lipstick and cream, a nose blown and eyes rubbed.",
      setting: "everyday",
      roles: { dot: "guest", eli: "guest" },
      needs: [],
    },
    "powder-room",
    [
      person("dot", "f2", -0.5, 0, 0, [
        act("applyLipstick", {
          approach: 0.45,
          hold: 0.4,
          recover: 0.45,
          hand: "right",
          subject: "dot",
          strokes: 1,
          strokeSeconds: 0.6,
          to: {
            type: "proportional",
            of: { type: "site", site: "mouth" },
            axes: "heading",
            x: { metres: 0.03 },
          },
        }),
        act("gesture", galleryGestureStroke({ kind: "touchFace" })),
        act("look", {
          target: { type: "site", entity: "eli", site: "face" },
          cue: "seen",
          rise: 0.3,
          hold: 0.6,
          fall: 0.3,
        }),
        act("gesture", galleryGestureStroke({ kind: "shakeHead" })),
        act("applyCream", {
          approach: 0.45,
          hold: 0.4,
          recover: 0.45,
          subject: "dot",
          strokes: 2,
          strokeSeconds: 0.8,
          left: {
            type: "proportional",
            of: { type: "site", site: "cheekLeft" },
            axes: "heading",
            y: { metres: 0.03 },
          },
          right: {
            type: "proportional",
            of: { type: "site", site: "cheekRight" },
            axes: "heading",
            y: { metres: 0.03 },
          },
        }),
        act("checkWatch", {
          approach: 0.45,
          hold: 0.8,
          recover: 0.45,
          target: WATCH_FRAME,
        }),
      ]),
      person("eli", "m1", 0.5, 0, 0, [
        act("blowNose", {
          approach: 0.45,
          hold: 0.6,
          recover: 0.45,
          hand: "right",
          subject: "eli",
          head: 15,
        }),
        act("rubEyes", {
          approach: 0.45,
          hold: 0.3,
          recover: 0.45,
          hand: "right",
          subject: "eli",
          strokes: 2,
          strokeSeconds: 0.7,
          to: {
            type: "proportional",
            of: { type: "site", site: "noseBridge" },
            axes: "heading",
            x: { metres: -0.025 },
          },
        }),
        act("touch", {
          approach: 0.4,
          hold: 0.8,
          withdraw: 0.4,
          hands: [
            {
              side: "left",
              surface: "indexTip",
              shape: "point",
              target: { type: "site", site: "nape" },
              repeat: {
                count: 2,
                cycleSeconds: 0.4,
                stroke: {
                  type: "between",
                  from: {
                    effector: { type: "hand", side: "left", surface: "indexTip" },
                    target: { type: "site", site: "nape" },
                  },
                  to: {
                    effector: { type: "hand", side: "left", surface: "indexTip" },
                    target: {
                      type: "proportional",
                      of: { type: "site", site: "nape" },
                      axes: "heading",
                      x: { metres: 0.025 },
                    },
                  },
                },
              },
            },
          ],
        }),
        act("look", {
          target: { type: "site", entity: "dot", site: "face" },
          cue: "seen",
          rise: 0.3,
          hold: 0.6,
          fall: 0.3,
        }),
        act("gesture", galleryGestureStroke({ kind: "shrug" })),
        act("gestureWave", { count: 6 }),
      ]),
    ],
  ),
  scene(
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
    [
      person("fay", "m2", 0, 0.12, 0, [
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
          use: { tip: "screen", line: "across", at: { region: "noseBridge" } },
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
            over: [act("gesture", galleryGestureStroke({ kind: "shakeHead" }))],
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
        act("gestureBeckon", { hand: "left" }, { anchor: "sn-come" }),
        act("look", {
          target: { type: "site", entity: "gil", site: "face" },
          rise: 0.3,
          hold: 0.4,
          fall: 0.3,
        }),
      ]),
      person("gil", "f1", 0, 2.5, 180, [
        act("stand", { hold: 0.2 }),
        act(
          "crossedFingers",
          {},
          { sync: { of: "sn-shot1", event: "atCamera", align: "strokeEnd" } },
        ),
        act("stand", { hold: 0.2 }),
        act(
          "gesture",
          galleryGestureStroke({ kind: "shrug" }),
          { sync: { of: "sn-no", event: "start", offset: 0.3 } },
        ),
        act("stand", { hold: 0.2 }),
        act(
          "victorySign",
          {},
          { sync: { of: "sn-shot2", event: "atCamera", align: "strokeEnd" } },
        ),
        act("thumbsUp"),
        act(
          "walk",
          { to: to(0.2, 1.8) },
          // Gil finishes the thumbs-up and steps out on the completed beckon.
          { sync: { of: "sn-come", event: "strokeEnd" } },
        ),
        act("look", {
          target: {
            type: "world",
            transform: {
              position: { x: 0, y: 1.35, z: 0.35 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          rise: 0.2,
          hold: 0.2,
          fall: 0.2,
        }),
      ]),
    ],
    [
      object("counter", "createTable", "counter", 0, 0.65, 180, 0, { length: 1.8, mass: 65 }),
      object("camera", "createCamera", undefined, -0.18, 0.42, 0, 0.914),
    ],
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
          hold: 2,
          rise: true,
          posture: { left: { hip: 90, knee: 90 }, right: { knee: 90 } },
        }),
        act("selfAction", {
          kind: "neckRoll",
          approach: 0.4,
          settle: 0.15,
          recover: 0.4,
          orbits: [NECK_ORBIT],
        }),
        act("look", {
          target: { type: "site", entity: "ida", site: "face" },
          cue: "seen",
          rise: 0.3,
          hold: 0.6,
          fall: 0.3,
        }),
        act("gestureNod"),
        act("walk", { to: to(-1.2, 2) }),
      ]),
      person("ida", "f1", 0, 2.6, 180, [
        act("walk", { to: to(0, 0.6) }),
        act("gestureWave", { count: 6 }),
        act("look", {
          target: { type: "site", entity: "hal", site: "face" },
          cue: "seen",
          rise: 0.3,
          hold: 0.6,
          fall: 0.3,
        }),
        act("gestureNod"),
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
        act("gesture", galleryGestureStroke({ kind: "touchFace" })),
        act("checkWatch", {
          approach: 0.45,
          hold: 0.8,
          recover: 0.45,
          target: WATCH_FRAME,
        }),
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
          approach: 0.4,
          hold: 1.5,
          withdraw: 0.35,
          strokes: [RPS_STROKE, RPS_STROKE],
        },
      }),
      mutual({
        name: "thumbWrestle",
        cast: { one: "mia", other: "ned" },
        params: {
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
  scene(
    {
      id: "toasts",
      title: "Toasts",
      summary:
        "Four friends standing in a circle raise their fists as glasses: two clink first, then all four meet at one point.",
      setting: "everyday",
      roles: { ora: "host", pia: "guest", raf: "friend", sia: "friend" },
      needs: [],
    },
    "toasts",
    [
      person("ora", "f1", 0, -0.45, 0, [act("stand", { hold: 0.5 })]),
      person("pia", "m1", 0, 0.45, 180, [act("stand", { hold: 0.5 })]),
      person("raf", "m2", -0.45, 0, 90, [act("stand", { hold: 0.5 })]),
      person("sia", "f2", 0.45, 0, 270, [act("stand", { hold: 0.5 })]),
    ],
    [],
    [
      mutual({
        name: "toast",
        cast: { host: "ora", guest: "pia" },
        params: {
          approach: 0.45,
          hold: 0.4,
          withdraw: 0.4,
          width: 0.07,
          at: worldAt(0, 1.25, 0),
          sides: { host: "right", guest: "right" },
        },
      }),
      mutual({
        name: "toastOfFour",
        cast: { host: "ora", guest: "pia", third: "raf", fourth: "sia" },
        params: {
          approach: 0.45,
          hold: 0.4,
          withdraw: 0.4,
          sides: { host: "right", guest: "right", third: "right", fourth: "right" },
          first: { width: 0.07, at: worldAt(0, 1.25, 0) },
          second: { width: 0.07, at: worldAt(0, 1.25, 0) },
        },
      }),
    ],
  ),
  scene(
    {
      id: "wine-toast",
      title: "Wine toast",
      summary:
        "Four friends take up wine glasses from a table; two clink first, then all four bring their glasses together over it.",
      setting: "everyday",
      roles: { val: "host", wes: "guest", xio: "friend", yeo: "friend" },
      needs: [],
    },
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
      // One place per side. Each bowl sits in front of its owner's right
      // shoulder, with a shared destination over the centre of the table.
      { ...object("table", "createTable", "dining", 0, 0, 0, 0, { length: 0.8, height: 0.736, mass: 34 }), fixed: true },
      object("g1", "createDrinkware", "wineGlass", -0.15, -0.31, 0, 0.736, { mass: 0.18, wall: 0.002 }),
      object("g2", "createDrinkware", "wineGlass", 0.15, 0.31, 180, 0.736, { mass: 0.18, wall: 0.002 }),
      object("g3", "createDrinkware", "wineGlass", -0.31, 0.15, 90, 0.736, { mass: 0.18, wall: 0.002 }),
      object("g4", "createDrinkware", "wineGlass", 0.31, -0.15, 270, 0.736, { mass: 0.18, wall: 0.002 }),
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
          at: worldAt(0, 1.15, 0),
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
          first: { width: 0.07, at: worldAt(0, 1.15, 0) },
          second: { width: 0.07, at: worldAt(0, 1.15, 0) },
        },
      }),
    ],
  ),
  SceneBuild.lazyScene(
    {
      id: "arm-wrestle",
      title: "Arm wrestle",
      summary:
        "A challenger and a champion size each other up, sit and arm-wrestle; the champion wins.",
      setting: "everyday",
      roles: { tad: "challenger", uri: "champion" },
      needs: [],
    },
    (compiler) => {
      /** The actual receiving plane shared by both elbows. */
      const armTable: IAutoMovieVector3 = ArchetypeRegistry.build(
        "createTable",
        { kind: "dining", mass: 34 },
        1,
        compiler,
      ).affordance("top").frame.translation;
      return scene(
        {
          id: "arm-wrestle",
          title: "Arm wrestle",
          summary:
            "A challenger and a champion size each other up, sit and arm-wrestle; the champion wins.",
          setting: "everyday",
          roles: { tad: "challenger", uri: "champion" },
          needs: [],
        },
        "arm-wrestle",
        [
          person("tad", "m1", 0, -0.45, 0, [
            act("gestureRubHands"),
            act("shakeFist"),
            act("gesture", galleryGestureStroke({ kind: "squareShoulders" })),
            act("everydaySit", {
              seat: seat("chairT"),
              descent: 0.5,
              forward: 0.5,
              settle: 0.5,
              hold: 1,
            }),
          ]),
          person("uri", "m2", 0, 0.45, 180, [
            act("rest", { left: "crossed", right: "crossed", hold: 1.5, approach: 0.35, close: 0.14 }),
            act("gestureChinLift"),
            act("gestureBeckon"),
            act("everydaySit", {
              seat: seat("chairU"),
              descent: 0.5,
              forward: 0.5,
              settle: 0.5,
              hold: 1,
            }),
          ]),
        ],
        [
          { ...object("table", "createTable", "dining", 0, 0, 0, 0, { mass: 34 }), fixed: true },
          { ...object("chairT", "createSeat", "dining", 0, -0.6, 0, 0, { mass: 5 }), fixed: true },
          { ...object("chairU", "createSeat", "dining", 0, 0.6, 180, 0, { mass: 5 }), fixed: true },
        ],
        [
          mutual({
            name: "armWrestle",
            cast: { one: "tad", other: "uri" },
            params: {
              table: armTable,
              surface: { prop: "table", point: "top" },
              winner: "other",
              pin: 30,
              sway: 6,
              reversals: [
                { second: 0.75, toward: "one" },
                { second: 1.75, toward: "other" },
                { second: 2.5, toward: "one" },
              ],
              timing: { approach: 1.25, ready: 0.3, struggle: 3, press: 0.6, hold: 0.5, recover: 1 },
            },
          }),
        ],
      );
    },
  ),
];
