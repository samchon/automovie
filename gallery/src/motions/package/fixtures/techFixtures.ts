import { AutoMovieArchetypeEarbuds, AutoMovieArchetypeHeadphones, AutoMovieArchetypePhone } from "@automovie/archetypes";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act, person }: typeof SceneBuild = SceneBuild;
const { TOP, at, bench, inHand, loose, siteOf, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/techFixtures.ts", line: 1, column: 1,
};

/** Calls at the ear, earbuds out of their case and into it, and headphones on, around the neck, off and off one ear. */
export function techFixtures(): readonly MotionFixture[] {
  return [...calls(), ...earbuds(), ...headphones()];
}

/** Answer and hang up standing, call while walking, and hold the phone with the shoulder. */
function calls(): readonly MotionFixture[] {
  const phone: IAutoMovieMotionPerformance.IProp = inHand(
    "phone", AutoMovieArchetypePhone.create({ location: LOCATION, id: "phone", model: "iphone16" }), "right", "grip",
  );
  /** A place on the display, up toward the top of the phone. */
  const key = (up: number, over: number): IAutoMovieMotionFrameTarget => ({
    type: "offset", of: siteOf("phone", "screen"),
    transform: { position: { x: 0, y: over, z: -up }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const tap = { key: key(-0.02, 0), hover: key(-0.02, 0.015), dwell: 0.1, lift: 0.1 } as const;
  const shared = {
    // Ahead of the chest, tipped back toward the eyes, its top up.
    phone: "phone", hand: "right", view: world(-0.08, 1.3, 0.36, 180, { x: 0, y: 0.8660254, z: -0.5 }),
    raise: 0.7, glance: 0.6, lift: 0.7, withdraw: 0.6,
  } as const;
  const answered = act("callAtEar", {
    ...shared, answer: tap, hangUp: tap, body: { angles: { head: [0, 5, 0] } },
    stretches: [{ type: "talk", name: "hello", seconds: 1.2 }, { type: "talk", name: "listen", seconds: 1.6, nods: { count: 2, degrees: 6 } }],
  });
  return [
    work({
      props: [phone],
      play: answered,
    }),
    {
      name: "callAtEar",
      props: [phone],
      performers: [person("a", "m1", 0, 0, 0, [act("walk", { to: { x: 0, y: 0, z: 9 } }, {
        over: [act("callAtEar", {
          ...shared,
          // Ahead of the chest that walks.
          view: {
            type: "proportional", of: { type: "root" }, axes: "heading",
            x: { metres: -0.08 }, y: { from: { type: "site", site: "sternum" } }, z: { from: { type: "site", site: "sternum" }, metres: 0.25 },
            facing: { y: { x: 0, y: 0.5, z: -0.87 }, z: { x: 0, y: -0.87, z: -0.5 } },
          },
          stretches: [{ type: "talk", name: "hello", seconds: 2 }],
        })],
      })])],
    },
    work({
      props: [phone],
      play: act("callOnShoulder", {
        ...shared,
        stretches: [
          { type: "talk", name: "hello", seconds: 0.8 },
          { type: "cradle", name: "cradle", settle: 0.4, seconds: 1.8, hand: 0.5, press: { angles: { head: [0, 18, 0], rightShoulder: [0, 14, 0] } } },
          { type: "talk", name: "again", seconds: 0.8 },
        ],
      }),
    }),
  ];
}

/** Flick the case open in the left hand, seat both buds with the right one, and put them back. */
function earbuds(): readonly MotionFixture[] {
  const { earbud, chargingCase } = AutoMovieArchetypeEarbuds.REFERENCE;
  /** How deep a pocket of the case is: from the seam of the lid down to the floor's wall. */
  const pocket: number =
    chargingCase.caseHeight - chargingCase.lidHeight * (1 + AutoMovieArchetypeEarbuds.BUILDS.chargingCase.wall);
  const box: IAutoMovieMotionPerformance.IProp = inHand("case", AutoMovieArchetypeEarbuds.create({
    location: LOCATION, id: "case", kind: "chargingCase", ...chargingCase,
  }), "left", "caseGrip");
  const bud = (side: AutoMovieHumanSide): IAutoMovieMotionPerformance.IProp => ({
    ...loose(side, AutoMovieArchetypeEarbuds.create({ location: LOCATION, id: side, kind: "earbud", side, ...earbud }), at(0, 0, 0)),
    // The stem stands on the floor of its pocket.
    mounted: { prop: "case", point: `${side}Slot`, offset: at(0, -pocket, 0) },
  });
  const down = { before: { x: 0, y: -0.6, z: 0.8 }, seated: { x: 0, y: -0.95, z: 0.3 } } as const;
  // The +Z of a right tip runs up its stem.
  const up = { before: { x: 0, y: 0.6, z: -0.8 }, seated: { x: 0, y: 0.95, z: -0.3 } } as const;
  const play = (action: "on" | "off") => act("earbudsAndHeadphones", {
    kind: "earbuds", action, hand: "right",
    lid: { case: "case", hinge: "lid", pad: "lidPad", degrees: 100, reach: 0.4, flick: 0.2 },
    buds: [
      { name: "right", prop: "right", grip: "stemGrip", ear: "right", slot: "rightSlot", attitude: up },
      { name: "left", prop: "left", grip: "stemGrip", ear: "left", slot: "leftSlot", attitude: down },
    ],
    setback: 0.03, reach: 0.6, carry: 0.6, twist: 0.35, withdraw: 0.5,
  });
  return [
    work({
      props: [box, bud("right"), bud("left")],
      play: play("on"),
    }),
    work({
      props: [box, bud("right"), bud("left")],
      before: [play("on")],
      play: play("off"),
    }),
  ];
}

/** Put headphones on from a bench, slip them around the neck, take them off and free one ear. */
function headphones(): readonly MotionFixture[] {
  const desk = at(-0.1, TOP, 0.45);
  const pair: IAutoMovieMotionPerformance.IProp = loose("headphones", AutoMovieArchetypeHeadphones.create({
    location: LOCATION, id: "headphones", kind: "overEar", ...AutoMovieArchetypeHeadphones.REFERENCE.overEar,
  }), desk);
  const head = { type: "link", link: "head" } as const;
  /** The band's inside over the crown, these metres ahead of it and above it. */
  const over = (ahead: number, above: number, z: IAutoMovieVector3 = { x: 1, y: 0, z: 0 }): IAutoMovieMotionFrameTarget => {
    const from = { type: "site", site: "crown" } as const;
    return {
      type: "proportional", of: head, axes: "of",
      x: { from }, y: { from, metres: above }, z: { from, metres: ahead }, facing: { y: { x: 0, y: -1, z: 0 }, z, exact: "y" },
    };
  };
  const shared = { kind: "overEar", prop: "headphones", stretch: 0.012, reach: 0.7, carry: 0.6, withdraw: 0.5 } as const;
  const on = act("earbudsAndHeadphones", { ...shared, action: "on", way: [over(0.18, 0.1), over(0, 0.06)], seat: over(0, 0) });
  return [
    work({
      props: [bench(), pair],
      play: on,
    }),
    work({
      props: [bench(), pair],
      before: [on],
      play: act("earbudsAndHeadphones", {
        ...shared, action: "aroundNeck",
        // Up off the ears and back over the crown, the band falling behind the head.
        way: [over(0, 0.05), {
          type: "proportional", of: head, axes: "of",
          x: { from: { type: "site", site: "headBack" } }, y: { from: { type: "site", site: "headBack" } },
          z: { from: { type: "site", site: "headBack" }, metres: -0.07 }, facing: { y: { x: 0, y: 0, z: 1 }, z: { x: 1, y: 0, z: 0 } },
        }],
        seat: {
          type: "proportional", of: { type: "link", link: "neck" }, axes: "of",
          x: { from: { type: "site", site: "nape" } }, y: { from: { type: "site", site: "nape" } },
          z: { from: { type: "site", site: "nape" }, metres: 0.07 }, facing: { y: { x: 0, y: 1, z: 0 }, z: { x: 0, y: 0, z: 1 } },
        },
      }),
    }),
    work({
      props: [bench(), pair],
      before: [on],
      play: act("earbudsAndHeadphones", {
        ...shared, action: "off", way: [over(0, 0.06), over(0.18, 0.1)], seat: { type: "world", transform: desk },
      }),
    }),
    work({
      props: [bench(), pair],
      before: [on],
      play: act("earbudsAndHeadphones", {
        kind: "overEar", action: "oneEar", prop: "headphones", ear: "right",
        // The right side of the band goes back.
        seat: over(0, 0, { x: 0.94, y: 0, z: 0.34 }), reach: 0.7, slip: 0.4, withdraw: 0.5,
      }),
    }),
  ];
}
