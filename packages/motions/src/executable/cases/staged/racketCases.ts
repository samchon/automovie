import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import { AutoMovieArchetypeRacket, AutoMovieArchetypeShuttlecock } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { v } from "../../../internal/statement/v";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { ballAct } from "./ballAct";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { hitAct } from "./hitAct";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { metBy } from "./metBy";
import { strideWay } from "./strideWay";

/**
 * Strokes with a racket, a bat and a paddle by either hand. The ball waits in the air where it is
 * met, and the server tosses it there.
 *
 * Every number is stated for the right hand and mirrored for the left one. Those of the body grow with whoever acts.
 */
export function racketCases(): readonly IStagedCase[] {
  return [
    ...(Object.keys(STROKES) as readonly (keyof typeof STROKES)[]).flatMap((kind) => SIDES.map((side) => stroke(`sport-racket-${kind}${side === "left" ? "-left" : ""}`, STROKES[kind], side))),
    stroke("sport-forehand", { ...STROKES.tennisForehand, step: null, speed: 8.9 }, "right"),
  ];
}

/** One stroke of the right hand. */
interface IStroke {
  readonly racket: keyof typeof RACKETS;

  /** Where the ball is met, the way it goes, and how fast. */
  readonly meets: IAutoMovieVector3;
  readonly toward: IAutoMovieVector3;
  readonly speed: number;

  /** Where the middle of the face is at the turning point and at the end. */
  readonly back: IAutoMovieVector3;
  readonly through: IAutoMovieVector3;

  /** Where the face looks and where the head of the racket points at the turning point, at the contact and at the end. */
  readonly faces: hitAct.IThrice<IAutoMovieVector3>;
  readonly heads: hitAct.IThrice<IAutoMovieVector3>;
  readonly chest: hitAct.IThrice<number>;

  /** Whether the strings behind the palm are left alone, and the back of the hand leads. */
  readonly backhand?: boolean;

  /** The foot that goes ahead, how far, and by how much the hips sink. `null`, both feet stay. */
  readonly step: { readonly own: boolean; readonly x?: number; readonly z: number; readonly sinks: number } | null;

  /** Seconds from the turning point to the contact. */
  readonly delivery: number;

  /** Whether the other hand tosses the ball before. */
  readonly serves?: boolean;
  readonly shows: (side: AutoMovieBodySide) => readonly IAutoMovieStagingStatement[];
}

const [FACE, GRIP] = [onPart("racket", "face"), onPart("racket", "grip")];
const sideward = (side: AutoMovieBodySide): IAutoMovieVector3 => v(outOf(side), 0, 0);

/** The racket drops behind the back, meets the ball over the head and ends low across the body. */
const overhead: IStroke["shows"] = (side) => [
  seen.past(FACE, GRIP, AXES.up, "hit/turn", { most: -0.2 }), seen.past(GRIP, "crown", AXES.up, "hit/contact", { least: limbs.metre(0.05) }), seen.past(FACE, GRIP, AXES.up, "hit/contact", { least: 0.3 }),
  seen.past("sternum", GRIP, sideward(side), "hit/finish", { least: limbs.metre(0.05) }), seen.past("sternum", GRIP, AXES.up, "hit/finish", { least: limbs.metre(0.05) }),
];

/** The ball is met beside the body and before it, and the racket comes up across the body. */
const beside: IStroke["shows"] = (side) => [
  seen.past(FACE, `${side}UpperLeg`, sideward(side), "hit/contact", { least: limbs.metre(0.3) }), seen.past(FACE, `${side}UpperLeg`, AXES.ahead, "hit/contact", { least: limbs.metre(0.1) }), seen.past(FACE, "sternum", AXES.up, "hit/contact", { most: 0 }),
  seen.moved(FACE, "hit/contact", "hit/finish", { least: limbs.metre(0.3) }, AXES.up), seen.past("sternum", GRIP, sideward(side), "hit/finish", { least: limbs.metre(-0.1) }),
];

/** One foot stands ahead of the other one as the ball is met. */
const stepped = (own: boolean, least: number): IStroke["shows"] => (side) => {
  const other: AutoMovieBodySide = otherOf(side);
  return [seen.past(`${own ? side : other}Sole`, `${own ? other : side}Sole`, AXES.ahead, "hit/contact", { least })];
};

const together = (...shows: readonly IStroke["shows"][]): IStroke["shows"] => (side) => shows.flatMap((show) => show(side));

