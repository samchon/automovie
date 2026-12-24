import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieVector3,
} from "@automovie/interface";

import { stretchedArm } from "../../../internal/sport/stretchedArm";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSport } from "../../../templates/activity/sport/AutoMovieMotionHumanSport";
import { THROW_CASE_BALL } from "../THROW_CASE_BALL";
import { THROW_CASE_SPHERE } from "../internal/THROW_CASE_SPHERE";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Every team ball skill by its name, the ones of one hand with either hand, and
 * one with beats and arms of the author's own. The throws let a real ball go on
 * its stated way; the volleyball skills and the dribble play without one.
 */
export function teamBallFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...SIDES.flatMap((hand): readonly IMotionFeatureCase[] => {
      const other = AutoMovieMotionHumanSide.other(hand);
      return [
        dribble(hand),
        // The tossing arm comes down as the other hand meets the ball over the head.
        phrase(named("volleyballServe", hand), { kind: "volleyballServe", hand }, [
          ...overhead([hand]), ...coiled(hand), fastest(hand), falls(other),
        ]),
        phrase(named("volleyballSpike", hand), { kind: "volleyballSpike", hand }, [
          ...overhead([hand]), ...coiled(hand), fastest(hand), falls(other), {
            // The hand drives the ball down: it goes through below the place it met it.
            type: "travel", point: { type: "socket", socket: palm(hand) }, from: at("stroke"), to: at("strokeEnd"),
            measure: "height", maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          },
        ]),
        phrase(named("handballThrow", hand), {
          kind: "handballThrow", prop: "ball", at: GOAL, flightDuration: FLIGHT.handballThrow, hand,
        }, [
          {
            // The throwing hand is drawn back behind the shoulder.
            type: "past", point: { type: "joint", bone: wrist(hand) }, of: { type: "joint", bone: shoulder(hand) },
            along: BEHIND, minimum: 0, during: { type: "at", instants: [at("ready")] },
          },
          ...coiled(hand),
          fastest(hand),
          ...thrown("handballThrow", GOAL, hand),
        ], { hand }),
      ];
    }),
    phrase("volleyballBlock", { kind: "volleyballBlock" }, [
      ...overhead(SIDES), ...SIDES.map((side) => faces(side, AHEAD, 45)),
    ]),
    ...(["dig", "volleyballReceive"] as const).map((kind) => phrase(kind, { kind }, [
      ...platform(), sinks(),
      // The platform lifts at the ball.
      ...SIDES.map((side): IMotionFeaturePromise => ({
        type: "travel", point: { type: "joint", bone: wrist(side) }, from: at("strokeStart"), to: at("stroke"),
        measure: "height", minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      })),
    ])),
    ...(["set", "volleyballSet"] as const).map((kind) => phrase(kind, { kind }, [
      ...overhead(SIDES), ...raisedPalms(), sinks(),
    ])),
    phrase("throwIn", { kind: "throwIn" }, throwIn()),
    phrase("throwIn-ball", { kind: "throwIn", prop: "ball", at: MATE, flightDuration: FLIGHT.throwIn }, [
      ...throwIn(), ...thrown("throwIn", MATE),
    ]),
    // Without a stated flight the ball leaves at thirty degrees, less what it falls in the first twentieth of a second.
    phrase("throwIn-angle", { kind: "throwIn", prop: "ball", at: MATE }, [
      ...throwIn(), gone("right"),
      {
        type: "travel", point: BALL, from: at("release"), to: { type: "after", of: at("release"), seconds: 0.05 },
        along: AHEAD, as: "angle", minimum: 28, maximum: 32,
      },
    ]),
    // A lob over a near opponent leaves at half a right angle.
    phrase("throwIn-lob", { kind: "throwIn", prop: "ball", at: MATE, elevation: 45 }, [
      ...throwIn(), gone("right"),
      {
        type: "travel", point: BALL, from: at("release"), to: { type: "after", of: at("release"), seconds: 0.05 },
        along: AHEAD, as: "angle", minimum: 43, maximum: 47,
      },
    ]),
    phrase("bouncePass", { kind: "bouncePass", prop: "ball", at: BOUNCE, flightDuration: FLIGHT.bouncePass }, [
      { type: "travel", point: BALL, from: at("strokeStart"), to: at("release"), along: AHEAD, minimum: 0.1 },
      ...thrown("bouncePass", { ...BOUNCE, y: BOUNCE.y + THROW_CASE_SPHERE.radius }),
    ]),
    phrase("setShot", { kind: "setShot", prop: "ball", at: RIM, flightDuration: FLIGHT.setShot }, [
      ...overhead(SIDES), sinks(), ...thrown("setShot", RIM),
    ]),
    authored(),
  ];
}

