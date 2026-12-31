import { AutoMovieArchetypeBarrel, AutoMovieArchetypeBicycle, AutoMovieArchetypeHorse, AutoMovieArchetypeIceSkate, AutoMovieArchetypeMotorcycle, AutoMovieArchetypeSki } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMoviePartModel, IAutoMovieRigidTransform, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieStagingValue, IAutoMovieVector3 } from "@automovie/interface";

import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { gone } from "../../../internal/statement/gone";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionMount } from "../../../templates/carrier/AutoMovieMotionMount";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { foothold } from "../../../internal/whole-body/foothold";
import { outOf } from "../../../internal/whole-body/outOf";
import { tilted } from "../../../internal/whole-body/tilted";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { BEGIN } from "./BEGIN";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen } from "./bodySeen";
import { companyCase } from "./companyCase";
import type { fingerBends } from "./fingerBends";
import { goesWay } from "./goesWay";
import { gripOf } from "./gripOf";
import { handAt } from "./handAt";
import { hungLine } from "./hungLine";
import { inCar } from "./inCar";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { partModel } from "./partModel";
import { placeOnSeat } from "./placeOnSeat";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { rollsOn } from "./rollsOn";
import { staysOn } from "./staysOn";
import { stick } from "./stick";
import { thingStays } from "./thingStays";
import { upright } from "./upright";

/**
 * Riders of a motorcycle, a scooter, a bicycle, a horse at the trot and a barrel that bucks, somebody
 * who mounts a motorcycle, somebody who gets on a horse and off it, somebody on two skis behind a car,
 * and somebody on two skates.
 *
 * All places, degrees and seconds are chosen. The crank of the bicycle drives the rear wheel through
 * the chain of its model. The reins of the horse are limp leather. The hands bear them before the
 * belly, and they hang to the bit from there.
 */
export function ridingCases(model = partModel.from): readonly IStagedCase[] {
  return [
    twoWheeled("riding-motorcycle", { machine: motorcycle, seat: { back: 0.18, sole: 0.445 }, feet: (side) => ({ a: onPart("machine", `${side}Footrest`), b: onPart("a", `${side}ToePads`), hold: propAct.nearly(35) }), grip: MACHINE_GRIP }),
    twoWheeled("riding-scooter", { machine: scooter, seat: { back: 0.18, sole: 0.488, ahead: 20 }, feet: (side) => ({ a: onPart("machine", `${side}Floorboard`), b: onPart("a", `${side}Sole`), hold: LEVEL }), grip: MACHINE_GRIP }),
    twoWheeled("riding-bicycle", { machine: bicycle, site: "seat", seat: { back: 0.1, sole: 0.65 }, feet: (side) => ({ a: onPart("machine", `${side}Pedal`), b: onPart("a", `${side}ToePads`), hold: propAct.nearly(35) }), grip: 0.0115, crank: 500 }),
    mounted(), ...horsed(), trotted(model), bucked(), towed(), skated(),
  ];
}

interface IMachine {
  readonly machine: () => IAutoMoviePartModel;
  /** Site of the seat, `seat` when absent. */
  readonly site?: string;
  /** Metres from the site of the seat back to the rider and down to what bears the soles, and the lean of the shanks. */
  readonly seat: { readonly back: number; readonly sole: number; readonly ahead?: number };
  readonly feet: (side: AutoMovieBodySide) => IAutoMovieMotionJoin;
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
    things: (person) => [placeModel({ declaration: machine(), at: ORIGIN }), placeOnSeat({ person, seat: saddle, ...seat, values: ASTRIDE })],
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
      bodySeen.moved(onPart("a"), "rides/contact", "rides/end", { least: 5.5 }, AXES.ahead),
    ],
  });
}

/** A person stands beside a seat at rest: so many metres to its left, and ahead of it. */
function besideSeat(person: IStagedCase.PersonName, seat: IAutoMovieFrameReference, x: number, z: number): IPlacedModel {
  const rider: IPlacedModel = placePerson({ id: "a", person, at: ORIGIN });
  return { ...rider, body: { ...rider.body, start: { ...rider.body.start!, in: { type: "projected", from: shifted(seat, { x, z }), onto: ["ground"] } } } };
}

const SEAT_HOLD = (() => {
  const play = bounded(limbs.leg(0.054));
  return { ...tilted(50), x: play, y: ZERO, z: play, turnY: bounded(20) };
})();
const FOOT_HOLD = (() => {
  const play = bounded(limbs.leg(0.054));
  return { ...foothold.HOLDS.Sole, x: play, z: play, turnY: bounded(30) };
})();

