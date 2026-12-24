import {
  AutoMovieArchetypeAshtray, AutoMovieArchetypeCigarette, AutoMovieArchetypeLighter, AutoMovieArchetypePhone,
  AutoMovieArchetypeTabletopSocialProps,
} from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act, person }: typeof SceneBuild = SceneBuild;
const { AHEAD, TOP, UP, acting, at, bench, facing, inHand, loose, siteOf, work } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/faceFixtures.ts", line: 1, column: 1,
};

/** The time read off the wrist, a phone filmed with, and the acts of smoking. */
export function faceFixtures(): readonly MotionFixture[] {
  return [...watches(), ...films(), ...smoking()];
}

const DOWN = { x: 0, y: -1, z: 0 } as const;

function watches(): readonly MotionFixture[] {
  const times = { approach: 0.5, recover: 0.5 } as const;
  return [
    acting(act("readWatchNeutral", { ...times, wears: "left", cuff: { from: 0.9, to: 0.74, seconds: 0.35 } })),
    acting(act("readWatchRelieved", { ...times, wears: "right" })),
    acting(act("readWatchLate", { ...times, wears: "left" })),
  ];
}

function phone() {
  return AutoMovieArchetypePhone.create({ location: LOCATION, id: "phone", model: "iphone16" });
}

/** A place on the display, metres up toward the top of the phone and over the glass. */
function onGlass(up: number, over: number): IAutoMovieMotionFrameTarget {
  return { type: "offset", of: siteOf("phone", "screen"), transform: at(0, over, -up) };
}

function films(): readonly MotionFixture[] {
  const tap = { key: onGlass(-0.05, 0), hover: onGlass(-0.05, 0.015), dwell: 0.1, lift: 0.1 } as const;
  const shared = { phone: "phone", hand: "right", raise: 0.7, settle: 0.3, lower: 0.6 } as const;
  const held = () => inHand("phone", phone(), "right", "grip");
  return [
    work({
      props: [held()],
      play: act("recordSmartphoneVideo", {
        ...shared, from: facing(0, 1.35, 0.4, AHEAD, DOWN), target: facing(1.5, 1.35, 2.6, UP, AHEAD), start: tap, stop: tap, seconds: 1.5,
        follow: { most: 25, feet: "planted" },
      }),
    }),
    work({
      props: [held()],
      play: act("recordSmartphoneVideo", {
        ...shared, second: "topEdge", from: facing(0, 1.35, 0.4, AHEAD, { x: -1, y: 0, z: 0 }),
        target: facing(1.5, 1.35, 2.6, UP, AHEAD), seconds: 1.5, follow: { most: 25, feet: "planted" },
      }),
    }),
    work({
      props: [held()],
      cast: [person("b", "m1", -1.6, 2.4, 90, [act("walk", { to: { x: 2.2, y: 0, z: 2.4 } })])],
      play: act("recordSmartphoneVideo", {
        ...shared,
        // Before the chest that turns after the walker.
        from: {
          type: "proportional", of: { type: "link", link: "chest" }, axes: "heading", y: { metres: 0.1 }, z: { metres: 0.38 },
          facing: { y: AHEAD, z: DOWN },
        },
        target: { type: "site", entity: "b", site: "sternum" }, start: tap, seconds: 3.5, follow: { most: 40, feet: "pivot" },
      }),
    }),
  ];
}

function smoking():readonly MotionFixture[] {
  return [...matches(), lighting(), breathing(), ashes()];
}

