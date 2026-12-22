import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";
import { AutoMovieMotionHumanPace as Pace } from "@automovie/motions";

import { galleryGestureStroke } from "../../motions/package/galleryGestureStroke";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, at, person, scene, to }: typeof SceneBuild = SceneBuild;

const WATCH_TARGET: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "link", link: "chest" },
  axes: "heading",
  y: { metres: 0.08 },
  z: { shares: { forearm: 0.85 } },
};

const NECK_ORBIT = {
  enter: { duration: 0.35, angles: { head: [10, 12, 0] as const } },
  peak: { duration: 0.35, angles: { head: [-8, 0, 0] as const } },
  leave: { duration: 0.4, peak: 0.2, angles: { head: [10, -12, 0] as const } },
};

function faceOf(entity: string): IAutoMovieMotionFrameTarget {
  return { type: "site", entity, site: "face" };
}

/**
 * The scenes that show how actions compose: one performed over another on
 * other parts of the body (`over`), an action cut short and redirected
 * (`until`), and one timed to another performer's instant (`sync`), with a
 * night out's wandering walk and a confrontation on the street.
 */
export const SCENES_COMPOSITION: readonly IScene[] = [
  scene(
    {
      id: "walk-and-talk",
      title: "Walk and talk",
      summary:
        "Two people cross a square in opposite directions: one walks with a phone at the ear, the other walks slowly and waves on the way.",
      setting: "street",
      roles: { kim: "caller", lou: "stroller" },
      needs: [],
      view: "top",
    },
    "walk-and-talk",
    [
      person("kim", "f1", -3, 0, 90, [
        act(
          "walk",
          { to: to(3, 0) },
          {
            over: [
              act("handToFace", {
                approach: 0.4,
                recover: 0.4,
                hand: "right",
                region: "earRight",
                contact: "phone",
                arrival: "atEar",
                strokeSeconds: 0,
                hold: 3,
              }),
            ],
          },
        ),
      ]),
      person("lou", "m1", 3, 1.5, 270, [
        act(
          "walk",
          { to: to(-3, 1.5), pace: Pace.SLOW },
          { over: [act("gesture", galleryGestureStroke({ kind: "wave" }))] },
        ),
      ]),
    ],
  ),
  scene(
    {
      id: "change-of-mind",
      title: "Change of mind",
      summary:
        "A walker turns back and runs; a jogger stops for breath, watches him and jogs on.",
      setting: "street",
      roles: { max: "walker", noa: "jogger" },
      needs: [],
      view: "top",
    },
    "change-of-mind",
    [
      person("max", "m2", -3, 0, 90, [
        act("walk", { to: to(3, 0) }, {
          until: { type: "share", ratio: 0.5 },
        }),
        act("run", { to: to(-3, -1), pace: Pace.JOG }),
        act("look", { target: faceOf("noa"), rise: 0.3, hold: 0.6, fall: 0.3 }),
        act("checkWatch", { approach: 0.4, hold: 0.8, recover: 0.4, target: WATCH_TARGET }),
        act("walk", { to: to(-3, -4.2) }),
      ]),
      person("noa", "f2", 3, 2, 270, [
        act("run", { to: to(-3, 2), pace: Pace.JOG }, {
          until: { type: "share", ratio: 0.4 },
        }),
        act("walk", { to: to(0, 4) }),
        act("rest", { left: "hip", right: "hip", hold: 1.6, approach: 0.35 }),
        act("selfAction", {
          kind: "neckRoll",
          approach: 0.25,
          settle: 0.2,
          recover: 0.25,
          orbits: [NECK_ORBIT],
        }),
        act("look", { target: faceOf("max"), rise: 0.3, hold: 0.6, fall: 0.3 }),
        act("checkWatch", { approach: 0.4, hold: 0.8, recover: 0.4, target: WATCH_TARGET }),
        act("run", { to: to(-3.5, 4), pace: Pace.JOG }),
      ]),
    ],
  ),
  scene(
    {
      id: "snap-and-flinch",
      title: "Snap and flinch",
      summary:
        "One friend snaps their fingers behind another's ear, who flinches at the very instant of the snap.",
      setting: "everyday",
      roles: { ola: "prankster", pip: "friend" },
      needs: [],
    },
    "snap-and-flinch",
    [
      person("ola", "f1", 0.4, -0.3, 0, [
        act("stand", { hold: 0.8 }),
        act("fingerSnap", {}, { anchor: "snap" }),
      ]),
      person("pip", "m1", 0, 0.3, 0, [
        act("stand", { hold: 0.4 }),
        act(
          "flinch",
          {
            target: at("ola", "handBackRight"),
            intensity: 1,
            rise: 0.2,
            recover: 0.4,
            lean: 12,
            duck: 15,
            shift: 0.06,
            left: {
              effector: { type: "hand", side: "left", surface: "palm" },
              target: { type: "site", site: "cheekLeft" },
              align: "frame",
            },
            right: {
              effector: { type: "hand", side: "right", surface: "palm" },
              target: { type: "site", site: "cheekRight" },
              align: "frame",
            },
          },
          { sync: { of: "snap", event: "strokeEnd" } },
        ),
      ]),
    ],
  ),
  scene(
    {
      id: "night-out",
      title: "Night out",
      summary:
        "Outside a bar one drunk staggers, a friend limps after, and another argues with a stranger.",
      setting: "street",
      roles: {
        rae: "reveller",
        sam: "friend",
        tom: "reveller",
        uma: "stranger",
      },
      needs: [],
      view: "top",
    },
    "night-out",
    [
      person("rae", "m1", -3, 0, 90, [
        // A drunk walks slow, wide and uneven, off its line and back.
        act("walk", {
          to: to(-0.5, 0),
          via: [to(-1.75, 0.15)],
          pace: Pace.SLOW,
          width: 0.25,
          unevenness: 3,
        }),
        act("gesture", galleryGestureStroke({ kind: "cheer" })),
        act("balanceRecovery", {
          impulse: { x: 12, y: 0, z: 0 },
          wait: 0.2,
          recover: 1.2,
        }),
        act("walk", {
          to: to(1.5, -0.3),
          via: [to(0.5, 0)],
          pace: Pace.SLOW,
          width: 0.25,
          unevenness: 3,
        }),
        act("gesture", galleryGestureStroke({ kind: "wave" })),
      ]),
      person("sam", "f1", -3.5, 0.8, 90, [
        // A limp spares the right leg, stood on briefly at each step.
        act("walk", {
          to: to(-1, 0.8),
          pace: Pace.SLOW,
          limp: { side: "right", share: 0.15 },
        }),
        act("look", { target: faceOf("rae"), rise: 0.3, hold: 0.6, fall: 0.3 }),
        act("gesture", galleryGestureStroke({ kind: "beckon" })),
        act("gesture", galleryGestureStroke({ kind: "shakeHead" })),
        act("walk", {
          to: to(1.5, 0.6),
          pace: Pace.SLOW,
          limp: { side: "right", share: 0.15 },
        }),
        act("look", { target: faceOf("rae"), rise: 0.3, hold: 0.6, fall: 0.3 }),
        act("gesture", galleryGestureStroke({ kind: "shrug" })),
      ]),
      person("tom", "m2", 1, 3, 180, [
        act("confront", { target: at("uma", "sternum") }, { anchor: "no-up" }),
        act("rest", { left: "crossed", right: "crossed", hold: 1, approach: 0.35, close: 0.14 }),
        act(
          "gesture",
          galleryGestureStroke({ kind: "point", target: at("uma", "face") }),
          { anchor: "no-point" },
        ),
        act("gesture", galleryGestureStroke({ kind: "shrug" })),
        act("dontKnow"),
        act("walk", { to: to(1, 3.7) }),
        act("look", { target: faceOf("uma"), rise: 0.3, hold: 0.6, fall: 0.3 }),
        act("shakeFist"),
      ]),
      person("uma", "f2", 1, 1.6, 0, [
        act("stand", { hold: 3 }),
        act(
          "rest",
          { left: "hip", right: "hip", hold: 1.6 },
          { sync: { of: "no-up", event: "arrive" } },
        ),
        act("stand", { hold: 3 }),
        act(
          "gesture",
          galleryGestureStroke({ kind: "shakeHead" }),
          { sync: { of: "no-point", event: "strokeEnd" } },
        ),
        act("gestureStopPalm"),
        // A slow, wide sway over the planted feet: a staging choice.
        act("sway", {
          bpm: 60,
          lead: 0.35,
          excursion: 0.06,
          beats: [
            { leave: "l1", time: "b1", side: "left" },
            { leave: "l2", time: "b2", side: "right" },
            { leave: "l3", time: "b3", side: "left" },
            { leave: "l4", time: "b4", side: "right" },
          ],
        }),
        act("gesture", galleryGestureStroke({ kind: "wave" })),
      ]),
    ],
  ),
];
