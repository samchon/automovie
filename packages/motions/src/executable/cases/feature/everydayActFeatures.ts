import { AutoMovieArchetypeDesktopKeyboard, type AutoMovieArchetypeKeyboard } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { fixedSites } from "../internal/fixedSites";
import { socialActCase } from "../internal/socialActCase";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import { seatedFeatures } from "./seatedFeatures";

const { at, fixture } = socialActCase;

/** A swipe over a screen, a line typed on a keyboard, and a body leant on a wall or a counter. */
export function everydayActFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(["right", "left"] as const).map(swiping),
    typing("standing"), typing("seated"),
    leaning("back"), leaning("forearm"),
  ];
}

/** The index pad meets the glass where the swipe starts, stays on it to where it ends, and the hand goes home. */
function swiping(hand: AutoMovieHumanSide): IMotionFeatureCase {
  const pad = { type: "region", region: sided("indexPad", hand) } as const;
  const on = actingDuring("touchIn", "touchOut");
  const seconds = { approach: 0.5, duration: 0.4, withdraw: 0.5 } as const;
  return {
    ...CAST,
    name: `everyday-swipe-${hand}`,
    fitted: (body) => ({
      props: [screen({
        x: (hand === "right" ? -1 : 1) * body.shoulderHalfWidth, y: body.chestHeight, z: 0.7 * (body.upperArm + body.forearm),
      })],
      composition: AutoMovieMotionHumanChain.subject("a", here()).play({
        id: "act",
        ...AutoMovieMotionHumanEveryday.swipeTouchscreen({
          ...seconds, hand, prop: "screen", screen: "glass", from: STROKE / GLASS.width, to: -STROKE / GLASS.width,
        }),
      }),
    }),
    promises: [
      actingOrder("touchIn", "touchOut", "withdrawn"),
      { type: "last", from: actingEvent("touchIn"), to: actingEvent("touchOut"), minimum: seconds.duration - FRAME, maximum: seconds.duration + FRAME },
      { type: "meet", a: pad, b: { type: "site", prop: "screen", site: "from" }, during: actingAt("touchIn") },
      { type: "meet", a: pad, b: { type: "site", prop: "screen", site: "to" }, during: actingAt("touchOut") },
      { type: "meet", a: pad, b: { type: "site", prop: "screen", site: "glass" }, on: "surface", during: on },
      {
        type: "travel", point: { type: "region", region: sided("palm", hand) }, from: actingEvent("start"), to: actingEvent("withdrawn"),
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      },
      { type: "end", base: "standing" },
    ],
  };
}

/**
 * Every letter is struck by the finger that owns it in touch typing, on its own key and
 * no deeper than a key goes, the keyboard at the height of the bent elbow.
 */
function typing(base: "standing" | "seated"): IMotionFeatureCase {
  return {
    ...CAST,
    name: `everyday-type-${base}`,
    fitted(body) {
      const play = { id: "act", ...AutoMovieMotionHumanEveryday.typeText({ keyboard: "keyboard", text: LINE.map(([key]) => key).join("") }) };
      const reach: number = body.forearm + body.hand / 2;
      if (base === "standing")
        return {
          props: [keyboard({ x: 0, y: body.shoulderHeight - body.upperArm, z: reach })],
          composition: AutoMovieMotionHumanChain.subject("a", here()).play(play),
        };
      const { chain, props } = seatedFeatures.sat(body);
      // The hips stand a thigh behind the ankles, and the shoulders as high over them as in a stand.
      const hips: number = body.ankleHeight + body.shank;
      return {
        props: [...props, keyboard({ x: 0, y: hips + body.shoulderHeight - body.hipHeight - body.upperArm, z: reach - body.thigh })],
        composition: chain.play(play),
      };
    },
    promises: [
      { type: "order", instants: LINE.map((_, i) => actingEvent(press(i))) },
      ...LINE.flatMap(([key, tip], i): IMotionFeaturePromise[] => {
        const cap = { type: "site", prop: "keyboard", site: key } as const;
        const during = actingAt(press(i));
        return [
          { type: "meet", a: { type: "region", region: tip }, b: cap, on: "floor", during },
          { type: "past", point: { type: "region", region: tip }, of: cap, along: { x: 0, y: -1, z: 0 }, during, ...DIP },
        ];
      }),
      { type: "end", base },
    ],
  };
}