function matches(): readonly MotionFixture[] {
  const { matchbox, matchStick } = AutoMovieArchetypeTabletopSocialProps.REFERENCE;
  const props = () => [
    inHand("match", AutoMovieArchetypeTabletopSocialProps.create({ location: LOCATION, id: "match", kind: "matchStick", ...matchStick }), "right", "grip"),
    inHand("box", AutoMovieArchetypeTabletopSocialProps.create({ location: LOCATION, id: "box", kind: "matchbox", ...matchbox }), "left", "sleeve"),
  ];
  return ([false, true] as const).map((windy) => work({
      props: props(),
      play: act("strikeMatchAndSmokeCycle", {
      stage: "strikeMatch", hand: "right", match: "match", matchbox: "box",
      // The strip faces the right hand, the box runs ahead.
      box: facing(0.06, 1.2, 0.34, { x: -1, y: 0, z: 0 }, DOWN), strike: { from: -0.02, to: 0.02, lean: { x: 0, y: -0.8, z: -0.6 } }, setback: 0.03,
      flame: {
        type: "proportional", of: { type: "site", site: "mouth" }, axes: "heading", y: { metres: -0.01 }, z: { metres: 0.1 },
        facing: { y: { x: 0.6, y: 0.5, z: -0.62 }, z: UP },
      },
      ...(windy ? { shield: { outMetres: 0.08, fingers: UP, palm: { x: -1, y: 0, z: 0 } } } : {}),
      shake: {
        at: { out: 0.7, up: 0, ahead: 0.9, fingers: { x: -0.3, y: 0.5, z: 0.8 }, palm: { x: -1, y: 0, z: 0 } },
        to: { out: 0.9, up: -0.1, ahead: 0.9, fingers: { x: -0.1, y: 0.1, z: 1 }, palm: { x: -1, y: 0, z: 0 } }, count: 2,
      },
      pace: { ready: 0.6, set: 0.2, strike: 0.2, flare: 0.5, carry: 0.6, light: 0.8, clear: 0.4, shake: 0.5, withdraw: 0.5 },
    }),
  }));
}

function lighting(): MotionFixture {
  /** The sizes of the lighter that the thumb works with, metres. */
  const thumbed = { wheelDiameter: 0.009, buttonTravel: 0.003 } as const;
  /** The pad lies on the rim, halfway between the top of the wheel and its back, and turns with it. */
  const out: number = (thumbed.wheelDiameter / 2) * Math.SQRT1_2;
  const rim: IAutoMovieMotionFrameTarget = {
    type: "offset", of: siteOf("lighter", "wheel"), transform: at(out, 0, out, 90, { x: Math.SQRT1_2, y: 0, z: -Math.SQRT1_2 }),
  };
  return work({
      props: [inHand(
      "lighter", AutoMovieArchetypeLighter.create({ location: LOCATION, id: "lighter", model: "J26", ...thumbed }), "right", "grip", { wheel: 60, valve: 0 },
    )],
      play: act("strikeMatchAndSmokeCycle", {
      stage: "flickLighter", hand: "right", lighter: "lighter",
      flame: {
        type: "proportional", of: { type: "site", site: "mouth" }, axes: "heading", y: { metres: -0.01 }, z: { metres: 0.1 },
        facing: { y: UP, z: { x: 1, y: 0, z: 0 } },
      },
      shield: { outMetres: 0.08, fingers: UP, palm: { x: -1, y: 0, z: 0 } }, rim, roll: -60, valveMetres: thumbed.buttonTravel,
      pace: { raise: 0.7, roll: 0.15, press: 0.15, burn: 1, release: 0.2, withdraw: 0.6 },
    }),
  });
}

function cigarette() {
  return inHand("cigarette", AutoMovieArchetypeCigarette.create({
    location: LOCATION, id: "cigarette", length: 0.084, diameter: 0.0079, filter: 0.025, mass: 0.0009,
  }), "right", "grip");
}

function breathing(): MotionFixture {
  return work({
      props: [cigarette()],
      play: act("puffAndExhale", {
      hand: "right", cigarette: "cigarette",
      pace: { raise: 0.7, lower: 0.6, breathe: 2, withdraw: 0.5 },
    }),
  });
}

function ashes(): MotionFixture {
  return work({
      props: [bench(), cigarette(), loose(
      "tray", AutoMovieArchetypeAshtray.create({ location: LOCATION, id: "tray", model: "harris" }), at(-0.18, TOP, 0.5),
    )],
      play: act("tapAsh", {
      hand: "right", cigarette: "cigarette", ashtray: "tray", over: 0.04, taps: 2,
      // On the upper side, 2 cm past the fingers toward the lit end.
      struck: { type: "offset", of: siteOf("cigarette", "grip"), transform: at(0.02, 0.0039, 0) },
      pace: { reach: 0.6, tap: 0.12, lift: 0.15, withdraw: 0.6 },
    }),
  });
}
