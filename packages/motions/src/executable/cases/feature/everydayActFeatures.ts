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
import { satDown } from "../internal/satDown";
import { socialActCase } from "../internal/socialActCase";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";

const { at, fixture } = socialActCase;

/**
 * A quiet stand, a seat taken and a turn on it, a swipe over a screen, a line typed on a
 * keyboard, a body leant on a wall or a counter, and a patted table.
 */
export function everydayActFeatures(): readonly IMotionFeatureCase[] {
  return [
    standing(), sittingDown(), turningSeated(),
    ...(["right", "left"] as const).map(swiping),
    typing("standing"), typing("seated"), typing("standing", { key: 5, duration: 0.8 }),
    leaning("back"), leaning("forearm"),
    ...(["right", "left"] as const).map(patting),
  ];
}

/** Both feet bear where they are and the body stays over them for the asked seconds. */
function standing(): IMotionFeatureCase {
  const hold = 2;
  const all = actingDuring("start", "end");
  return {
    ...CAST,
    name: "everyday-stand",
    composition: AutoMovieMotionHumanChain.subject("a", here()).play({ id: "act", ...AutoMovieMotionHumanEveryday.stand({ hold }) }),
    promises: [
      { type: "last", from: actingEvent("start"), to: actingEvent("end"), minimum: hold - FRAME, maximum: hold + FRAME },
      ...(["left", "right"] as const).flatMap((side): readonly IMotionFeaturePromise[] => [
        { type: "contact", part: `${side}Foot`, kind: "plant", open: true, during: all },
        {
          type: "travel", point: { type: "socket", socket: sided("sole", side) }, from: actingEvent("start"), to: actingEvent("end"),
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        { type: "apart", on: "floor", a: { type: "mass" }, b: { type: "socket", socket: sided("sole", side) }, during: all, per: { measures: ["footLength"] }, maximum: 1 },
      ]),
      { type: "end", base: "standing" },
    ],
  };
}

/** The hips go down onto the chair, which bears from the contact on, and the feet stay. */
function sittingDown(): IMotionFeatureCase {
  const seconds = { descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.5 } as const;
  return {
    ...CAST,
    name: "everyday-sit",
    fitted: (body) => ({
      props: satDown(body).props,
      composition: AutoMovieMotionHumanChain.subject("a", here()).play({
        id: "act", ...AutoMovieMotionHumanEveryday.sit({ ...seconds, seat: { type: "site", entity: "chair", site: "seat" } }),
      }),
    }),
    promises: [
      actingOrder("seatContact", "seated"),
      { type: "contact", part: "seat", with: "chair", open: false, during: actingAt("start") },
      { type: "contact", part: "seat", with: "chair", open: true, during: actingDuring("seatContact", "end") },
      {
        type: "travel", measure: "height", point: { type: "joint", bone: "hips" }, from: actingEvent("start"), to: actingEvent("seated"),
        per: { measures: ["thigh"] }, maximum: -0.7,
      },
      ...FEET_STAY,
      { type: "end", base: "seated" },
    ],
  };
}

/** On a chair the chest turns and the head tilts and looks by what is asked, together there and together back. */
function turningSeated(): IMotionFeatureCase {
  const pace = { rise: 0.5, hold: 0.8, fall: 0.6 } as const;
  const target: IAutoMovieVector3 = { x: 1.2, y: 1.2, z: 2 };
  const settled = actingAt("settled");
  /** The right shoulder ahead of the left one, which a turn to the left brings. */
  const turned = (event: string, range: IMotionFeaturePromise.IRange): IMotionFeaturePromise => ({
    type: "past", as: "share", point: { type: "region", region: "shoulderRight" }, of: { type: "region", region: "shoulderLeft" },
    along: { x: 0, y: 0, z: 1 }, during: actingAt(event), ...range,
  });
  return {
    ...CAST,
    name: "everyday-seated-hold",
    fitted(body) {
      const { chain, props } = satDown(body);
      return {
        props,
        composition: chain.play({
          id: "act", ...AutoMovieMotionHumanEveryday.seatedHold({ ...pace, yaw: 20, tilt: 12, gaze: { type: "world", transform: at(target.x, target.y, target.z) } }),
        }),
      };
    },
    promises: [
      actingOrder("settled", "relax"),
      { type: "last", from: actingEvent("settled"), to: actingEvent("relax"), minimum: pace.hold - FRAME, maximum: pace.hold + FRAME },
      // The sine of 20 degrees, within 5 degrees.
      turned("settled", { minimum: 0.25, maximum: 0.43 }),
      turned("end", { minimum: -0.05, maximum: 0.05 }),
      ...(["leftEye", "rightEye"] as const).map((bone): IMotionFeaturePromise => ({
        type: "aim", bone, at: { type: "world", point: target }, during: settled, maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
      })),
      {
        type: "past", as: "share", point: { type: "region", region: "crown" }, of: { type: "region", region: "chin" },
        along: { x: 1, y: 0, z: 0 }, during: settled, minimum: 0.05,
      },
      { type: "contact", part: "seat", with: "chair", open: true, during: actingDuring("start", "end") },
      { type: "travel", point: { type: "joint", bone: "hips" }, from: actingEvent("start"), to: actingEvent("settled"), maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE },
      ...FEET_STAY,
      { type: "end", base: "seated" },
    ],
  };
}

/** The flat palm comes down on its place as often as asked and never goes through it. */
function patting(hand: AutoMovieHumanSide): IMotionFeatureCase {
  const count = 3;
  const clear = 0.08;
  const spot: IAutoMovieVector3 = { x: hand === "right" ? -0.2 : 0.2, y: 0.9, z: 0.35 };
  const palm = { type: "region", region: sided("palm", hand) } as const;
  const on = { type: "world", point: spot } as const;
  return {
    ...CAST,
    name: `everyday-pat-${hand}`,
    composition: AutoMovieMotionHumanChain.subject("a", here()).play({
      id: "act",
      ...AutoMovieMotionHumanEveryday.patSurface({
        hand, count, cycleSeconds: 0.5, hold: 0.3,
        above: { type: "world", transform: at(spot.x, spot.y + clear, spot.z) }, target: { type: "world", transform: at(spot.x, spot.y, spot.z) },
      }),
    }),
    promises: [
      { type: "touches", a: palm, b: on, count, during: actingDuring("start", "end") },
      { type: "last", from: actingEvent("ready"), to: actingEvent("rest"), minimum: 0.5 * (count - 1) },
      { type: "past", point: palm, of: on, along: { x: 0, y: 1, z: 0 }, during: actingDuring("ready", "rest"), minimum: -AutoMovieGeometryFilmToleranceOperations.FILM_SITE },
      ...FEET_STAY,
      { type: "end", base: "standing" },
    ],
  };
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
 * no deeper than a key goes, the keyboard at the height of the bent elbow. A pause puts its
 * seconds between two of them.
 */
function typing(base: "standing" | "seated", pauseAfter?: { key: number; duration: number }): IMotionFeatureCase {
  return {
    ...CAST,
    name: `everyday-type-${pauseAfter === undefined ? base : "pause"}`,
    fitted(body) {
      const play = {
        id: "act",
        ...AutoMovieMotionHumanEveryday.typeText({
          keyboard: "keyboard", text: LINE.map(([key]) => key).join(""), ...(pauseAfter === undefined ? {} : { pauseAfter }),
        }),
      };
      const reach: number = body.forearm + body.hand / 2;
      if (base === "standing")
        return {
          props: [keyboard({ x: 0, y: body.shoulderHeight - body.upperArm, z: reach })],
          composition: AutoMovieMotionHumanChain.subject("a", here()).play(play),
        };
      const { chain, props } = satDown(body);
      // The hips stand a thigh behind the ankles, and the shoulders as high over them as in a stand.
      const hips: number = body.ankleHeight + body.shank;
      return {
        props: [...props, keyboard({ x: 0, y: hips + body.shoulderHeight - body.hipHeight - body.upperArm, z: reach - body.thigh })],
        composition: chain.play(play),
      };
    },
    promises: [
      { type: "order", instants: LINE.map((_, i) => actingEvent(press(i))) },
      ...(pauseAfter === undefined ? [] : [{
        type: "last" as const, from: actingEvent(press(pauseAfter.key - 1)), to: actingEvent(press(pauseAfter.key)), minimum: pauseAfter.duration,
      }]),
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

/** Both soles end where they stood. */
const FEET_STAY: readonly IMotionFeaturePromise[] = (["soleLeft", "soleRight"] as const).map((socket) => ({
  type: "travel", point: { type: "socket", socket }, from: actingEvent("start"), to: actingEvent("end"),
  maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
}));

const CAST = { location: here(), performers: [{ subject: "a", body: "m-average" }] } as const;
