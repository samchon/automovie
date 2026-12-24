import { AutoMovieArchetypeEarbuds, AutoMovieArchetypeHeadphones, AutoMovieArchetypePhone } from "@automovie/archetypes";
import type {
  AutoMovieHumanoidRegion,
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanTech as Tech } from "../../../templates/everyday/tasks/AutoMovieMotionHumanTech";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingBends, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, BENCH, goesTo, gripsOn, owns, region, siteAt, TOP, touches, UP, workCase } from "./workCase";

const { at, inHand, loose, siteOf, world } = socialActCase;

/** Calls at the ear, earbuds out of their case and into it, and headphones on, around the neck, off and off one ear. */
export function techFeatures(): readonly IMotionFeatureCase[] {
  return [...calls(), ...earbuds(), ...headphones()];
}

/** Answer and hang up standing, call while walking, and hold the phone with the shoulder. */
function calls(): readonly IMotionFeatureCase[] {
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
  const listens = (from: string, to: string): readonly IMotionFeaturePromise[] => [
    { type: "meet", a: siteAt("phone", "earpiece"), b: region("earRight"), during: actingDuring(from, to) },
  ];
  const answered = Tech.phoneCallToEar({
    ...shared, along: Tech.ALONG.mouth, answer: tap, hangUp: tap, body: { angles: { head: [0, 5, 0] } },
    stretches: [{ type: "talk", name: "hello", seconds: 1.2 }, { type: "talk", name: "listen", seconds: 1.6, nods: { count: 2, degrees: 6 } }],
  });
  const order = actingOrder("viewed", "answered", "hello", "listen", "lowered", "viewedAgain", "hungUp");
  return [
    workCase({
      name: "tech-phone-call",
      props: [phone],
      play: answered,
      promises: [
        order, ...listens("hello", "lowered"),
        // The microphone lies ahead of the ear and under it, by the mouth.
        { type: "past", point: siteAt("phone", "microphone"), of: siteAt("phone", "earpiece"), along: AHEAD, minimum: 0.05, during: actingAt("hello") },
        { type: "past", point: siteAt("phone", "earpiece"), of: siteAt("phone", "microphone"), along: UP, minimum: 0.05, during: actingAt("hello") },
        ...["answered", "hungUp"].map((instant): IMotionFeaturePromise => ({
          type: "apart", a: region("thumbPadRight"), b: siteAt("phone", "screen"), maximum: 0.025, during: actingAt(instant),
        })),
        actingBends("head", "abduction", "hello", 5),
        {
          type: "bend", bone: "head", axis: "flexion", minimum: 4,
          since: actingEvent("listen"),
          during: { type: "at", instants: [{ type: "share", from: actingEvent("listen"), to: actingEvent("lowered"), share: 0.25 }] },
        },
        owns("phone", actingAt("end")),
      ],
    }),
    {
      name: "tech-phone-call-walking",
      location: LOCATION,
      performers: [{ subject: "a", body: "m-average" }],
      props: [phone],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({ id: "walk", location: LOCATION, ...AutoMovieMotionHumanGait.walk({ to: { x: 0, y: 0, z: 9 } }) })
        .over({ id: "act", location: LOCATION, ...Tech.phoneCallToEar({
          ...shared,
          // Ahead of the chest that walks.
          view: {
            type: "proportional", of: { type: "root" }, axes: "heading",
            x: { metres: -0.08 }, y: { from: { type: "site", site: "sternum" } }, z: { from: { type: "site", site: "sternum" }, metres: 0.25 },
            facing: { y: { x: 0, y: 0.5, z: -0.87 }, z: { x: 0, y: -0.87, z: -0.5 } },
          },
          along: Tech.ALONG.mouth, stretches: [{ type: "talk", name: "hello", seconds: 2 }],
        }) }),
      promises: [
        actingOrder("viewed", "hello", "lowered"), ...listens("hello", "lowered"),
        { type: "travel", point: { type: "root" }, from: actingEvent("hello"), to: actingEvent("lowered"), along: AHEAD, minimum: 1.5 },
      ],
    },
    workCase({
      name: "tech-phone-cradle",
      props: [phone],
      play: Tech.phoneCallToEar({
        ...shared, along: Tech.ALONG.shoulder,
        stretches: [
          { type: "talk", name: "hello", seconds: 0.8 },
          { type: "cradle", name: "cradle", settle: 0.4, seconds: 1.8, hand: 0.5, press: { angles: { head: [0, 18, 0], rightShoulder: [0, 14, 0] } } },
          { type: "talk", name: "again", seconds: 0.8 },
        ],
      }),
      promises: [
        actingOrder("hello", "cradlePressed", "cradle", "cradleTaken", "again", "lowered"), ...listens("hello", "lowered"),
        touches("right", "phone", true, actingDuring("hello", "cradlePressed")),
        touches("right", "phone", false, {
          type: "at", instants: [{ type: "share", from: actingEvent("cradle"), to: actingEvent("cradleTaken"), share: 0.5 }],
        }),
        touches("right", "phone", true, actingDuring("again", "end")),
        actingBends("head", "abduction", "cradle", 18), actingBends("rightShoulder", "abduction", "cradle", 14),
      ],
    }),
  ];
}

