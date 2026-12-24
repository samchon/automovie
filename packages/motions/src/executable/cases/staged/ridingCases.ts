import { AutoMovieArchetypeBicycle, AutoMovieArchetypeHorse, AutoMovieArchetypeMotorcycle } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieModelDeclaration, IAutoMovieRigidTransform, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieStagingValue, IAutoMovieVector3 } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionForce } from "../../../primitives/outside/AutoMovieMotionForce";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionMount } from "../../../templates/carrier/AutoMovieMotionMount";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { goesWay } from "./goesWay";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { placeOnSeat } from "./placeOnSeat";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { rollsOn } from "./rollsOn";
import { stick } from "./stick";
import { thingStays } from "./thingStays";
import { upright } from "./upright";

/**
 * Riders of a motorcycle, a scooter, a bicycle, a horse at the trot and a barrel that bucks, somebody
 * who mounts a motorcycle, somebody who gets on a horse and off it, somebody on a board that is towed,
 * and somebody on two skates.
 *
 * All places, degrees and seconds are chosen. The crank of the bicycle drives the rear wheel through
 * the chain of its model. The reins of the horse are the stiff ones of its model, and the hands stay
 * where these are held.
 */
export function ridingCases(): readonly IStagedCase[] {
  return [
    twoWheeled("riding-motorcycle", { machine: motorcycle, seat: { back: 0.18, sole: 0.445 }, feet: (side) => ({ a: onPart("machine", `${side}Footrest#contact`), b: onPart("a", `${side}ToePads`), hold: propAct.nearly(35) }), grip: MACHINE_GRIP }),
    twoWheeled("riding-scooter", { machine: scooter, seat: { back: 0.18, sole: 0.488, ahead: 20 }, feet: (side) => ({ a: onPart("machine", `${side}Floorboard`), b: onPart("a", `${side}Sole`), hold: propAct.nearly(20) }), grip: MACHINE_GRIP }),
    twoWheeled("riding-bicycle", { machine: bicycle, site: "saddle", seat: { back: 0.1, sole: 0.65 }, feet: (side) => ({ a: onPart("machine", `${side}Pedal#contact`), b: onPart("a", `${side}ToePads`), hold: propAct.nearly(35) }), grip: 0.0115, crank: 500 }),
    mounted(), ...horsed(), trotted(), bucked(), towed(), skated(),
  ];
}

interface IMachine {
  readonly machine: () => IAutoMovieModelDeclaration;
  /** Site of the seat, `seat` when absent. */
  readonly site?: string;
  /** Metres from the site of the seat back to the rider and down to what bears the soles, and the lean of the shanks. */
  readonly seat: { readonly back: number; readonly sole: number; readonly ahead?: number };
  readonly feet: (side: AutoMovieHumanSide) => IAutoMovieMotionJoin;
  /** Radius of the grips. */
  readonly grip: number;
  /** Degrees that the crank turns on the way. */
  readonly crank?: number;
}

