
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { SCENE_GESTURES } from "./SCENE_GESTURES";

const { act, object, person, seat, staged, to }: typeof SceneBuild = SceneBuild;

/** Height of the desk surface that bears the shoe, metres. */
const DESK_TOP: number = 0.73;
/**
 * What the shoe's opening has over the foot, metres, so that the foot goes in
 * without touching: the same for every wearer. The scene's choice.
 */
const SHOE_ROOM = { width: 0.013, length: 0.042 } as const;
const SIT_TIMING = { descent: 0.55, forward: 0.35, settle: 0.4 } as const;
const THREAD_TIMING = { approach: 0.45, passage: 0.65, recover: 0.4 } as const;
const ZIP_TIMING = { approach: 0.35, stroke: 0.55, recover: 0.35 } as const;
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

/** One complete wardrobe change and restoration using the displayed props. */
export const SCENES_WARDROBE: readonly IScene[] = [
  staged(
    {
      id: "wardrobe-change",
      title: "Wardrobe change",
      summary:
        "An actor puts on a short jacket, closes its zip, and changes one shoe while seated. They stand, then return the shoe and jacket to their places.",
      setting: "everyday",
      roles: { actor: "actor" },
      needs: [],
    },
    "wardrobe-change",
    { actor: "m1" },
    ({ actor }) => ({ performers: [
      person("actor", actor.body, 0, 0, 0, [
        act("stand", { hold: 0.3 }),
        act("pickUp", {
          prop: "jacket",
          handle: "hold",
          hand: "left",
          lift: 0.02,
          reach: 0.45,
          gripClosed: 0.12,
          liftOff: 0.2,
          lifted: 0.35,
          carry: SceneBuild.carryTarget("left"),
        }),
        // The carrying hand releases at the collar. The right arm threads
        // first, then the left arm follows.
        act("jacketOn", {
          prop: "jacket",
          hand: "left",
          setback: 0.08,
          retreat: 0.08,
          approach: 0.55,
          recover: 0.45,
          seat: {
            type: "offset",
            of: { type: "link", link: "chest" },
            transform: { position: { x: 0, y: 0.12, z: -0.02 }, rotation: IDENTITY },
          },
        }),
        act("thread", { kind: "sleeveIn", prop: "jacket", side: "right", ...THREAD_TIMING }),
        act("thread", { kind: "sleeveIn", prop: "jacket", side: "left", ...THREAD_TIMING }),
        act("wardrobe", { kind: "closeZip", prop: "jacket", side: "right", ...ZIP_TIMING }),
        // Sit before taking the shoe. The thigh rises through the standing
        // carry position as the knees fold.
        act("everydaySit", { seat: seat("chair"), ...SIT_TIMING, hold: 0.8 }),
        act("pickUp", {
          prop: "shoe",
          handle: "hold",
          hand: "left",
          lift: 0.04,
          reach: 0.45,
          gripClosed: 0.12,
          liftOff: 0.2,
          lifted: 0.35,
          carry: SceneBuild.carryTarget("left"),
        }),
        // The hand that holds the shoe dons the opposite foot.
        act("thread", {
          kind: "footwearOn",
          prop: "shoe",
          side: "right",
          ...THREAD_TIMING,
        }),
        act("rise", SCENE_GESTURES.rise),
        act("stand", { hold: 0.35 }),
        act("everydaySit", { seat: seat("chair"), ...SIT_TIMING, hold: 0.8 }),
        act("thread", {
          kind: "footwearOff",
          prop: "shoe",
          side: "right",
          ...THREAD_TIMING,
        }),
        act("rise", SCENE_GESTURES.rise),
        act("putDown", {
          type: "world",
          prop: "shoe",
          to: { x: 0.43, y: DESK_TOP, z: 0.12 },
          hand: "left",
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
        act("wardrobe", { kind: "openZip", prop: "jacket", side: "right", ...ZIP_TIMING }),
        act("thread", {
          kind: "sleeveOut",
          prop: "jacket",
          side: "right",
          ...THREAD_TIMING,
        }),
        act("thread", {
          kind: "sleeveOut",
          prop: "jacket",
          side: "left",
          ...THREAD_TIMING,
        }),
        act("pickUp", {
          prop: "jacket",
          handle: "hold",
          hand: "left",
          lift: 0,
          reach: 0.4,
        }),
        act("putDown", {
          type: "world",
          prop: "jacket",
          to: { x: 0, y: 1.06, z: 0.24 },
          hand: "left",
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
        // Off to the side that the desk leaves free.
        act("walk", { to: to(-0.65, 0.4) }),
      ]),
    ],
    objects: [
      {
        ...object("chair", "createSeat", "office", 0, -0.25, 0, 0, {
          seatHeight: 0.42,
          mass: 14,
          seatWidth: 0.48,
        }),
        fixed: true,
      },
      {
        // Its near end lies 0.35 m to the actor's left, clear of the arm that
        // hangs beside them and of the legs that sit down.
        ...object("table", "createTable", "desk", 1.05, 0.25, 180, 0, {
          height: DESK_TOP,
          length: 1.4,
          mass: 30,
        }),
        fixed: true,
      },
      /** @todo The jacket hangs in the air here and where it is put back. Let it hang from a hanger on a rack that leaves the actor's feet room. */
      object("jacket", "createStageJacket", undefined, 0, 0.24, 0, 1.06, {
        width: 0.39,
        depth: 0.3,
        sleeveWidth: 0.19,
        sleeveLength: 0.04,
        length: 0.48,
        zipTravel: 0.15,
        mass: 0.46,
      }),
      object("shoe", "createStageFootwear", "shoe", 0.43, 0.12, 0, DESK_TOP, {
        width: actor.measure.footBreadth + SHOE_ROOM.width,
        length: actor.measure.footLength + SHOE_ROOM.length,
        height: 0.045,
        mass: 0.24,
      }),
    ] }),
  ),
];