/** From the left side with both hands on the grips: the right leg goes over the seat, and the hips go down on it. */
function mounted(): IStagedCase {
  const seat: IAutoMovieFrameReference = onPart("machine", "seat");
  return companyCase("riding-mount-motorcycle", {
    seconds: 3.8, persons: [], things: (person) => [placeModel({ declaration: motorcycle(), at: ORIGIN }), besideSeat(person, seat, 0.36, -0.12)],
    does: () => [
      thingStays("machine"), ...closes(),
      AutoMovieMotionMount.mount({
        id: "mounts", location: here(), from: STAGE_START, body: "a", on: shifted(seat, { z: -0.18 }), side: "left", holds: [handle("left", MACHINE_GRIP), handle("right", MACHINE_GRIP)], step: null,
        rests: { a: { type: "projected", from: shifted(seat, { x: -0.3, z: -0.12 }), onto: ["ground"] }, b: onPart("a", "rightSole"), hold: LEVEL },
        passes: { behind: { out: 0.35, up: 0.2, ahead: -0.6 }, over: { out: -0.3, up: 0.2, ahead: -0.5 } }, clears: 0.1, mount: "machine", seatHold: SEAT_HOLD,
        times: { holds: 0.39 * 2.8, behind: 0.26 * 0.61 * 2.8, over: 0.2 * 0.61 * 2.8, planted: 0.26 * 0.61 * 2.8, seated: 0.28 * 0.61 * 2.8 },
      }),
      bodySeen.moved("rightSole", "mounts/holds", "mounts/planted", { most: limbs.leg(-0.431) }, AXES.left),
    ],
  });
}

/** Into the stirrup of a horse that stands, with one hand in the mane and one on the pommel, and down again on the same side. */
function horsed(): readonly IStagedCase[] {
  const seat: IAutoMovieFrameReference = onPart("horse", "seat");
  const astride = {
    location: here(), body: "a", on: seat, side: "left", step: stirrup("left"), rests: stirrup("right"),
    holds: ([["left", "mane"], ["right", "pommel"]] as const).map(([side, on]) => faced(barGrip.join(side, { on: onPart("horse", on), radius: 0.015 }))),
    // The croup is about as high as the seat.
    passes: { behind: { out: 0.35, up: 0.3, ahead: -0.75 }, over: { out: -0.3, up: 0.3, ahead: -0.55 } }, clears: 0.1, mount: "horse", seatHold: SEAT_HOLD,
  } as const;
  const mountTimes = { holds: 0.8, steps: 0.8, rises: 0.8, behind: 0.26 * 1.6, over: 0.2 * 1.6, planted: 0.26 * 1.6, seated: 0.28 * 1.6 } satisfies AutoMovieMotionMount.IMountTimes;
  const dismountTimes = { rises: 1, over: 0.6, behind: 0.48, down: 0.72, lands: 0.6, stands: 0.6 } satisfies AutoMovieMotionMount.IDismountTimes;
  const stands = (): IPlacedModel => placeModel({ declaration: horse(), at: ORIGIN, fixed: true });
  return [
    companyCase("riding-mount-horse", {
      seconds: 4.6, persons: [], things: (person) => [stands(), besideSeat(person, seat, 0.65, 0.05)],
      does: () => [...closes(), AutoMovieMotionMount.mount({ ...astride, id: "mounts", from: STAGE_START, times: mountTimes }), bodySeen.moved(onPart("a"), "mounts/holds", "mounts/rises", { least: limbs.leg(0.323) }, AXES.up), bodySeen.moved(onPart("a"), "mounts/rises", "mounts/seated", { most: limbs.leg(-0.108) }, AXES.left)],
    }),
    companyCase("riding-dismount-horse", {
      seconds: 5, persons: [], things: (person) => [stands(), placeOnSeat({ person, seat, back: 0.22, sole: 0.68, values: ASTRIDE })],
      does: () => [
        sits(seat, at("holds on/end")), ...closes(),
        AutoMovieMotionPassage.ride({ id: "holds on", location: here(), from: STAGE_START, arrives: 0.5, lasts: 0.1, balanced: [], pose: UNSTATED, carrier: null, seats: [astride.step, astride.rests, ...astride.holds] }),
        AutoMovieMotionMount.dismount({
          ...astride, id: "dismounts", from: at("holds on/end"), onto: ["ground"], footHold: FOOT_HOLD, times: dismountTimes,
          landing: { out: 0.42, otherAhead: -0.12, sideAhead: 0.12, hipsAhead: 0 },
        }),
        bodySeen.moved(onPart("a"), "dismounts/begin", "dismounts/stands", { most: limbs.leg(-0.431) }, AXES.up),
      ],
    }),
  ];
}