/** The rider sits, puts hands and feet where they belong, and goes six metres. */
function twoWheeled(name: string, { machine, site = "seat", seat, feet, grip, crank }: IMachine): IStagedCase {
  const saddle: IAutoMovieFrameReference = onPart("machine", site);
  const [arrives, lasts]: readonly [number, number] = [0.9, 4];
  return companyCase(name, {
    seconds: 0.3 + arrives + lasts + 0.4, persons: [],
    things: (person) => [placeModel({ declaration: machine(), at: { x: 0, y: 0, z: 0 } }), placeOnSeat({ person, seat: saddle, ...seat, values: ASTRIDE })],
    does: () => [
      sits(saddle, null), thingStays("machine", at("rides/contact")), ...rollsOn("machine", ["frontSpin", "rearSpin"]), ...closes(),
      AutoMovieMotionPassage.ride({
        id: "rides", location: here(), from: BEGIN, seats: [handle("left", grip), handle("right", grip), feet("left"), feet("right")], arrives, lasts, balanced: [], pose: UNSTATED,
        carrier: {
          pace: { type: "eased" },
          course: { type: "route", frame: onPart("machine"), in: held(onPart("machine"), STAGE_START), pieces: [{ kind: "straight", length: 6 }], attitude: { type: "along", axis: AXES.ahead, upright: AXES.up } },
        },
      }),
      ...(crank === undefined ? [] : [AutoMovieMotionPosture.play({
        id: "pedals", location: here(), from: at("rides/contact"), body: "machine", pace: { type: "eased" }, keys: [{ when: 0, values: [{ of: "crank", value: 0 }] }, { when: lasts, values: [{ of: "crank", value: crank }] }],
      })]),
      promised("the rider goes along", here(), at("rides/end"), { type: "distance", from: held(onPart("a"), at("rides/contact")), to: onPart("a"), along: AXES.ahead }, { least: 5.5 }),
    ],
  });
}

/** A person stands beside a seat at rest: so many metres to its left, and ahead of it. */
function besideSeat(person: IStagedCase.PersonName, seat: IAutoMovieFrameReference, x: number, z: number): IPlacedModel {
  const rider: IPlacedModel = placePerson({ id: "a", person, at: { x: 0, y: 0, z: 0 } });
  return { ...rider, body: { ...rider.body, start: { ...rider.body.start!, in: { type: "projected", from: shifted(seat, { x, z }), onto: ["ground"] } } } };
}

/** From the left side with both hands on the grips: the right leg goes over the seat, and the hips go down on it. */
function mounted(): IStagedCase {
  const seat: IAutoMovieFrameReference = onPart("machine", "seat");
  return companyCase("riding-mount-motorcycle", {
    seconds: 3.8, persons: [], things: (person) => [placeModel({ declaration: motorcycle(), at: { x: 0, y: 0, z: 0 } }), besideSeat(person, seat, 0.36, -0.12)],
    does: () => [
      thingStays("machine"), ...closes(),
      AutoMovieMotionMount.mount({
        id: "mounts", location: here(), from: STAGE_START, body: "a", on: shifted(seat, { z: -0.18 }), side: "left", holds: [handle("left", MACHINE_GRIP), handle("right", MACHINE_GRIP)], step: null,
        rests: { a: { type: "projected", from: shifted(seat, { x: -0.3, z: -0.12 }), onto: ["ground"] }, b: onPart("a", "rightSole"), hold: LEVEL },
      }),
      seen.moved("rightSole", "mounts/holds", "mounts/planted", { most: limbs.leg(-0.431) }, seen.LEFT),
    ],
  });
}

/** Into the stirrup of a horse that stands, with one hand in the mane and one on the pommel, and down again on the same side. */
function horsed(): readonly IStagedCase[] {
  const seat: IAutoMovieFrameReference = onPart("horse", "seat");
  const stirrup = (side: AutoMovieHumanSide): IAutoMovieMotionJoin => ({ a: onPart("horse", `${side}Stirrup`), b: onPart("a", `${side}ToePads`), hold: propAct.nearly(35) });
  const astride = {
    location: here(), body: "a", on: seat, side: "left", step: stirrup("left"), rests: stirrup("right"),
    holds: ([["left", "mane"], ["right", "pommel"]] as const).map(([side, on]) => faced(barGrip.join(side, { on: onPart("horse", on), radius: 0.015 }))),
  } as const;
  const stands = (): IPlacedModel => placeModel({ declaration: horse(), at: { x: 0, y: 0, z: 0 }, fixed: true });
  return [
    companyCase("riding-mount-horse", {
      seconds: 4.6, persons: [], things: (person) => [stands(), besideSeat(person, seat, 0.65, 0.05)],
      does: () => [...closes(), AutoMovieMotionMount.mount({ ...astride, id: "mounts", from: STAGE_START }), seen.moved(onPart("a"), "mounts/holds", "mounts/rises", { least: limbs.leg(0.323) }, seen.UP), seen.moved(onPart("a"), "mounts/rises", "mounts/seated", { most: limbs.leg(-0.108) }, seen.LEFT)],
    }),
    companyCase("riding-dismount-horse", {
      seconds: 5, persons: [], things: (person) => [stands(), placeOnSeat({ person, seat, back: 0.22, sole: 0.68, values: ASTRIDE })],
      does: () => [
        sits(seat, at("holds on/end")), ...closes(),
        AutoMovieMotionPassage.ride({ id: "holds on", location: here(), from: STAGE_START, arrives: 0.5, lasts: 0.1, balanced: [], pose: UNSTATED, carrier: null, seats: [astride.step, astride.rests, ...astride.holds] }),
        AutoMovieMotionMount.dismount({ ...astride, id: "dismounts", from: at("holds on/end"), onto: ["ground"] }), seen.moved(onPart("a"), "dismounts/begin", "dismounts/stands", { most: limbs.leg(-0.431) }, seen.UP),
      ],
    }),
  ];
}