const STROKES = {
  tennisServe: {
    racket: "tennis", meets: v(-0.22, 2.3, 0.42), toward: v(0, -0.1, 1), speed: 16, back: v(-0.12, 1.25, -0.35), through: v(0.3, 0.8, 0.5),
    faces: [v(0, 0, 1), v(0, -0.1, 1), v(-0.6, -0.4, -0.7)], heads: [v(0.1, -0.95, -0.2), v(0, 0.95, 0.3), v(0.4, -0.7, 0.5)], chest: [-45, 10, 35], step: null, delivery: 0.28, serves: true, shows: overhead,
  },
  badmintonClear: {
    racket: "badminton", meets: v(-0.22, 2.32, 0.34), toward: v(0, 0.35, 0.94), speed: 14, back: v(-0.12, 1.2, -0.36), through: v(0.3, 0.8, 0.5),
    faces: [v(0, 0, 1), v(0, 0.35, 0.94), v(-0.6, -0.4, -0.7)], heads: [v(0.1, -0.95, -0.2), v(0, 0.95, -0.2), v(0.4, -0.7, 0.5)], chest: [-45, 10, 35], step: null, delivery: 0.26, shows: overhead,
  },
  tennisForehand: {
    racket: "tennis", meets: v(-0.72, 0.98, 0.5), toward: v(0, 0.12, 1), speed: 12, back: v(-0.5, 1, -0.5), through: v(0.55, 1.6, 0.35),
    faces: [v(0.2, -0.5, 0.8), v(0, 0, 1), v(-0.7, -0.2, -0.6)], heads: [v(-0.2, 0.4, -0.9), v(-1, -0.1, 0.2), v(0.6, 0.6, -0.5)], chest: [-55, 5, 45], step: { own: false, z: 0.35, sinks: 0.07 }, delivery: 0.25,
    shows: together(beside, stepped(false, 0.2)),
  },
  tennisBackhand: {
    racket: "tennis", meets: v(0.6, 1.05, 0.62), toward: v(0, 0.12, 1), speed: 11, back: v(0.4, 1.12, -0.4), through: v(-0.7, 1.4, 0.65), backhand: true,
    faces: [v(-0.6, 0.2, -0.7), v(0, 0, -1), v(0.3, 0, -1)], heads: [v(0.3, 0.2, -0.93), v(1, -0.1, 0.2), v(-0.9, 0.35, 0.2)], chest: [70, 40, 0], step: { own: true, z: 0.35, sinks: 0.07 }, delivery: 0.26,
    shows: together((side) => [
      seen.past("sternum", FACE, sideward(side), "hit/contact", { least: limbs.metre(0.3) }), seen.past(FACE, "sternum", AXES.ahead, "hit/contact", { least: limbs.metre(0.2) }), seen.past(FACE, "sternum", sideward(side), "hit/finish", { least: limbs.metre(0.2) }),
      // The back of the hand leads.
      seen.past(`${side}Hand`, `${side}Palm`, AXES.ahead, "hit/contact", { least: limbs.arm(0.009) }),
    ], stepped(true, 0.2)),
  },
  tennisVolley: {
    racket: "tennis", meets: v(-0.38, 1.42, 0.78), toward: v(0, -0.08, 1), speed: 7, back: v(-0.42, 1.5, 0.48), through: v(-0.34, 1.32, 0.86),
    faces: [v(0, 0.1, 1), v(0, 0.05, 1), v(0, 0.1, 1)], heads: [v(-0.3, 0.9, 0.1), v(-0.35, 0.85, 0.35), v(-0.35, 0.8, 0.45)], chest: [-20, 0, 5], step: { own: false, z: 0.3, sinks: 0.07 }, delivery: 0.16,
    shows: together(() => [seen.past(FACE, GRIP, AXES.up, "hit/contact", { least: 0.1 }), seen.past(FACE, "sternum", AXES.ahead, "hit/contact", { least: limbs.metre(0.3) }), seen.moved(GRIP, "hit/turn", "hit/finish", { least: limbs.metre(0.1), most: limbs.metre(0.5) })], stepped(false, 0.2)),
  },
  badmintonLunge: {
    racket: "badminton", meets: v(-0.25, 0.75, 1.4), toward: v(0, 0.88, 0.47), speed: 7, back: v(-0.38, 0.5, 1.02), through: v(-0.2, 1.1, 1.36),
    faces: [v(0, 0.7, 0.7), v(0, 0.9, 0.35), v(0, 0.95, -0.2)], heads: [v(-0.2, -0.5, 0.75), v(0, -0.3, 0.95), v(0, 0.3, 0.95)], chest: [-15, -10, 0], step: { own: true, z: 0.85, sinks: 0.28 }, delivery: 0.2,
    shows: together((side) => [
      seen.bent(`${side}LowerLeg`, "hit/contact", 65, 110), seen.moved("hips", "goes/still", "hit/contact", { most: limbs.leg(-0.216) }, AXES.up), seen.past(FACE, `${side}Knee`, AXES.ahead, "hit/contact", { least: limbs.metre(0.2) }),
      seen.past(FACE, GRIP, AXES.ahead, "hit/contact", { least: 0.2 }), seen.moved(FACE, "hit/turn", "hit/finish", { least: limbs.metre(0.1) }, AXES.up),
    ], stepped(true, 0.6)),
  },
  tableTennisTopspin: {
    racket: "tableTennis", meets: v(-0.35, 1, 0.45), toward: v(0, 0.42, 0.91), speed: 6, back: v(-0.45, 0.65, 0.08), through: v(-0.1, 1.42, 0.52),
    faces: [v(0.1, -0.1, 1), v(0, -0.2, 1), v(0, -0.5, 0.85)], heads: [v(-0.6, -0.6, 0.3), v(-0.85, 0.1, 0.45), v(-0.4, 0.8, 0.4)], chest: [-35, 0, 25], step: { own: false, x: 0.14, z: 0.15, sinks: 0.12 }, delivery: 0.2,
    shows: (side) => [
      // Over the ball the bat rises steeply.
      seen.moved(GRIP, "hit/turn", "hit/contact", { least: limbs.metre(0.15) }, AXES.up), seen.moved(GRIP, "hit/contact", "hit/finish", { least: limbs.metre(0.2) }, AXES.up), seen.past(FACE, "sternum", AXES.up, "hit/contact", { most: 0 }),
      ...SIDES.map((leg) => seen.bent(`${leg}LowerLeg`, "hit/contact", 25, 75)), seen.past(GRIP, `${side}UpperLeg`, AXES.ahead, "hit/contact", { least: limbs.metre(0.1) }),
    ],
  },
  squashDrive: {
    racket: "squash", meets: v(-0.62, 0.55, 0.72), toward: v(0, 0.12, 1), speed: 14, back: v(-0.5, 1.5, -0.05), through: v(0.5, 1.35, 0.65),
    faces: [v(0.3, -0.4, 0.8), v(0, 0.1, 1), v(-0.7, -0.2, -0.6)], heads: [v(0, 0.75, -0.66), v(-0.85, -0.35, 0.3), v(0.6, 0.6, -0.5)], chest: [-55, 0, 45], step: { own: false, z: 0.55, sinks: 0.18 }, delivery: 0.26,
    // Down from over the ball, which is met at the height of the knee.
    shows: together(beside, stepped(false, 0.4), (side) => [
      seen.past(FACE, `${otherOf(side)}Knee`, AXES.up, "hit/contact", { least: limbs.metre(-0.25), most: limbs.metre(0.25) }), seen.moved(FACE, "hit/turn", "hit/contact", { most: limbs.metre(-0.3) }, AXES.up),
    ]),
  },
  padelGlassReturn: {
    racket: "padel", meets: v(-0.6, 0.82, 0.55), toward: v(0, 0.3, 0.95), speed: 9, back: v(-0.45, 0.78, -0.3), through: v(0.35, 1.4, 0.55),
    faces: [v(0.2, 0, 1), v(0, 0.15, 1), v(-0.6, 0, -0.8)], heads: [v(-0.4, -0.2, -0.9), v(-0.9, -0.15, 0.3), v(0.6, 0.6, -0.5)], chest: [-50, 5, 40], step: { own: false, z: 0.35, sinks: 0.1 }, delivery: 0.28,
    shows: together(beside, stepped(false, 0.2)),
  },
} as const satisfies Record<string, IStroke>;

