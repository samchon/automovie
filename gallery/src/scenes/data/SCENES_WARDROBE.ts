import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, object, person, scene, seat, to }: typeof SceneBuild = SceneBuild;

/** Height of the desk surface that bears the shoe, metres. */
const DESK_TOP: number = 0.73;

/** One complete wardrobe change and restoration using the displayed props. */
export const SCENES_WARDROBE: readonly IScene[] = [
  scene(
    {
      id: "wardrobe-change",
      title: "Wardrobe change",
      summary:
        "An actor puts on a short jacket, closes its zip, and changes one shoe while seated. They stand, then return the shoe and jacket to their places.",
      setting: "everyday",
      roles: { actor: "actor" },
      needs: [],
      refusedUntil: 4849,
    },
    "wardrobe-change",
    [
      person("actor", "m1", 0, 0, 0, [
        act("stand", { hold: 0.3 }),
        act("pickUp", {
          prop: "jacket",
          handle: "hold",
          hand: "left",
          lift: 0.02,
        }),
        act("wardrobe", { kind: "jacketOn", prop: "jacket", hand: "left" }),
        act("wardrobe", { kind: "sleeveIn", prop: "jacket", side: "left" }),
        act("wardrobe", { kind: "closeZip", prop: "jacket", side: "right" }),
        // The shoe is taken by the side of its heel counter toward the
        // actor's left, the grip that presents it to the left foot.
        act("pickUp", {
          prop: "shoe",
          handle: "heelLeft",
          hand: "left",
          lift: 0.04,
        }),
        act("everydaySit", { seat: seat("chair"), hold: 0.8 }),
        // The hand that holds the shoe dons its own side's foot, the
        // one-handed technique whose arm never crosses the body.
        act("wardrobe", {
          kind: "footwearOn",
          prop: "shoe",
          side: "left",
          hand: "left",
        }),
        act("rise"),
        act("stand", { hold: 0.35 }),
        act("everydaySit", { seat: seat("chair"), hold: 0.8 }),
        act("wardrobe", {
          kind: "footwearOff",
          prop: "shoe",
          side: "left",
          hand: "left",
        }),
        act("rise"),
        act("putDown", {
          prop: "shoe",
          to: { x: 0.43, y: DESK_TOP, z: 0.25 },
          hand: "left",
        }),
        act("wardrobe", { kind: "openZip", prop: "jacket", side: "right" }),
        act("wardrobe", { kind: "sleeveOut", prop: "jacket", side: "right" }),
        act("wardrobe", { kind: "sleeveOut", prop: "jacket", side: "left" }),
        act("pickUp", {
          prop: "jacket",
          handle: "hold",
          hand: "left",
          lift: 0,
        }),
        act("putDown", {
          prop: "jacket",
          to: { x: 0, y: 1.06, z: 0.24 },
          hand: "left",
        }),
        act("walk", { to: to(0.65, 0.4) }),
      ]),
    ],
    [
      object("chair", "createSeat", "office", 0, -0.25, 0, 0, {
        seatHeight: 0.42,
      }),
      object("table", "createTable", "desk", 0.62, 0.25, 180, 0, {
        height: DESK_TOP,
      }),
      object("jacket", "createStageJacket", undefined, 0, 0.24, 0, 1.06, {
        width: 0.39,
        depth: 0.3,
        sleeveWidth: 0.19,
        sleeveLength: 0.04,
        length: 0.48,
        zipTravel: 0.15,
      }),
      // The opening clears every stock body's foot, heel included, by the
      // dressing law's air, the shoe fitted along the foot's own axis: m2's
      // 109.8 mm own-axis breadth and a quarter of the air at either side,
      // and its 298 mm length.
      object("shoe", "createStageFootwear", "shoe", 0.43, 0.25, 0, DESK_TOP, {
        width: 0.123,
        length: 0.34,
        height: 0.045,
      }),
    ],
  ),
];