/** Flick the case open in the left hand, seat both buds with the right one, and put them back. */
function earbuds(): readonly IMotionFeatureCase[] {
  const { earbud, chargingCase } = AutoMovieArchetypeEarbuds.REFERENCE;
  const box: IAutoMovieMotionPerformance.IProp = inHand("case", AutoMovieArchetypeEarbuds.create({
    location: LOCATION, id: "case", kind: "chargingCase", ...chargingCase,
  }), "left", "caseGrip");
  const bud = (side: AutoMovieHumanSide): IAutoMovieMotionPerformance.IProp => ({
    ...loose(side, AutoMovieArchetypeEarbuds.create({ location: LOCATION, id: side, kind: "earbud", side, ...earbud }), at(0, 0, 0)),
    // The stem stands on the floor of its pocket, 29.25 mm under the mouth.
    mounted: { prop: "case", point: `${side}Slot`, offset: at(0, -0.02925, 0) },
  });
  const down = { before: { x: 0, y: -0.6, z: 0.8 }, seated: { x: 0, y: -0.95, z: 0.3 } } as const;
  // The +Z of a right tip runs up its stem.
  const up = { before: { x: 0, y: 0.6, z: -0.8 }, seated: { x: 0, y: 0.95, z: -0.3 } } as const;
  const play = (action: "on" | "off") => Tech.earbudsAndHeadphones({
    kind: "earbuds", action, hand: "right",
    lid: { case: "case", hinge: "lid", pad: "lidPad", degrees: 100, reach: 0.4, flick: 0.2 },
    buds: [
      { name: "right", prop: "right", grip: "stemGrip", ear: "right", slot: "rightSlot", attitude: up },
      { name: "left", prop: "left", grip: "stemGrip", ear: "left", slot: "leftSlot", attitude: down },
    ],
    setback: 0.03, reach: 0.6, carry: 0.6, twist: 0.35, withdraw: 0.5,
  });
  const order = actingOrder("lidHeld", "lidOpen", "rightTaken", "rightSeated", "leftTaken", "leftSeated", "lidShut");
  const lid: readonly IMotionFeaturePromise[] = [
    goesTo("case", "lidPad", "lidHeld", "lidOpen", UP, 0.01), goesTo("case", "lidPad", "leftSeated", "lidShut", { x: 0, y: -1, z: 0 }, 0.01),
    { type: "meet", a: region("thumbPadLeft"), b: siteAt("case", "lidPad"), during: actingAt("lidHeld", "lidOpen"), within: 0.01 },
  ];
  const seated = (side: AutoMovieHumanSide, during: IMotionFeatureCase.Span): IMotionFeaturePromise =>
    ({ type: "meet", a: siteAt(side, "earWear"), b: region(ear(side)), during });
  return [
    workCase({
      name: "tech-earbuds-on",
      props: [box, bud("right"), bud("left")],
      play: play("on"),
      promises: [
        order, ...lid, seated("right", actingDuring("rightSeated", "end")), seated("left", actingDuring("leftSeated", "end")),
        gripsOn("right", "right", "stemGrip", "rightTaken", "rightSeated"), gripsOn("right", "left", "stemGrip", "leftTaken", "leftSeated"),
        owns("right", actingAt("end")), owns("left", actingAt("end")),
      ],
    }),
    workCase({
      name: "tech-earbuds-off",
      props: [box, bud("right"), bud("left")],
      before: [play("on")],
      play: play("off"),
      promises: [
        order, ...lid, seated("right", actingAt("start")), seated("left", actingAt("start")),
        // A bud stands at most the depth of its pocket under the mouth.
        ...(["right", "left"] as const).map((side): IMotionFeaturePromise => ({
          type: "apart", a: siteAt(side, "stemGrip"), b: siteAt("case", `${side}Slot`), during: actingAt("end"), maximum: 0.03,
        })),
        touches("right", "left", false, actingAt("end")),
      ],
    }),
  ];
}