function stroke(name: string, stated: IStroke, side: AutoMovieBodySide): IStagedCase {
  const { racket, speed, step, delivery, serves = false, backhand = false, shows } = stated;
  const mirrored = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => v(side === "left" ? -x : x, y, z);
  const degrees = (value: number): number => (side === "left" ? -value : value);
  const other: AutoMovieBodySide = otherOf(side);
  const [meets, toward] = [mirrored(stated.meets), AutoMovieGeometryVector3.normalize(mirrored(stated.toward))];
  const [kind, size] = [RACKETS[racket].ball, RACKETS[racket].thickness];
  const stood = (index: 0 | 1 | 2) => hitAct.gripTurn(AutoMovieGeometryVector3.normalize(mirrored(stated.faces[index])), AutoMovieGeometryVector3.normalize(mirrored(stated.heads[index])));
  const ball: hitAct.IStruck = { body: "ball", frame: onPart("ball", "grip"), radius: (kind === "shuttle" ? CORK : ballAct.RADIUS[kind]) + (backhand ? size : 0) };
  return companyCase(name, {
    seconds: 4.2, persons: [{ id: "a", moves: step !== null }], things: () => [racketOf(racket), kind === "shuttle" ? shuttle() : ballAct.ball(kind)],
    does: () => [
      ...(step === null ? [] : [strideWay({ side: step.own ? side : other, to: limbs.metres({ x: (step.x ?? 0) * (-outOf(side)), z: step.z }), sinks: step.sinks, loads: 0.45 })]),
      inHand.round(side, "racket", "grip", RACKETS[racket].radius, { turn: side === "left" ? 180 : 0 }),
      ...(serves ? [
        ...ballAct.throws({
          id: "toss", kind: "tennis", hands: [{ side: other, lies: v(0, -1, 0), shape: "eased" }], release: mirrored(v(0.12, 1.72, 0.44)), back: mirrored(v(0.06, -0.6, -0.1)), leaves: { target: bodyWish.spot("a", meets), arrives: 0.62 }, preparation: 0.6, delivery: 0.3,
        }),
        { ...after("drops", at("toss/release"), 0.62 - delivery), location: here() },
      ] : []),
      ...hitAct.hits({
        end: FACE, striker: { bodies: ["racket"] }, struck: ball, meets, toward, waits: !serves, back: mirrored(stated.back), through: mirrored(stated.through),
        stands: { part: GRIP, turns: [stood(0), stood(1), stood(2)] }, chest: [degrees(stated.chest[0]), degrees(stated.chest[1]), degrees(stated.chest[2])], leaves: speed,
        // The arm goes back with the step and comes with the weight on the foot ahead.
        preparation: serves ? at("drops") : step === null ? 0.8 : at("goes/plants"), delivery: serves ? at("toss/arrival") : delivery, returns: [ballAct.hangs("a", side, (step?.z ?? 0) * 0.7, 0.7)],
      }),
      ...shows(side), metBy(["ball"], ["ground"], { type: "solid" }),
    ],
  });
}