/** The part bears for the asked seconds over feet that stay, and the body then stands up as before. */
function leaning(on: "back" | "forearm"): IMotionFeatureCase {
  const hold = 1.2;
  const borne = actingDuring("contact", "release");
  const way: number = on === "back" ? -1 : 1;
  const part = on === "back" ? "back" : "leftLowerArm";
  return {
    ...CAST,
    name: `everyday-lean-${on}`,
    fitted: (body) => ({
      composition: AutoMovieMotionHumanChain.subject("a", here()).play({
        id: "act",
        ...AutoMovieMotionHumanEveryday.leanOn({
          effector: on === "back" ? { type: "back" } : { type: "forearm", side: "left" },
          target: { type: "world", transform: on === "back"
            ? at(0, body.chestHeight, -body.heel - body.chestDepth, 90, { x: 1, y: 0, z: 0 })
            : at(body.shoulderHalfWidth, body.shoulderHeight - body.upperArm, body.chestDepth + body.forearm / 2) },
          angle: 10, approach: 0.8, hold, recovery: 0.8,
        }),
      }),
    }),
    promises: [
      actingOrder("contact", "release"),
      { type: "last", from: actingEvent("contact"), to: actingEvent("release"), minimum: hold - FRAME, maximum: hold + FRAME },
      { type: "contact", part, open: false, during: actingAt("start") },
      { type: "contact", part, open: true, during: borne },
      // The neck goes over the hips toward the support.
      { type: "past", as: "share", point: { type: "joint", bone: "neck" }, of: { type: "joint", bone: "hips" }, along: { x: 0, y: 0, z: way }, during: borne, minimum: 0.05 },
      ...(["soleLeft", "soleRight"] as const).map((socket): IMotionFeaturePromise => ({
        type: "travel", point: { type: "socket", socket }, from: actingEvent("start"), to: actingEvent("end"),
        maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      })),
      { type: "travel", point: { type: "region", region: "sternum" }, from: actingEvent("start"), to: actingEvent("end"), maximum: 0.01 },
      { type: "end", base: "standing" },
    ],
  };
}

/** A sheet of glass that leans back from who stands before it, with the two ends of a swipe on it. */
function screen(place: IAutoMovieVector3): IAutoMovieMotionPerformance.IProp {
  const tilt: number = Math.PI / 12;
  const out: IAutoMovieVector3 = { x: 0, y: Math.sin(tilt), z: -Math.cos(tilt) };
  const along: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  return fixedSites("screen", place, [
    toolCaseContact("glass", "surface", ORIGIN, out, along, GLASS),
    toolCaseContact("from", "surface", AutoMovieGeometryVector3.scale(along, STROKE), out, along),
    toolCaseContact("to", "surface", AutoMovieGeometryVector3.scale(along, -STROKE), out, along),
  ]);
}

/** A desktop keyboard whose near edge is toward the typist. */
function keyboard({ x, y, z }: IAutoMovieVector3): IAutoMovieMotionPerformance.IProp {
  return fixture("keyboard", AutoMovieArchetypeDesktopKeyboard.create({
    location: here(), id: "keyboard", model: "touchId", margin: 0.008,
  }), at(x, y, z, 180));
}

/** The event of a key by its place in the line. */
function press(index: number): string {
  return `press${index + 1}`;
}

/** Each key of the line with the fingertip that owns it (Feit, Weir and Oulasvirta, CHI 2016, touch typing). */
const LINE: readonly (readonly [AutoMovieArchetypeKeyboard.Key, AutoMovieHumanoidRegion])[] = [
  ["h", "indexTipRight"], ["e", "middleTipLeft"], ["l", "ringTipRight"], ["l", "ringTipRight"], ["o", "ringTipRight"],
  [" ", "thumbTipRight"],
  ["w", "ringTipLeft"], ["o", "ringTipRight"], ["r", "indexTipLeft"], ["l", "ringTipRight"], ["d", "middleTipLeft"],
];

/**
 * Metres a key goes down: 2 to 4 mm, the preferred full travel of DIN EN ISO 9241-410:2012,
 * read to the refinement of a film.
 */
const DIP: IMotionFeaturePromise.IRange = { minimum: 0.002, maximum: 0.004 + AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT };

/** Metres of the glass. */
const GLASS = { width: 0.18, depth: 0.12 } as const;

/** Metres from the middle of the glass to each end of the swipe. */
const STROKE: number = 0.04;

const FRAME: number = 1 / 24;

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

const CAST = { location: here(), performers: [{ subject: "a", body: "m-average" }] } as const;
