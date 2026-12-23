import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";
import type { AutoMovieMotionHumanCarrying } from "@automovie/motions";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, carrier, drawn, object, person, scene, seat, seated, to }: typeof SceneBuild = SceneBuild;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function world(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position: { x, y, z }, rotation: IDENTITY } };
}

/** Grip sites shared by every stage of the tray move. */
const tray: AutoMovieMotionHumanCarrying.ITabletop = {
  performer: "ana",
  prop: "tray",
  leftSite: "leftHandle",
  rightSite: "rightHandle",
  seconds: 0.6,
  hold: 0.25,
};

/** Short performances for checking contact, posture and continuing custody. */
export const SCENES_ACTING: readonly IScene[] = [
  scene(
    {
      id: "tray-service",
      title: "Tray service",
      summary: "A server straightens a tray on the counter, lifts it and sets it back down.",
      setting: "everyday",
      roles: { ana: "server" },
      needs: [],
      view: "three-quarter",
    },
    "tray-service",
    [
      person("ana", "m2", 0, 0, 0, [
        act("pickUp", { prop: "tray", hand: "left", handle: tray.leftSite, lift: 0, reach: 0.4 }),
        act("pickUp", { prop: "tray", hand: "right", handle: tray.rightSite, lift: 0, reach: 0.4 }),
        // Draw the tray in before lifting it clear of its 30 mm rim height.
        act("slideOnSurface", { ...tray, to: { x: 0, z: 0.3 } }),
        act("liftTwoHand", { ...tray, height: SceneBuild.COUNTER_TOP + 0.06 }),
        act("setDownTwoHand", {
          ...tray,
          on: world(0, SceneBuild.COUNTER_TOP, 0.3),
          setback: 0.05,
          retreat: 0.05,
        }),
      ]),
    ],
    [
      // The near edge at 0.12 m supports the tray's 0.175 m half-depth.
      { ...object("counter", "createTable", "counter", 0, 0.42, 180, 0, { depth: 0.6, length: 1.8, mass: 65 }), fixed: true },
      object("tray", "createTray", "tray", 0.06, 0.36, 0, SceneBuild.COUNTER_TOP, { mass: 0.4, wall: 0.004 }),
    ],
  ),
  scene(
    {
      id: "waiting-at-a-desk",
      title: "Waiting at a desk",
      summary: "A seated visitor listens, pats the desk and looks back toward the door.",
      setting: "everyday",
      roles: { sol: "visitor" },
      needs: [],
      view: "three-quarter",
    },
    "waiting-at-a-desk",
    [
      person("sol", "m2", 0, 0.3, 0, [
        act("everydaySit", { seat: seat("chair"), descent: 0.55, forward: 0.35, settle: 0.4, hold: 0.4 }),
        act("seatedHold", {
          rise: 0.45, hold: 0.8, fall: 0.45, yaw: 12, tilt: 6,
          gaze: world(0.6, 1.45, 1.6),
        }),
        act("patSurface", {
          hand: "right",
          count: 2,
          cycleSeconds: 0.4,
          hold: 0.2,
          above: world(-0.2, 0.736 + 0.08, 0.46),
          target: world(-0.2, 0.736, 0.46),
        }),
        act("overShoulderGlance", {
          target: world(1.5, 1.4, -0.2),
          rise: 0.4,
          hold: 0.7,
          fall: 0.4,
        }),
      ]),
    ],
    [
      { ...object("chair", "createSeat", "office", 0, 0, 0, 0, { mass: 14, seatWidth: 0.48 }), fixed: true },
      { ...object("desk", "createTable", "dining", 0, 0.86, 180, 0, { height: 0.736, mass: 34 }), fixed: true },
    ],
  ),
  SceneBuild.lazyScene(
    {
      id: "stage-exit",
      title: "Stage exit",
      summary: "A performer crosses the stage and lets a prop fall from the hand.",
      setting: "combat",
      roles: { ari: "performer" },
      needs: [],
      view: "side",
    },
    (compiler) => scene(
      {
        id: "stage-exit",
        title: "Stage exit",
        summary: "A performer crosses the stage and lets a prop fall from the hand.",
        setting: "combat",
        roles: { ari: "performer" },
        needs: [],
        view: "side",
      },
      "stage-exit",
      [
        person("ari", "m2", 0, 0, 0, [
          ...drawn("sword", "scabbard"),
          act("armedTravel", { prop: "sword", side: "right", mode: "walk", path: [to(0, 1.2)], seconds: 2.5 }),
          act("dropWeapon", { prop: "sword", side: "right", holdSeconds: 0.3, openSeconds: 0.7 }),
        ]),
      ],
      [
        carrier("scabbard", "scabbard", "ari", "right", 15, 0.065, {
          blade: "knight", thickness: 0.02, wall: 0.004, throat: 0.05, throatLip: 0.006, mass: 0.45,
        }, compiler),
        seated("sword", "armingSword", "scabbard", "knight"),
      ],
    ),
  ),
];