/** A two-handed clear with beats and arms of the author's own, faster than any named skill. */
function authored(): IMotionFeatureCase {
  return phrase("authored", {
    kind: "volleyballBlock",
    beats: {
      ready: { seconds: 0.4, posture: LOW },
      strokeStart: { seconds: 0.05, posture: LOW },
      stroke: { seconds: 0.15, posture: UPRIGHT },
      strokeEnd: { seconds: 0.2, posture: UPRIGHT },
      relax: { seconds: 0.1, posture: UPRIGHT },
    },
    recovery: 0.6,
    arms: SIDES.map((side) => stretchedArm(side, { elbow: "out", shape: "fist", places: [
      { start: "ready", end: "strokeStart", out: 0, up: 0, stretch: 0.5, palm: IN, fingers: AHEAD },
      { start: "stroke", end: "relax", out: 0, up: 70, stretch: 0.95, palm: AHEAD, fingers: UP },
    ] })),
  }, [
    ...overhead(SIDES), sinks(),
    // The clear takes the seconds the author gave it.
    { type: "last", from: at("strokeStart"), to: at("stroke"), minimum: 0.14, maximum: 0.16 },
  ]);
}

/** Four pushes of one palm, which faces the floor at every one of them. */
function dribble(hand: AutoMovieHumanSide): IMotionFeatureCase {
  const pushes = [1, 2, 3, 4];
  return phrase(named("dribble", hand), { kind: "dribble", hand, count: pushes.length }, [
    {
      // The hand comes up to the ball and goes down with it once for every push.
      type: "swings", point: { type: "socket", socket: palm(hand) }, along: UP, count: pushes.length,
      during: { type: "between", from: at("ready"), to: { type: "film", bound: "end" } },
    },
    faces(hand, DOWN, 30, { type: "at", instants: pushes.map((push) => at(`stroke${push}`)) }),
    sinks(),
  ], { events: ["ready", ...pushes.flatMap((push) => [`strokeStart${push}`, `stroke${push}`]), "strokeEnd", "relax"] });
}

/** Both hands from behind the head to ahead of it, over the crown, as the body comes forward. */
function throwIn(): readonly IMotionFeaturePromise[] {
  return [
    ...SIDES.flatMap((side): readonly IMotionFeaturePromise[] => [
      {
        type: "past", point: { type: "joint", bone: wrist(side) }, of: { type: "joint", bone: "head" },
        along: BEHIND, minimum: 0, during: { type: "between", from: at("ready"), to: at("strokeStart") },
      },
      fastest(side),
      {
        // As it lets go the hand rises 20 to 40 degrees over level, so its way lies 50 to 70 off straight up.
        type: "travel", point: { type: "joint", bone: wrist(side) },
        from: { type: "share", from: at("strokeStart"), to: at("stroke"), share: 0.8 }, to: at("stroke"),
        along: UP, as: "angle", minimum: 50, maximum: 70,
      },
    ]),
    ...overhead(SIDES),
    {
      type: "travel", point: { type: "joint", bone: "head" }, from: at("strokeStart"), to: at("stroke"),
      along: AHEAD, minimum: 0.1,
    },
  ];
}

