import type { AutoMovieMotionHumanCarrying } from "@automovie/motions";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, carrier, drawn, object, person, scene, seat, seated, to }: typeof SceneBuild = SceneBuild;

/** Grip sites shared by every stage of the tray move. */
const tray: AutoMovieMotionHumanCarrying.ITabletop = {
  prop: "tray",
  leftSite: "leftHandle",
  rightSite: "rightHandle",
  seconds: 0.6,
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
        act("pickUp", { prop: "tray", hand: "left", handle: tray.leftSite, lift: 0 }),
        act("pickUp", { prop: "tray", hand: "right", handle: tray.rightSite, lift: 0 }),
        // Draw the tray in before lifting it clear of its 30 mm rim height.
        act("slideOnSurface", { ...tray, to: { x: 0, z: 0.3 } }),
        act("liftTwoHand", { ...tray, height: SceneBuild.COUNTER_TOP + 0.06 }),
        act("setDownTwoHand", { ...tray, height: SceneBuild.COUNTER_TOP }),
      ]),
    ],
    [
      // The near edge at 0.12 m supports the tray's 0.175 m half-depth.
      { ...object("counter", "createTable", "counter", 0, 0.42, 180, 0, { depth: 0.6 }), fixed: true },
      object("tray", "createTray", "tray", 0.06, 0.36, 0, SceneBuild.COUNTER_TOP),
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
        act("everydaySit", { seat: seat("chair"), hold: 0.4 }),
        act("seatedHold", {
          rise: 0.45, hold: 0.8, fall: 0.45, yaw: 12, tilt: 6,
          gaze: { type: "world", transform: {
            position: { x: 0.6, y: 1.45, z: 1.6 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          } },
        }),
        act("patSurface", {
          hand: "right", count: 2,
          target: { kind: "point", frame: "world", at: { x: -0.2, y: 0.736, z: 0.46 } },
        }),
        act("overShoulderGlance", {
          target: { kind: "point", frame: "world", at: { x: 1.5, y: 1.4, z: -0.2 } },
          duration: 1.5,
        }),
      ]),
    ],
    [
      object("chair", "createSeat", "office", 0, 0),
      { ...object("desk", "createTable", "dining", 0, 0.86, 180, 0, { height: 0.736 }), fixed: true },
    ],
  ),
  scene(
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
        act("armedTravel", { prop: "sword", mode: "walk", path: [to(0, 1.2)], seconds: 2.5 }),
        act("dropWeapon", { prop: "sword", side: "right", holdSeconds: 0.3, openSeconds: 0.7 }),
      ]),
    ],
    [
      carrier("scabbard", "scabbard", "knight", "ari", "right", 15),
      seated("sword", "armingSword", "scabbard", "knight"),
    ],
  ),
];