/** Put headphones on from a bench, slip them around the neck, take them off and free one ear. */
function headphones(): readonly IMotionFeatureCase[] {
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
  const on = Tech.earbudsAndHeadphones({ ...shared, action: "on", way: [over(0.18, 0.1), over(0, 0.06)], seat: over(0, 0) });
  const ears = (during: IMotionFeatureCase.Span, range: { minimum?: number; maximum?: number }): readonly IMotionFeaturePromise[] =>
    (["left", "right"] as const).map((side) => ({
      type: "apart", a: siteAt("headphones", `${side}EarSeat`), b: region(ear(side)), during, ...range,
    }));
  const both = (open: boolean, during: IMotionFeatureCase.Span): readonly IMotionFeaturePromise[] =>
    (["left", "right"] as const).map((side) => touches(side, "headphones", open, during));
  const order = actingOrder("cupsHeld", "seated");
  return [
    workCase({
      name: "tech-headphones-on",
      props: [BENCH, pair],
      play: on,
      promises: [
        order, gripsOn("left", "headphones", "leftCup", "cupsHeld", "seated"), gripsOn("right", "headphones", "rightCup", "cupsHeld", "seated"),
        ...ears(actingDuring("seated", "end"), { maximum: 0.03 }), ...both(false, actingAt("end")), owns("headphones", actingAt("end")),
      ],
    }),
    workCase({
      name: "tech-headphones-around-neck",
      props: [BENCH, pair],
      before: [on],
      play: Tech.earbudsAndHeadphones({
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
      promises: [
        order, ...ears(actingAt("start"), { maximum: 0.03 }), ...ears(actingDuring("seated", "end"), { minimum: 0.08 }),
        { type: "apart", a: siteAt("headphones", "neckWear"), b: region("nape"), during: actingDuring("seated", "end"), maximum: 0.08 },
        ...both(false, actingAt("end")), owns("headphones", actingAt("end")),
      ],
    }),
    workCase({
      name: "tech-headphones-off",
      props: [BENCH, pair],
      before: [on],
      play: Tech.earbudsAndHeadphones({
        ...shared, action: "off", way: [over(0, 0.06), over(0.18, 0.1)], seat: { type: "world", transform: desk },
      }),
      promises: [
        order, ...ears(actingAt("start"), { maximum: 0.03 }),
        { type: "travel", point: siteAt("headphones", "headWear"), from: actingEvent("start"), to: actingEvent("end"), measure: "height", maximum: -0.4 },
        ...both(false, actingAt("end")),
      ],
    }),
    workCase({
      name: "tech-headphones-one-ear",
      props: [BENCH, pair],
      before: [on],
      play: Tech.earbudsAndHeadphones({
        kind: "overEar", action: "oneEar", prop: "headphones", ear: "right",
        // Stated as those of a pair with other names are.
        parts: { cups: { left: "leftCup", right: "rightCup" }, head: "headWear" },
        // The right side of the band goes back.
        seat: over(0, 0, { x: 0.94, y: 0, z: 0.34 }), reach: 0.7, slip: 0.4, withdraw: 0.5,
      }),
      promises: [
        order, ...ears(actingAt("start"), { maximum: 0.03 }), goesTo("headphones", "rightCup", "cupsHeld", "seated", { x: 0, y: 0, z: -1 }, 0.02),
        gripsOn("right", "headphones", "rightCup", "cupsHeld", "seated"), touches("left", "headphones", false, actingDuring("start", "end")),
        owns("headphones", actingAt("end")),
      ],
    }),
  ];
}

function ear(side: AutoMovieHumanSide): AutoMovieHumanoidRegion {
  return side === "left" ? "earLeft" : "earRight";
}

const LOCATION = here();
