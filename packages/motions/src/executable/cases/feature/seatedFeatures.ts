import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidSocket,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanSeatedTransitions as Seated } from "../../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { actingAt, actingDuring, actingEvent, actingOrder, actingRises } from "./actingCase";

const { at, fixture, siteOf } = socialActCase;

/**
 * Changes of support on a seat as high as the sitter's own knee pit: a rise, a
 * shift along the seat, a mount of a stool with footrests, an ankle laid on the
 * other knee, and a bouncing heel.
 */
export function seatedFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(["thighs", "armrests"] as const).map(rising),
    ...(["right", "left"] as const).map(shifting),
    mounting(),
    crossing(),
    bouncing(),
  ];
}

/** The seat bears until the asked instant and no longer, and the hips go up by most of a thigh. */
function rising(push: "thighs" | "armrests"): IMotionFeatureCase {
  const seconds = { seatOff: 0.9, standing: 2.15, seconds: 2.5 } as const;
  return seated(`seated-rise-${push}`, Seated.rise({ ...seconds, push }), [
    actingOrder("seatOff", "standing"),
    { type: "last", from: START, to: actingEvent("seatOff"), ...about(seconds.seatOff) },
    { type: "last", from: START, to: actingEvent("standing"), ...about(seconds.standing) },
    bears(true, actingAt("start")),
    bears(false, actingDuring("standing", "end")),
    { type: "travel", measure: "height", point: HIPS, from: actingEvent("seatOff"), to: actingEvent("standing"), minimum: 0.7, per: { measures: ["thigh"] } },
    // The body comes over its feet before they carry it alone.
    { type: "apart", a: { type: "mass" }, b: { type: "socket", socket: "ballLeft" }, on: "floor", maximum: 1, per: { measures: ["footLength"] }, during: actingAt("standing") },
    ...still("soleLeft", "soleRight"),
    { type: "end", base: "standing" },
  ], push === "armrests" ? "armchair" : "dining");
}

/** The seat lets go, the hips go along it by the asked length to the asked side, and it bears again. */
function shifting(side: "left" | "right"): IMotionFeatureCase {
  const by = 0.05;
  const slack: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
  return seated(`seated-shift-${side}`, Seated.shift({
    by, side, ...(side === "right" ? { seatOff: 0.16, seatContact: 0.71, seconds: 0.9 } : {}),
  }), [
    actingOrder("seatOff", "seatContact"),
    {
      type: "travel", point: HIPS, from: START, to: actingEvent("end"),
      along: { x: side === "left" ? 1 : -1, y: 0, z: 0 }, minimum: by - slack, maximum: by + slack,
    },
    bears(true, actingAt("start", "end")),
    bears(false, { type: "at", instants: [{ type: "share", from: actingEvent("seatOff"), to: actingEvent("seatContact"), share: 0.5 }] }),
    ...still("soleLeft", "soleRight"),
    { type: "end", base: "seated" },
  ]);
}

/** Up onto a stool, and then each foot off the floor onto its own half of the bar. */
function mounting(): IMotionFeatureCase {
  return {
    ...CAST,
    name: "seated-mount-stool",
    fitted(body) {
      const seat: number = 1.3 * kneePit(body);
      const width = 0.35;
      return {
        props: [fixture("chair", AutoMovieArchetypeSeat.create({
          location: here(), kind: "barStool", mass: 6, seatHeight: seat, seatWidth: width, footrestDrop: 0.95 * kneePit(body),
        }), at(0, 0, -body.heel - width / 2))],
        composition: AutoMovieMotionHumanChain.subject("a", here()).play({
          id: "act",
          ...Seated.sitCarried({ ...SITTING, seat: siteOf("chair", "seat"), footrests: true }),
        }),
      };
    },
    promises: [
      actingOrder("seatContact", "seated"),
      bears(true, actingDuring("seatContact", "end")),
      ...(["left", "right"] as const).flatMap((side): IMotionFeaturePromise[] => [
        { type: "contact", part: `${side}Foot`, with: "chair", open: false, during: actingAt("start") },
        { type: "contact", part: `${side}Foot`, with: "chair", open: true, during: actingAt("seated", "end") },
        actingRises(side === "left" ? "soleLeft" : "soleRight", "seatContact", "seated", { minimum: 0.05 }),
      ]),
      { type: "end", base: "seated" },
    ],
  };
}