/** The horse trots at an even pace. The rider sits two strides and then rises in the stirrups in every other half stride. */
function trotted(): IStagedCase {
  const seat: IAutoMovieFrameReference = onPart("horse", "seat");
  const { period, stride, passes } = TROT;
  const seconds: number = (passes + 0.5) * period;
  const far: number = (stride * seconds) / period;
  const speed: number = stride / period;
  /** The two legs of a diagonal go together. */
  const leg = (id: string, phase: number): AutoMovieMotionPassage.ISteps.IEnd => ({
    id, phase, hangs: true, limb: null,
    contacts: [{ a: facing(shifted(held(onPart("horse", id), STAGE_START), { x: 0, y: 0, z: (phase + 0.75) * stride })), b: onPart("horse", id), hold: HOOF, from: 0.5, to: 1, begin: { over: 0, clear: 0.05 }, end: { over: 0, clear: 0.05 } }],
  });
  const side = (which: AutoMovieHumanSide): IAutoMovieMotionJoin => ({ a: onPart("horse", `${which}Stirrup`), b: onPart("a", `${which}ToePads`), hold: propAct.nearly(35) });
  return companyCase("riding-horse-trot", {
    seconds, persons: [],
    things: (person) => [
      inHand.placed(placeModel({ declaration: horse(), at: { x: 0, y: 0, z: 0 } })), placeOnSeat({ person, seat, back: 0.22, sole: 0.68, values: ASTRIDE }),
    ],
    does: () => {
      const root: IAutoMovieRigidTransform = placeModel({ declaration: horse(), at: { x: 0, y: 0, z: 0 } }).body.start!.place;
      return [
        goesWay("horse", { type: "world" }, [{ at: 0, place: { ...root.position, z: root.position.z - far / 2 }, turned: root.rotation, speed }, { at: seconds, place: { ...root.position, z: root.position.z + far / 2 }, turned: root.rotation, speed }]),
        AutoMovieMotionPassage.steps({
          id: "trots", location: here(), from: STAGE_START, ends: [leg("leftFore", 0), leg("rightHind", 0), leg("rightFore", 0.5), leg("leftHind", 0.5)], period: { least: period, most: period }, count: passes,
          shift: { in: { type: "world" }, by: { position: { x: 0, y: 0, z: stride }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, beside: [], carrier: null, balanced: [],
        }),
        ...closes(),
        AutoMovieMotionPassage.ride({
          id: "rides", location: here(), from: STAGE_START, arrives: 0.4, lasts: null, balanced: [], pose: UNSTATED, carrier: null,
          seats: [side("left"), side("right"), rein("left"), rein("right")],
        }),
        sits(seat, at("posts/begin")),
        AutoMovieMotionPassage.repeat({
          id: "posts", location: here(), from: at(STAGE_START.id, 2 * period), period: { least: period, most: period }, count: 3,
          parts: [{
            id: "hips", phase: 0, joints: [],
            positions: [{ name: "risen", share: 0.3, root: null, bends: [], named: [{ frame: onPart("a", "seat"), in: seat, place: { x: 0, y: 0.1, z: -0.12 }, spread: { distance: 0.03, angle: 25 } }] }],
            contacts: [{ a: seat, b: onPart("a", "seat"), hold: placeOnSeat.LEANS, from: 0.6, to: 1, sets: null }],
          }],
        }),
      ];
    },
  });
}

/** One hand holds on before the hips and the other one is free, while the barrel pitches and heaves. */
function bucked(): IStagedCase {
  const top: IAutoMovieFrameReference = onPart("barrel", "top");
  const { a, b, ...join } = gripOf({ side: "left", on: top, at: { x: 0, y: 0, z: 0.25 }, before: {} });
  const mark = (seconds: number, degrees: number, up: number): goesWay.IMark => ({ at: seconds, place: { x: 0, y: 1 + up, z: 0 }, turned: turnedBy("x", degrees) });
  return companyCase("riding-bucking-barrel", {
    seconds: 5, persons: [], boxes: [stick.loose(placeBox({ id: "barrel", half: { x: 0.16, y: 0.2, z: 0.6 }, mass: 80, at: { x: 0, y: 1, z: 0 } }))],
    things: (person) => [placeOnSeat({ person, seat: top, back: 0, sole: 0.6, values: ASTRIDE })],
    does: () => [
      goesWay("barrel", { type: "world" }, [mark(0, 0, 0), mark(1.2, 0, 0), mark(1.7, 12, 0.08), mark(2.2, -12, 0), mark(2.7, 14, 0.1), mark(3.2, -14, 0), mark(3.7, 12, 0.08), mark(4.4, 0, 0), mark(5, 0, 0)]),
      sits(top, null), propAct.shapes("left closes", STAGE_START, "left", FINGERS.gripped, 0.6, null),
      AutoMovieMotionContact.hold({ ...join, a: b, b: a, id: "left hand holds on", location: here(), from: BEGIN, arrives: 0.6, lasts: null, stance: UNSTATED }),
    ],
  });
}

/** Both hands hold the bar of a rope that a sledge pulls, and the board follows it. */
function towed(): IStagedCase {
  const goes = (thing: string, y: number, z: number) => goesWay(thing, { type: "world" }, [{ at: 0, place: { x: 0, y, z }, speed: 1.5 }, { at: 4, place: { x: 0, y, z: z + 6 }, speed: 1.5 }]);
  const bar: IAutoMovieFrameReference = upright(onPart("bar"));
  return companyCase("riding-towed-board", {
    seconds: 4, persons: [],
    boxes: [
      stick.loose(placeBox({ id: "board", half: { x: 0.25, y: 0.015, z: 0.7 }, mass: 4, at: { x: 0, y: 0.015, z: -6 } })), stick.loose(placeBox({ id: "sledge", half: { x: 0.5, y: 0.25, z: 1 }, mass: 300, at: { x: 0, y: 0.25, z: 3 } })),
      stick.loose(stick({ id: "bar", radius: 0.015, length: 0.4, mass: 0.4 })),
    ],
    things: (person) => {
      const rider: IPlacedModel = placePerson({ id: "a", person, at: { x: 0, y: 0, z: 0 } });
      return [{ ...rider, body: { ...rider.body, start: { ...rider.body.start!, in: onPart("board", "top") } } }];
    },
    does: () => [
      goes("board", 0.015, -6), goes("sledge", 0.25, 3),
      AutoMovieMotionContact.bear({
        id: "a stands", location: here(), from: STAGE_START, lasts: null, balanced: [], pose: UNSTATED,
        ends: [bears("leftHeel"), bears("leftToePads"), bears("rightHeel"), bears("rightToePads")],
      }),
      ...closes(),
      ...SIDES.map((side) => AutoMovieMotionContact.hold({
        ...barGrip.join(side, { on: bar, radius: 0.015, x: side === "left" ? 0.1 : -0.1 }), id: `${side} hand holds the bar`, location: here(), from: STAGE_START, lead: 0, lasts: null, stance: UNSTATED,
      })),
      propAct.keeps("the bar is before the chest", STAGE_START, propAct.comes(bar, onPart("a", "chest"), 0.8, { x: SLACK, y: bounded(0.2), z: { type: "bounded", least: 0.3, most: 0.55 }, turnX: OPEN, turnY: OPEN, turnZ: OPEN })),
      // The rope reaches from the bar to the rear of the sledge.
      AutoMovieMotionForce.pull({ id: "rope pulls", location: here(), from: STAGE_START, a: onPart("bar"), b: shifted(onPart("sledge"), { z: -1 }), length: 7.7, stretch: null, lasts: null }),
    ],
  });
}

/** Each foot stays on its own skate. The left one pushes out and comes back, then the right one, and both coast. */
function skated(): IStagedCase {
  const [half, speed, wide, seconds] = [0.04, 1.5, 0.26, 5] as const;
  const [first, second, takes] = [0.4, 2.1, 1.5] as const;
  const goes = (side: AutoMovieHumanSide, pushes: number) => {
    const sign: number = outOf(side);
    const mark = (when: number, out: number = 0, behind: number = 0, turned: number = 0, up: number = 0): goesWay.IMark =>
      ({ at: when, place: { x: sign * out, y: up - half, z: speed * when - behind }, turned: turnedBy("y", sign * turned), ...(out === 0 ? { speed } : {}) });
    return goesWay(`${side}Skate`, facing(held(onPart("a", `${side}Sole`), STAGE_START)), [mark(0), mark(pushes), mark(pushes + 0.7, wide, 0.18, 20), mark(pushes + 1.1, 0.12, 0.12, 8, 0.05), mark(pushes + takes), mark(seconds)]);
  };
  const apart = (along: IAutoMovieVector3) => ({ type: "distance", from: onPart("a", "rightSole"), to: onPart("a", "leftSole"), along }) as const;
  return companyCase("riding-roller-skates", {
    seconds, persons: [{ id: "a", at: { x: 0, y: 2 * half, z: -4 }, moves: true }],
    boxes: SIDES.map((side) => stick.loose(placeBox({ id: `${side}Skate`, half: { x: 0.04, y: half, z: 0.15 }, mass: 1.2, at: { x: 0, y: half, z: 0 } }))),
    does: () => [
      goes("left", first), goes("right", second),
      AutoMovieMotionContact.bear({
        id: "a stands", location: here(), from: STAGE_START, lasts: null, balanced: [], pose: UNSTATED,
        ends: [bears("leftHeel", "leftSkate"), bears("leftToePads", "leftSkate"), bears("rightHeel", "rightSkate"), bears("rightToePads", "rightSkate")],
      }),
      ...[first, second].map((pushes, turn) => promised(`push ${turn} is wide`, here(), at(STAGE_START.id, pushes + 0.7), apart(AXES.left), { least: wide })),
      promised("both skates coast side by side", here(), at(STAGE_START.id, seconds - 0.1), apart(AXES.ahead), { least: -0.05, most: 0.05 }),
    ],
  });
}

function bears(part: string, thing: string = "board"): IAutoMovieMotionJoin {
  return { a: onPart(thing, "top"), b: onPart("a", part), hold: keptFrom(STAGE_START) };
}

/** The rider is on the seat from the begin on, and leans as the arms ask for it. */
function sits(seat: IAutoMovieFrameReference, lasts: IAutoMovieInstantReference | null): IAutoMovieStagingGroup {
  return AutoMovieMotionContact.bear({ id: "a sits", location: here(), from: STAGE_START, lasts, balanced: [], pose: UNSTATED, ends: [{ a: seat, b: onPart("a", "seat"), hold: placeOnSeat.LEANS }] });
}

/** Both hands close and stay so. */
function closes(): readonly IAutoMovieStagingStatement[] {
  return SIDES.map((side) => propAct.shapes(`${side} closes`, STAGE_START, side, FINGERS.gripped, 0.8, null));
}

/** A palm on its grip, face to face. */
function handle(side: AutoMovieHumanSide, radius: number): IAutoMovieMotionJoin {
  return faced(barGrip.join(side, { on: onPart("machine", `${side}Grip`), radius }));
}

/** A rein through the fist, whose thumb looks ahead. */
function rein(side: AutoMovieHumanSide): IAutoMovieMotionJoin {
  return faced(barGrip.join(side, { on: onPart("horse", `${side}Rein`), radius: 0.008, turn: side === "left" ? 180 : 0 }));
}

function faced({ a, b, ...join }: IAutoMovieMotionJoin): IAutoMovieMotionJoin {
  return { ...join, a, b: facing(b) };
}

function motorcycle(): IAutoMovieModelDeclaration {
  return AutoMovieArchetypeMotorcycle.create({ location: here(), id: "machine", kind: "motorcycle", model: "cb500Hornet", ...FRAME, pegRadius: 0.012, footrestHeight: 0.34 }, 1);
}

function scooter(): IAutoMovieModelDeclaration {
  return AutoMovieArchetypeMotorcycle.create({ location: here(), id: "machine", kind: "scooter", model: "pcx125", ...FRAME, footrestHeight: 0.275 }, 1);
}

function bicycle(): IAutoMovieModelDeclaration {
  return AutoMovieArchetypeBicycle.create({
    location: here(), id: "machine", wheelDiameter: 0.687, headAngle: 72.5, forkOffset: 0.0475, bottomBracket: 0.275, crank: 0.1725, stance: 0.16, saddleHeight: 0.71, seatAngle: 73, saddleWidth: 0.145, reach: 0.52, handlebarWidth: 0.42,
    gripDiameter: 0.023, mass: 11, chainstay: 0.42, saddleLength: 0.27, pedalWidth: 0.09, pedalDepth: 0.08, lean: 35, gears: [{ chainring: 34, sprocket: 17 }],
  }, 1);
}

function horse(): IAutoMovieModelDeclaration {
  return AutoMovieArchetypeHorse.create({
    location: here(), id: "horse", body: AutoMovieArchetypeHorse.BODY, withersHeight: 1.72, girth: 2.04, mass: 640, saddleBehind: 0.45, tack: "saddle", maneGrip: 0.03, maneRun: 0.2, leadGrip: 0.3, reinGrip: 0.2, reinWidth: 0.016,
    seatSize: 0.4318, saddleMass: 5.4, stirrupWidth: 0.12, stirrupDrop: 0.675, swing: 35, segments: 6, letOut: 0.1, takeUp: 0.1,
  }, 1);
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
const FRAME = { seatWidth: 0.3, seatDepth: 0.35, gripDiameter: 0.022225, forkRise: 0.2, forkBack: 0.3 } as const;
/** Radius of the grips of a motorcycle and a scooter. */
const MACHINE_GRIP: number = FRAME.gripDiameter / 2;
/** Seconds and metres of a stride, and their number. */
const TROT = { period: 0.75, stride: 2.4, passes: 5 } as const;
const ASTRIDE: readonly IAutoMovieStagingValue[] = SIDES.map((side) => ({ of: `${side}UpperLeg`, axis: "abduction", value: 20 }));
const SLACK = bounded(0.08);
const LEVEL: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(15), turnY: bounded(20), turnZ: bounded(15) };
/** A hoof turns over its toe as the leg goes back. */
const HOOF: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: bounded(35), turnY: bounded(10), turnZ: bounded(10) };