/** The horse trots at an even pace. The rider sits two strides and then rises in the stirrups in every other half stride. */
function trotted(model: typeof partModel.from): IStagedCase {
  const seat: IAutoMovieFrameReference = onPart("horse", "seat");
  const { period, stride, passes } = TROT;
  const seconds: number = (passes + 0.5) * period;
  const far: number = (stride * seconds) / period;
  const speed: number = stride / period;
  /** The two legs of a diagonal go together. */
  const leg = (id: string, phase: number): AutoMovieMotionPassage.ISteps.IEnd => {
    const hoof = { a: gone(facing(held(onPart("horse", id), STAGE_START)), { z: (phase + 0.75) * stride }, { type: "world" }), b: onPart("horse", id) };
    return {
      id, phase, hangs: true, limb: null,
      // It lies flat until it turns over its toe, just before it leaves.
      contacts: [
        { ...hoof, hold: { ...foothold.HOLDS.Sole, turnY: bounded(10) }, from: 0.5, to: TROT.turns, begin: { over: 0, clear: 0.05 }, end: { over: 0 } },
        { ...hoof, hold: { ...foothold.HOLDS.Sole, turnX: bounded(35), turnY: bounded(10) }, from: TROT.turns, to: 1, begin: { over: 0 }, end: { over: 0, clear: 0.05 } },
      ],
    };
  };
  return companyCase.using("riding-horse-trot", () => placeModel({ declaration: horse(model), at: ORIGIN }), (mount) => ({
    seconds, persons: [],
    things: (person) => [
      inHand.placed(mount), placeOnSeat({ person, seat, back: 0.22, sole: 0.68, values: ASTRIDE }),
    ],
    does: () => {
      const root: IAutoMovieRigidTransform = mount.body.start!.place;
      return [
        goesWay("horse", { type: "world" }, [{ at: 0, place: { ...root.position, z: root.position.z - far / 2 }, turned: root.rotation, speed }, { at: seconds, place: { ...root.position, z: root.position.z + far / 2 }, turned: root.rotation, speed }]),
        AutoMovieMotionPassage.steps({
          id: "trots", location: here(), from: STAGE_START, ends: [leg("leftFore", 0), leg("rightHind", 0), leg("rightFore", 0.5), leg("leftHind", 0.5)], period: { least: period, most: period }, count: passes,
          shift: { in: gone.axes({ type: "world" }), by: { position: { x: 0, y: 0, z: stride }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, beside: [], carrier: null, balanced: [],
        }),
        ...closes(FINGERS.gripped),
        AutoMovieMotionPassage.ride({
          id: "rides", location: here(), from: STAGE_START, arrives: 0.4, lasts: null, balanced: [], pose: UNSTATED, carrier: null,
          seats: [stirrup("left"), stirrup("right"), rein("left"), rein("right")],
        }),
        ...SIDES.map((hand) => propAct.keeps(`${hand} hand bears a rein`, STAGE_START, propAct.comes(
          onPart("a", `${hand}Palm`), handAt(hand, { ...limbs.reach(0.12, -0.5, 0.55), fingers: { x: -0.3, y: 0, z: 1 }, palm: { x: -1, y: -0.3, z: -0.3 } }), 0.4, propAct.within(25),
        ))),
        sits(seat, at("posts/begin")),
        AutoMovieMotionPassage.repeat({
          id: "posts", location: here(), from: at(STAGE_START.id, 2 * period), period: { least: period, most: period }, count: 3,
          parts: [{
            id: "hips", phase: 0, overlap: 0, joints: [],
            positions: [{ name: "risen", share: 0.3, root: null, bends: [], named: [{ frame: onPart("a", "seat"), in: seat, place: { x: 0, y: 0.1, z: -0.12 }, spread: { distance: 0.03, angle: 25 } }] }],
            contacts: [{ a: seat, b: onPart("a", "seat"), hold: placeOnSeat.LEANS, from: 0.6, to: 1, sets: null }],
          }],
        }),
      ];
    },
  }));
}

/** One hand holds on before the hips and the other one is free, while a steel drum that lies on its side pitches and heaves. */
function bucked(): IStagedCase {
  // It lies along the way, so what looks up is the side that was its rear.
  const top: IAutoMovieFrameReference = shifted(onPart("barrel"), { y: DRUM.height / 2, z: -DRUM.diameter / 2 }, turnedBy("x", -90));
  const mark = (seconds: number, degrees: number, up: number): goesWay.IMark => ({ at: seconds, place: { x: 0, y: 1.2 + up, z: 0 }, turned: turnedBy("x", degrees) });
  return companyCase("riding-bucking-barrel", {
    seconds: 5, persons: [],
    things: (person) => [inHand.loose(partModel("barrel", AutoMovieArchetypeBarrel.part({ kind: "steelDrum", ...DRUM }))), placeOnSeat({ person, seat: top, back: 0, sole: 0.6, values: ASTRIDE })],
    does: () => [
      goesWay("barrel", { type: "world" }, [mark(0, 0, 0), mark(1.2, 0, 0), mark(1.7, 12, 0.08), mark(2.2, -12, 0), mark(2.7, 14, 0.1), mark(3.2, -14, 0), mark(3.7, 12, 0.08), mark(4.4, 0, 0), mark(5, 0, 0)], top),
      sits(top, null), propAct.shapes("left closes", STAGE_START, "left", FINGERS.gripped, 0.6, null),
      AutoMovieMotionContact.hold({ ...propAct.worked(gripOf({ side: "left", on: top, at: { x: 0, y: 0, z: 0.25 }, before: {} })), id: "left hand holds on", location: here(), from: BEGIN, arrives: 0.6, lasts: null, stance: UNSTATED }),
    ],
  });
}

/** Both hands hold the bar of a rope that is made fast low at the rear of a car, and each foot goes along on its ski. */
function towed(): IStagedCase {
  const [seconds, speed, rope]: readonly [number, number, number] = [4, 1.5, 6.1];
  const goes = (thing: string, from: IAutoMovieFrameReference, led?: IAutoMovieFrameReference) => goesWay(thing, from, [{ at: 0, place: ORIGIN, speed }, { at: seconds, place: { ...ORIGIN, z: seconds * speed }, speed }], led);
  const bar: IAutoMovieFrameReference = upright(onPart("bar"));
  const stance = (side: AutoMovieBodySide): IAutoMovieFrameReference => onPart(`${side}Ski`, "stance");
  /** Behind the bumper. */
  const hitch: IAutoMovieFrameReference = shifted(onPart("car", "rearSeat"), { y: -0.2, z: -1.75 });
  return companyCase("riding-towed-skis", {
    seconds, persons: [],
    boxes: [stick.loose(stick({ id: "bar", radius: 0.015, length: 0.4, mass: 0.4 }))],
    things: (person) => {
      const rider: IPlacedModel = placePerson({ id: "a", person, at: { x: 0, y: SKI.thickness + SKI.camber, z: 0 } });
      return [
        inCar.sedan("button", []), hungLine({ id: "rope", matter: "towRope", begins: "car", stretches: [{ to: "bar", length: rope }] }), ...SIDES.map((side) => inHand.loose(partModel(`${side}Ski`, AutoMovieArchetypeSki.part({ size: "169cm", ...SKI })))),
        { ...rider, body: { ...rider.body, start: { ...rider.body.start!, in: { type: "projected", from: shifted(hitch, { z: -rope - 0.35 }), onto: ["ground"] } } } },
      ];
    },
    does: () => [
      goes("car", held(onPart("car"), STAGE_START)), ...rollsOn("car", ["frontLeftSpin", "frontRightSpin", "rearLeftSpin", "rearRightSpin"]),
      // The tip of a ski looks along the -Z of its stance.
      ...SIDES.map((side) => goes(`${side}Ski`, facing(held(onPart("a", `${side}Sole`), STAGE_START)), shifted(stance(side), undefined, turnedBy("y", 180)))),
      stoodOn(stance),
      ...closes(),
      ...SIDES.map((side) => AutoMovieMotionContact.hold({
        ...barGrip.join(side, { on: bar, radius: 0.015, x: 0.1 * outOf(side) }), id: `${side} hand holds the bar`, location: here(), from: STAGE_START, lead: 0, lasts: null, stance: UNSTATED,
      })),
      propAct.keeps("the bar is before the chest", STAGE_START, propAct.comes(bar, onPart("a", "chest"), 0.8, { x: SLACK, y: bounded(0.2), z: { type: "bounded", least: 0.3, most: 0.55 }, ...OPEN_TURNS })),
      propAct.joins("rope is fast", STAGE_START, { a: onPart("rope", "car"), b: hitch, hold: propAct.ANYHOW }, null), propAct.joins("rope has the bar", STAGE_START, { a: onPart("rope", "bar"), b: onPart("bar"), hold: propAct.ANYHOW }, null),
      bodySeen.moved(onPart("a"), STAGE_START.id, at(STAGE_START.id, seconds), { least: 5.5 }, AXES.ahead),
    ],
  });
}

/** Each foot stays on its own skate. The left one pushes out and comes back, then the right one, and both coast. */
function skated(): IStagedCase {
  const [speed, wide, seconds] = [1.5, 0.26, 5] as const;
  const boot = (side: AutoMovieBodySide): IAutoMovieFrameReference => onPart(`${side}Skate`, "boot");
  const [first, second, takes] = [0.4, 2.1, 1.5] as const;
  const goes = (side: AutoMovieBodySide, pushes: number) => {
    const sign: number = outOf(side);
    const mark = (when: number, out: number = 0, behind: number = 0, turned: number = 0, up: number = 0): goesWay.IMark =>
      ({ at: when, place: { x: sign * out, y: up, z: speed * when - behind - HEEL }, turned: turnedBy("y", sign * turned), ...(out === 0 ? { speed } : {}) });
    return goesWay(`${side}Skate`, facing(held(onPart("a", `${side}Sole`), STAGE_START)), [mark(0), mark(pushes), mark(pushes + 0.7, wide, 0.18, 20), mark(pushes + 1.1, 0.12, 0.12, 8, 0.05), mark(pushes + takes), mark(seconds)], boot(side));
  };
  const apart = (along: IAutoMovieVector3) => ({ type: "distance", from: onPart("a", "rightSole"), to: onPart("a", "leftSole"), along }) as const;
  return companyCase("riding-ice-skates", {
    seconds, persons: [{ id: "a", at: { x: 0, y: SKATE.steel + SKATE.holder + SKATE.sole, z: -4 }, moves: true }],
    things: () => SIDES.map((side) => inHand.loose(partModel(`${side}Skate`, AutoMovieArchetypeIceSkate.part({ massKg: SKATE.mass, width: SKATE.width, sole: SKATE.sole, collar: SKATE.collar, holder: SKATE.holder, steel: SKATE.steel, thickness: SKATE.thickness })))),
    does: () => [
      goes("left", first), goes("right", second), stoodOn(boot),
      ...[first, second].map((pushes, turn) => promised(`push ${turn} is wide`, here(), at(STAGE_START.id, pushes + 0.7), apart(AXES.left), { least: wide })),
      promised("both skates coast side by side", here(), at(STAGE_START.id, seconds - 0.1), apart(AXES.ahead), { least: -0.05, most: 0.05 }),
    ],
  });
}

/** Each foot stays where it is on what it stands on. */
function stoodOn(under: (side: AutoMovieBodySide) => IAutoMovieFrameReference): IAutoMovieStagingGroup {
  const bears = (side: AutoMovieBodySide, part: string): IAutoMovieMotionJoin => staysOn(under(side), `${side}${part}`);
  return AutoMovieMotionContact.bear({
    id: "a stands", location: here(), from: STAGE_START, lasts: null, balanced: [], pose: UNSTATED, ends: SIDES.flatMap((side) => FOOT_PARTS.map((part) => bears(side, part))) as [IAutoMovieMotionJoin, ...IAutoMovieMotionJoin[]],
  });
}

/** The rider is on the seat from the begin on, and leans as the arms ask for it. */
function sits(seat: IAutoMovieFrameReference, lasts: IAutoMovieInstantReference | null): IAutoMovieStagingGroup {
  return AutoMovieMotionContact.bear({ id: "a sits", location: here(), from: STAGE_START, lasts, balanced: [], pose: UNSTATED, ends: [{ a: seat, b: onPart("a", "seat"), hold: placeOnSeat.LEANS }] });
}

/** Both hands close and stay so, on a grip of 2 to 3 cm where no other shape is stated. */
function closes(fingers: fingerBends.IFingers = FINGERS.grippedThick): readonly IAutoMovieStagingStatement[] {
  return SIDES.map((side) => propAct.shapes(`${side} closes`, STAGE_START, side, fingers, 0.8, null));
}

/** A palm on its grip, face to face. */
function handle(side: AutoMovieBodySide, radius: number): IAutoMovieMotionJoin {
  return faced(barGrip.join(side, { on: onPart("machine", `${side}Grip`), radius }));
}

/** A rein through the fist, whose thumb looks ahead. */
function rein(side: AutoMovieBodySide): IAutoMovieMotionJoin {
  return faced(barGrip.join(side, { on: onPart("horse", `${side}Rein`), radius: 0.008, turn: side === "left" ? 180 : 0 }));
}

function faced({ a, b, ...join }: IAutoMovieMotionJoin): IAutoMovieMotionJoin {
  return { ...join, a, b: facing(b) };
}

function motorcycle(): IAutoMoviePartModel {
  return partModel("machine", AutoMovieArchetypeMotorcycle.part({ kind: "motorcycle", model: "cb500Hornet", ...FRAME, pegRadius: 0.012, footrestHeight: 0.34 }));
}

function scooter(): IAutoMoviePartModel {
  return partModel("machine", AutoMovieArchetypeMotorcycle.part({ kind: "scooter", model: "pcx125", ...FRAME, footrestHeight: 0.275 }));
}

function bicycle(): IAutoMoviePartModel {
  return partModel("machine", AutoMovieArchetypeBicycle.part({
    wheelDiameter: 0.687, headAngle: 72.5, forkOffset: 0.0475, bottomBracket: 0.275, crank: 0.1725, stance: 0.16, saddleHeight: 0.71, seatAngle: 73, saddleWidth: 0.145, reach: 0.52, handlebarWidth: 0.42,
    gripDiameter: 0.023, mass: 11, chainstay: 0.42, saddleLength: 0.27, pedalWidth: 0.09, pedalDepth: 0.08, gears: [{ chainring: 34, sprocket: 17 }],
  }));
}

function horse(model = partModel.from): IAutoMoviePartModel {
  return model("horse", AutoMovieArchetypeHorse.part, {
    withersHeight: 1.72, girth: 2.04, massKg: 640, saddleBehind: 0.45,
    tack: {
      mane: { grip: 0.03, run: 0.2 }, lead: { grip: 0.3 }, reins: { grip: 0.2, width: 0.016, cord: REIN },
      saddle: { seatSize: 0.4318, saddleMass: 5.4, stirrupWidth: 0.12, stirrupDrop: 0.675, swing: 35, segments: 6, letOut: 0.1, takeUp: 0.1 },
    },
  });
}

/** A drum of 30 gallons, which a knee goes over on each side. */
const DRUM = { diameter: 0.46, height: 0.74, mass: 17 } as const;
/** The weight of the rider presses the arch of a ski nearly flat. */
const SKI = { thickness: 0.016, camber: 0.001 } as const;
const SKATE = { mass: 0.7, width: 0.1, sole: 0.045, collar: 0.115, holder: 0.029, steel: 0.015, thickness: 0.003 } as const;
/** Metres from the middle of a boot back to where the heel stands in it. */
const HEEL: number = AutoMovieArchetypeIceSkate.REFERENCE.foot / 4;
const FRAME = { seatWidth: 0.3, seatDepth: 0.35, gripDiameter: 0.022225, forkRise: 0.2, forkBack: 0.3 } as const;
/** A flat strap of leather, which hardly stretches. */
const REIN = { matter: { stretch: null, bend: 2e-3, twist: 2e-3, damping: 0.5, source: "Chosen for a leather rein of 16 mm." }, linearMass: 0.08 } as const;
/** Radius of the grips of a motorcycle and a scooter. */
const MACHINE_GRIP: number = FRAME.gripDiameter / 2;
/** Seconds and metres of a stride, their number, and the share of one at which a hoof begins to turn over its toe. */
const TROT = { period: 0.75, stride: 2.4, passes: 5, turns: 0.9 } as const;
const ASTRIDE: readonly IAutoMovieStagingValue[] = SIDES.map((side) => ({ of: `${side}UpperLeg`, axis: "abduction", value: 20 }));
const SLACK = bounded(0.08);
const LEVEL: IAutoMovieDirections = { ...foothold.HOLDS.Sole, turnY: bounded(20) };

/** The ball of a foot in its stirrup. */
function stirrup(side: AutoMovieBodySide): IAutoMovieMotionJoin {
  return { a: onPart("horse", `${side}Stirrup`), b: onPart("a", `${side}ToePads`), hold: propAct.nearly(35) };
}