/** The shoulder of the hand goes back for the stroke and comes past the other one after it. */
function coiled(hand: AutoMovieHumanSide): readonly IMotionFeaturePromise[] {
  const own: IMotionFeaturePoint = { type: "joint", bone: shoulder(hand) };
  const far: IMotionFeaturePoint = { type: "joint", bone: shoulder(AutoMovieMotionHumanSide.other(hand)) };
  return [
    { type: "past", point: far, of: own, along: AHEAD, minimum: 0.05, during: { type: "at", instants: [at("strokeStart")] } },
    { type: "past", point: own, of: far, along: AHEAD, minimum: 0, during: { type: "at", instants: [at("strokeEnd")] } },
  ];
}

function named(kind: string, hand: AutoMovieHumanSide): string {
  return hand === "right" ? kind : `${kind}-left`;
}

function shoulder(side: AutoMovieHumanSide): AutoMovieHumanoidBone {
  return side === "left" ? "leftUpperArm" : "rightUpperArm";
}

function phrase(
  name: string,
  props: AutoMovieMotionHumanSport.ITeam,
  promises: readonly IMotionFeaturePromise[],
  { events = ["ready", "strokeStart", "stroke", "strokeEnd", "relax"], hand = "right" }: {
    /** The instants in order. */
    events?: readonly string[];

    /** The hand that enters with the ball. */
    hand?: AutoMovieHumanSide;
  } = {},
): IMotionFeatureCase {
  const throws = "prop" in props && props.prop !== undefined;
  return {
    name: `sport-ball-${name}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    ...(throws ? { props: [{ ...THROW_CASE_BALL, held: { subject: "a", side: hand, site: "grip" } }], solids: { ball: [THROW_CASE_SPHERE] } } : {}),
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "ballSport", location: here(), ...AutoMovieMotionHumanSport.ballSport(props),
    }),
    promises: [
      { type: "order", instants: events.map(at) },
      ...promises,
      // The feet stay where they stood.
      ...(["soleLeft", "soleRight"] as const).map((socket): IMotionFeaturePromise => ({
        type: "travel", point: { type: "socket", socket },
        from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" },
        measure: "floor", maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
      })),
      { type: "end", base: "standing" },
    ],
  };
}

function at(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "ballSport" };
}

function struck(): IMotionFeatureCase.IAt {
  return { type: "at", instants: [at("stroke")] };
}

function wrist(side: AutoMovieHumanSide): AutoMovieHumanoidBone {
  return side === "left" ? "leftHand" : "rightHand";
}

function palm(side: AutoMovieHumanSide): "palmLeft" | "palmRight" {
  return side === "left" ? "palmLeft" : "palmRight";
}

/** The hands are over the head and ahead of the shoulders at the stroke. */
function overhead(sides: readonly AutoMovieHumanSide[]): readonly IMotionFeaturePromise[] {
  return sides.flatMap((side): readonly IMotionFeaturePromise[] => [
    {
      type: "past", point: { type: "joint", bone: wrist(side) }, of: { type: "region", region: "crown" },
      along: UP, minimum: 0, during: struck(),
    },
    {
      type: "past", point: { type: "joint", bone: wrist(side) },
      of: { type: "joint", bone: side === "left" ? "leftUpperArm" : "rightUpperArm" },
      along: AHEAD, minimum: 0, during: struck(),
    },
  ]);
}

/** Both forearms make one flat platform that slopes down ahead at the stroke. */
function platform(): readonly IMotionFeaturePromise[] {
  return [
    { type: "meet", a: { type: "region", region: "palmLeft" }, b: { type: "region", region: "palmRight" }, during: struck() },
    ...SIDES.map((side): IMotionFeaturePromise => ({
      // The line from the elbow to the wrist falls between 10 and 60 degrees.
      type: "past", point: { type: "joint", bone: wrist(side) },
      of: { type: "joint", bone: side === "left" ? "leftLowerArm" : "rightLowerArm" },
      along: DOWN, as: "share", minimum: Math.sin(Math.PI / 18), maximum: Math.sin(Math.PI / 3), during: struck(),
    })),
  ];
}

/** Open hands over the brow: the palms look up, ahead and in, the fingers point up, back and out. */
function raisedPalms(): readonly IMotionFeaturePromise[] {
  return SIDES.flatMap((side): readonly IMotionFeaturePromise[] => {
    const tip = { type: "region", region: side === "left" ? "middleTipLeft" : "middleTipRight" } as const;
    const line = { type: "past", point: tip, of: { type: "joint", bone: wrist(side) }, minimum: 0, during: struck() } as const;
    const out: IAutoMovieVector3 = { x: side === "left" ? 1 : -1, y: 0, z: 0 };
    return [
      faces(side, UP, 90), faces(side, AHEAD, 90), faces(side, { ...out, x: -out.x }, 90),
      { ...line, along: UP }, { ...line, along: BEHIND }, { ...line, along: out },
    ];
  });
}

function faces(
  side: AutoMovieHumanSide,
  toward: IAutoMovieVector3,
  maximum: number,
  during: IMotionFeatureCase.Span = struck(),
): IMotionFeaturePromise {
  return { type: "faces", point: { type: "region", region: palm(side) }, toward, maximum, during };
}

/** The hand is nowhere faster than between the end of its wind-up and the end of the stroke. */
function fastest(side: AutoMovieHumanSide): IMotionFeaturePromise {
  return {
    type: "fastest", point: { type: "joint", bone: wrist(side) },
    during: { type: "between", from: at("strokeStart"), to: at("strokeEnd") },
  };
}

function falls(side: AutoMovieHumanSide): IMotionFeaturePromise {
  return {
    type: "travel", point: { type: "joint", bone: wrist(side) }, from: at("strokeStart"), to: at("stroke"),
    measure: "height", maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
  };
}

function sinks(): IMotionFeaturePromise {
  return {
    type: "travel", point: { type: "joint", bone: "hips" }, from: { type: "film", bound: "start" }, to: at("ready"),
    measure: "height", maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
  };
}

/** The ball leaves the hands at the release and is at its stated mark a stated time later. */
function thrown(
  kind: keyof typeof FLIGHT, mark: IAutoMovieVector3, hand: AutoMovieHumanSide = "right",
): readonly IMotionFeaturePromise[] {
  return [
    gone(hand),
    {
      type: "meet", a: { type: "site", prop: "ball", site: "grip" }, b: { type: "world", point: mark },
      during: { type: "at", instants: [{ type: "after", of: at("release"), seconds: FLIGHT[kind] }] },
    },
  ];
}

/** The hand has let the ball go by the end of the follow-through. */
function gone(hand: AutoMovieHumanSide): IMotionFeaturePromise {
  return {
    type: "contact", part: hand === "left" ? "leftHand" : "rightHand", with: "ball", open: false,
    during: { type: "at", instants: [at("strokeEnd")] },
  };
}

const BALL: IMotionFeaturePoint = { type: "site", prop: "ball", site: "grip" };

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const BEHIND: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };

/** Toward the other hand, as the left palm sees it. */
const IN: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
/** Seconds each ball flies to its mark. */
const FLIGHT = { bouncePass: 0.45, setShot: 1, handballThrow: 0.5, throwIn: 0.9 } as const;

/** Where the pass meets the floor, the middle of the ring, and a place in the goal. */
const BOUNCE: IAutoMovieVector3 = { x: 0, y: 0, z: 2.5 };
const RIM: IAutoMovieVector3 = { x: 0, y: 3.05, z: 4 };
const GOAL: IAutoMovieVector3 = { x: 0.8, y: 1.6, z: 7 };

/** The chest of a team mate down the pitch. */
const MATE: IAutoMovieVector3 = { x: 0, y: 1.3, z: 8 };

const UPRIGHT: IAutoMovieMotionHumanExerciseKey.IKey = { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {} };

/** Bent knees over flat feet. */
const LOW: IAutoMovieMotionHumanExerciseKey.IKey = {
  ...UPRIGHT,
  pitch: 10,
  joints: {
    leftUpperLeg: [30, 0, 0], rightUpperLeg: [30, 0, 0],
    leftLowerLeg: [40, 0, 0], rightLowerLeg: [40, 0, 0],
  },
};