/** Rackets with their balls, and metres from the middle line of the handle to the palm. */
const RACKETS = {
  tennis: { ball: "tennis", radius: 0.016, thickness: 0.024, handleLength: 0.185, neckRadius: 0.009, rimWidth: 0.011 },
  badminton: { ball: "shuttle", radius: 0.012, thickness: 0.01, handleLength: 0.18 },
  squash: { ball: "squash", radius: 0.016, length: 0.685, headWidth: 0.2, headLength: 0.3, handleLength: 0.19, gripDiameter: 0.032, thickness: 0.02, mass: 0.15 },
  tableTennis: { ball: "tableTennis", radius: 0.012, thickness: 0.01, handleLength: 0.1, mass: 0.17 },
  padel: { ball: "padel", radius: 0.017, headWidth: 0.255, headLength: 0.27, handleLength: 0.13, gripDiameter: 0.034, thickness: 0.036 },
} as const;

function racketOf(kind: keyof typeof RACKETS): IPlacedModel {
  const { ball: _, radius: __, ...sizes } = RACKETS[kind];
  return inHand.placed(placeModel({ declaration: AutoMovieArchetypeRacket.create({ ...sizes, location: here(), id: "racket", kind }, 1), at: v(0, 0, 0) }));
}

function shuttle(): IPlacedModel {
  return inHand.placed(placeModel({
    declaration: AutoMovieArchetypeShuttlecock.create({ location: here(), id: "ball", corkDiameter: 2 * CORK, featherLength: 0.066, skirtDiameter: 0.063, mass: 0.005, rootWidth: 0.002, vaneThickness: 0.0005, vaneTipWidth: 0.012 }, 1), at: v(0, 0, 0),
  }));
}

/** Metres from the middle of the cork to its nose. */
const CORK: number = 0.013;