/** The ankle lies over the other knee while it rests there, on top of it, and the foot goes back where it stood. */
function crossing(): IMotionFeatureCase {
  const hold = 1.5;
  const rests = actingDuring("ankleContact", "ankleRelease");
  const ankle = { type: "joint", bone: "rightFoot" } as const;
  const knee = { type: "joint", bone: "leftLowerLeg" } as const;
  return seated("seated-ankle-over-knee", Seated.crossAnkleOverKnee({
    side: "right", travel: 1.05, hold,
    knee: { type: "place", name: "segmentSkin", bone: "leftUpperLeg", child: "leftLowerLeg", inset: 0, outward: { x: 0, y: 0, z: 1 } },
  }), [
    actingOrder("ankleContact", "ankleRelease", "footDown"),
    { type: "last", from: actingEvent("ankleContact"), to: actingEvent("ankleRelease"), ...about(hold) },
    { type: "meet", a: ankle, b: knee, on: "floor", during: rests },
    // It bears on the thigh: neither sunk into it nor over it.
    { type: "past", point: ankle, of: knee, along: UP, during: rests, minimum: 0.4, maximum: 1.1, per: { measures: ["thighRadius", "shankRadius"] } },
    { type: "contact", part: "rightFoot", open: false, during: rests },
    bears(true, actingDuring("start", "end")),
    ...still("soleLeft"),
    { type: "travel", point: { type: "socket", socket: "soleRight" }, from: START, to: actingEvent("footDown"), maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE },
    { type: "end", base: "seated" },
  ]);
}

/** The heel goes up and down at its pace over a ball that stays down. */
function bouncing(): IMotionFeatureCase {
  const count = 4;
  const cadence = 3;
  return seated("seated-heel-bounce", Seated.seatedHeelBounce({ side: "left", count, cadence, amplitude: 15 }), [
    actingOrder("heelPeak", "heelDown"),
    { type: "last", from: START, to: actingEvent("heelDown"), ...about(count / cadence) },
    { type: "swings", point: { type: "socket", socket: "heelLeft" }, along: UP, count, during: actingDuring("start", "heelDown") },
    { type: "travel", measure: "height", point: { type: "socket", socket: "heelLeft" }, from: START, to: actingEvent("heelPeak"), minimum: 0.1, maximum: 0.35, per: { measures: ["footLength"] } },
    ...["heelPeak", "heelDown"].map((event): IMotionFeaturePromise => ({
      type: "travel", point: { type: "socket", socket: "ballLeft" }, from: START, to: actingEvent(event),
      maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    })),
    bears(true, actingDuring("start", "end")),
    ...still("soleRight"),
    { type: "end", base: "seated" },
  ]);
}

/** An act of somebody who sat down before it on a chair that fits them. */
function seated(
  name: string,
  play: IAutoMovieMotionHumanPlay,
  promises: readonly IMotionFeaturePromise[],
  kind: "dining" | "armchair" = "dining",
): IMotionFeatureCase {
  return {
    ...CAST, name, promises,
    fitted: (body) => {
      const { chain, props } = seatedFeatures.sat(body, kind);
      return { props, composition: chain.play({ id: "act", ...play }) };
    },
  };
}

export namespace seatedFeatures {
  /**
   * Somebody sits down on a chair as high as their knee pit, its front edge over their heels.
   *
   * @param body The sitter's lengths.
   * @param kind A dining chair, or an armchair for hands that need its arms.
   * @returns The track up to the seat, and the chair as the prop `chair`.
   */
  export function sat(
    body: IAutoMovieBodyMeasure,
    kind: "dining" | "armchair" = "dining",
  ): { chain: AutoMovieMotionHumanChainCore; props: IAutoMovieMotionPerformance.IProp[] } {
    const depth: number = 0.9 * body.thigh;
    return {
      props: [fixture("chair", AutoMovieArchetypeSeat.create({
        location: here(), kind, mass: kind === "dining" ? 5 : 15, seatHeight: kneePit(body), seatDepth: depth,
      }, 1), at(0, 0, -body.heel - depth / 2))],
      chain: AutoMovieMotionHumanChain.subject("a", here()).play({
        id: "sit", ...Seated.sit({ ...SITTING, seat: siteOf("chair", "seat") }),
      }),
    };
  }
}

/** The height of the under side of a bent knee over the floor, where a seat lets both feet stand. */
function kneePit(body: IAutoMovieBodyMeasure): number {
  return body.ankleHeight + body.shank - body.thighRadius;
}

/** Whether the seat of the chair bears. */
function bears(open: boolean, during: IMotionFeatureCase.Span): IMotionFeaturePromise {
  return { type: "contact", part: "seat", with: "chair", open, during };
}

/** Feet that are at the end where they stood. */
function still(...sockets: readonly AutoMovieHumanoidSocket[]): readonly IMotionFeaturePromise[] {
  return sockets.map((socket) => ({
    type: "travel", point: { type: "socket", socket }, from: START, to: actingEvent("end"),
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
  }));
}

/** A length of time to a frame of 24 a second. */
function about(seconds: number): IMotionFeaturePromise.IRange {
  return { minimum: seconds - 1 / 24, maximum: seconds + 1 / 24 };
}

const CAST = { location: here(), performers: [{ subject: "a", body: "m-average" }] } as const;

/** Seconds to go down, to lean forward over the feet, to settle and to stay. */
const SITTING = { descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.5 } as const;

const START: IMotionFeatureCase.IEvent = actingEvent("start");

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

const HIPS = { type: "joint", bone: "hips" } as const;
