import type { AutoMovieMotionHumanCarrying } from "@automovie/motions";

import type { IScene } from "../structures/IScene";
import { prepareTabletop } from "./prepareTabletop";
import { SceneBuild } from "./SceneBuild";

const { act, carrier, drawn, object, person, scene, seat, seated, staged, to, world }: typeof SceneBuild = SceneBuild;

/** Grip sites shared by every stage of the tray move. */
const tray: AutoMovieMotionHumanCarrying.ITabletop = {
  performer: "ana",
  prop: "tray",
  leftSite: "leftHandle",
  rightSite: "rightHandle",
  seconds: 0.6,
  hold: 0.25,
};

/**
 * Where the tray is set down, left of the counter's middle and behind its front
 * edge, metres: the edge still carries the tray's half depth of 0.175 m.
 */
const DOWN = [0, 0.18] as const;

/**
 * From the server's toes to the front edge, metres. The counter's panel stands
 * back by 0.05 m, and the toes go into that recess, which leaves the hands the
 * shortest way to the tray that the counter allows.
 */
const TOE_KICK: number = -0.04;

/** Short performances for checking contact, posture and continuing custody. */
export const SCENES_ACTING: readonly IScene[] = [
  staged(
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
    { ana: "m2" },
    ({ ana }, compiler) => {
      const counter = SceneBuild.before(
        { ...object("counter", "createTable", "counter", 0, 0, 0, 0, { depth: 0.6, length: 1.8, mass: 65 }), fixed: true },
        { x: 0, z: 0, yaw: 0, measure: ana.measure }, { gap: TOE_KICK }, compiler);
      const top = prepareTabletop(counter, compiler);
      const down = top.at(...DOWN);
      return {
        performers: [
          person("ana", ana.body, 0, 0, 0, [
            act("pickUp", { prop: "tray", hand: "left", handle: tray.leftSite, lift: 0, reach: 0.4 }),
            act("pickUp", { prop: "tray", hand: "right", handle: tray.rightSite, lift: 0, reach: 0.4 }),
            // Draw the tray in before lifting it clear of its 30 mm rim height.
            act("slideOnSurface", { ...tray, to: { x: down.x, z: down.z } }),
            act("liftTwoHand", { ...tray, height: down.y + 0.06 }),
            act("setDownTwoHand", {
              ...tray,
              on: top.target(...DOWN),
              setback: 0.05,
              retreat: 0.05,
            }),
          ]),
        ],
        objects: [
          counter,
          top.lay({ subject: "tray", producer: "createTray", kind: "tray", params: { mass: 0.4, wall: 0.004 } }, 0.06, 0.24),
        ],
      };
    },
  ),
  SceneBuild.lazyScene(
    {
      id: "waiting-at-a-desk",
      title: "Waiting at a desk",
      summary: "A seated visitor listens, pats the desk and looks back toward the door.",
      setting: "everyday",
      roles: { sol: "visitor" },
      needs: [],
      view: "three-quarter",
    },
    (compiler, about) => {
      const desk = { ...object("desk", "createTable", "dining", 0, 0.86, 180, 0, { height: 0.736, mass: 34 }), fixed: true };
      const top = prepareTabletop(desk, compiler);
      return scene(
        about,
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
              above: top.target(-0.2, 0, 0.08),
              target: top.target(-0.2, 0),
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
          desk,
        ],
      );
    },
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
    (compiler, about) => scene(
      about,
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
