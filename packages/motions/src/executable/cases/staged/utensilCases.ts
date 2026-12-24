import { AutoMovieArchetypeChopsticks, AutoMovieArchetypeFork, AutoMovieArchetypeScissors, AutoMovieArchetypeSpoon, AutoMovieArchetypeTableKnife, AutoMovieArchetypeWheelService } from "@automovie/archetypes";
import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingBody, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_LOCATION } from "../../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { floorTool } from "./floorTool";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { jointKept } from "./jointKept";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { stick } from "./stick";
import { tableAt } from "./tableAt";
import { thingStays } from "./thingStays";
import { triggerPulled } from "./triggerPulled";
import { workBench } from "./workBench";

/**
 * Tools that are used once: scissors, chopsticks, a knife with a fork, a spoon, a lid and a cap, a
 * wrench, a jack, a wheel, a drill, a mop and a broom.
 *
 * All metres, degrees and seconds are chosen. A free hand works before the chest of whoever plays
 * the case, and a bench, a hub and the floor are where they are.
 * A lid and a cap rise on their thread as they turn. A nut turns on the axle of its model alone.
 */
export function utensilCases(): readonly IStagedCase[] {
  return [
    snips(), pinches(), cuts(), scoops(), opens("jar", { length: 0.11, radius: 0.045, mass: 0.35 }, { radius: 0.05, mass: 0.05 }), opens("bottle", { length: 0.22, radius: 0.035, mass: 0.5 }, { radius: 0.015, mass: 0.01 }),
    turnsFastener("utensil-turn-fastener", 45, 0.8, 1), turnsFastener("utensil-wrench-turn", 60, 0.7, 2), cranksJack(), reseatsWheel(), drills(), cleansFloor("mop"), cleansFloor("broom"),
  ];
}

const { ANYHOW, SQUARE, nearly, within, worked } = propAct;
const { REFERENCE } = AutoMovieArchetypeWheelService;
const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);

/** The chest as it was at the begin. The person faces ahead, so its axes are those of the world. */
const CHEST: IAutoMovieFrameReference = held(onPart("a", "chest"), STAGE_START);
const before = (x: number, y: number, z: number): IAutoMovieFrameReference => shifted(CHEST, { x, y, z });

/** Scissors point ahead with the thumb above. The thumb opens and closes them while the hand stays. */
function snips(): IStagedCase {
  const [finger, thumb] = [onPart("scissors", "fingerRing"), onPart("scissors", "thumbRing")];
  return companyCase("utensil-snip", {
    seconds: 2.2, things: () => [inHand.loose(AutoMovieArchetypeScissors.create({ location: here(), id: "scissors" }))],
    does: () => [
      // The fingers go through the ring from the side of the palm.
      inHand.pinched("scissors", { site: "fingerRing", out: AXES.down, fingers: AXES.left, before: { y: 0.04, z: 0.07 } }),
      propAct.shapes("holds", STAGE_START, "right", { Index: FINGERS.rounded.Index, Middle: FINGERS.rounded.Middle, Ring: FINGERS.rounded.Ring, Little: FINGERS.rounded.Little }, 0.2, null),
      propAct.keeps("comes", BEGIN, propAct.comes(onPart("scissors"), outAt({ x: -0.12, y: -0.12, z: 0.35 }, AXES.left, AXES.ahead, CHEST), 0.7, within(10))),
      jointKept("scissors", "pivot", 0, { until: at("snips/contact") }),
      propAct.drives({ id: "snips", from: at("comes/arrival"), join: { a: thumb, b: facing(onPart("a", "rightThumbPad")), hold: ANYHOW }, joint: ["scissors", "pivot"], arrives: 0.2, values: [[25, 0.3], [25, 0.1], [0, 0.3]], lasts: 0.2 }),
      seen.apart(finger, thumb, "snips/value0", { least: 0.05 }), seen.apart(finger, thumb, "snips/value2", { most: 0.035 }), seen.moved("rightPalm", "snips/contact", "snips/value2", { most: limbs.arm(0.034) }),
    ],
  });
}

/** The index lets the upper stick close on the lower one and opens it again. */
function pinches(): IStagedCase {
  const [index, closed] = [onPart("chopsticks", "index"), 12];
  return companyCase("utensil-chopsticks", {
    seconds: 2.6, things: () => [inHand.loose(AutoMovieArchetypeChopsticks.create({ location: here(), id: "chopsticks" }), [{ of: "pinch", value: 0 }])],
    does: () => [
      inHand.pinched("chopsticks", { site: "grip", fingers: AXES.left }), propAct.shapes("holds", STAGE_START, "right", { Thumb: FINGERS.pinched.Thumb, Middle: FINGERS.rounded.Middle, Ring: FINGERS.pinched.Ring, Little: FINGERS.pinched.Little }, 0.2, null),
      propAct.keeps("comes", BEGIN, propAct.comes(onPart("chopsticks"), outAt({ x: -0.14, y: -0.2, z: 0.25 }, AXES.down, { x: 0.3, y: -0.4, z: 0.85 }, CHEST), 0.7, within(15))),
      jointKept("chopsticks", "pinch", 0, { until: at("pinches/contact") }),
      propAct.drives({ id: "pinches", from: at("comes/arrival"), join: { a: index, b: facing(onPart("a", "rightIndexPad")), hold: ANYHOW }, joint: ["chopsticks", "pinch"], arrives: 0.2, values: [[closed, 0.3], [closed, 0.3], [0, 0.4]], lasts: 0.2 }),
      seen.moved(index, "pinches/contact", "pinches/value0", { least: 0.004 }), seen.moved(index, "pinches/contact", "pinches/value2", { most: 0.003 }),
    ],
  });
}

/** The fork holds the food down while the blade is drawn ahead beside it. */
function cuts(): IStagedCase {
  const [blade, tines] = [onPart("knife", "face"), onPart("fork", "face")];
  const drawn = (y: number, z: number): IAutoMovieFrameReference => outAt({ x: -0.01, y: workBench.TOP + y, z: 0.42 + z }, AXES.down, AXES.left);
  return companyCase("utensil-cutlery", {
    seconds: 2.4, boxes: [workBench()],
    things: () => [
      inHand.loose(AutoMovieArchetypeTableKnife.create({ location: here(), id: "knife", model: "eichenlaub", gripDiameter: 0.0095 }, 1)),
      inHand.loose(AutoMovieArchetypeFork.create({ location: here(), id: "fork", blade: 0.045, bladeWidth: 0.025, gripDiameter: 0.0095 }, 1)),
    ],
    does: () => [
      inHand.round("right", "knife", "grip", 0.00475), inHand.round("left", "fork", "grip", 0.00475, { turn: 180 }), propAct.shapes("right grips", STAGE_START, "right", FINGERS.gripped, 0.2, null), propAct.shapes("left grips", STAGE_START, "left", FINGERS.gripped, 0.2, null),
      propAct.keeps("fork comes", BEGIN, propAct.comes(tines, outAt({ x: 0.02, y: workBench.TOP + 0.01, z: 0.42 }, { x: 0, y: -0.8, z: 0.6 }, { x: 0, y: 0.6, z: 0.8 }), 0.8, nearly(10))),
      propAct.leads("cuts", BEGIN, blade, [[drawn(0.02, 0), 0.8], [drawn(0.01, 0.04), 0.8]], within(20)),
      seen.moved(blade, "cuts/arrival0", "cuts/arrival1", { least: 0.035, most: 0.045 }, seen.AHEAD), seen.moved(tines, "cuts/arrival0", "cuts/arrival1", { most: 0.005 }),
    ],
  });
}

/** The spoon goes ahead under a crumb with its bowl tipped down, and lifts it level. */
function scoops(): IStagedCase {
  const [half, bowl, crumb] = [0.004, shifted(onPart("spoon"), { y: 0.13 }), { x: -0.1, z: 0.44 }];
  const place = (y: number, z: number, tipped: number): IAutoMovieFrameReference => {
    const angle: number = (tipped * Math.PI) / 180;
    return outAt({ x: crumb.x, y: workBench.TOP + y, z: crumb.z + z }, { x: 0, y: -Math.sin(angle), z: Math.cos(angle) }, { x: 0, y: Math.cos(angle), z: Math.sin(angle) });
  };
  return companyCase("utensil-scoop", {
    seconds: 2.7, boxes: [workBench(), placeBox({ id: "crumb", half: { x: half, y: half, z: half }, mass: 0.005, at: workBench.place(crumb.x, crumb.z, half) })],
    things: () => [inHand.loose(AutoMovieArchetypeSpoon.create({ location: here(), id: "spoon", length: 0.15, bowl: 0.04, gripDiameter: 0.0095, mass: 0.04 }))],
    does: () => [
      inHand.round("right", "spoon", "grip", 0.00475), propAct.shapes("grips", STAGE_START, "right", FINGERS.gripped, 0.2, null), thingStays("crumb", at("scoops/arrival1")),
      propAct.leads("scoops", BEGIN, bowl, [[place(0.012, -0.03, 12), 0.8], [place(0.008, 0, 12), 0.5], [place(0.09, 0, 0), 0.4]], within(8)),
      propAct.joins("crumb rides", at("scoops/arrival1"), { a: facing(onPart("crumb", "bottom")), b: outAt({ x: 0, y: 0.13, z: 0 }, AXES.ahead, AXES.up, onPart("spoon")) }, null),
      seen.moved(onPart("crumb"), "scoops/arrival1", "scoops/arrival2", { least: 0.07 }, seen.UP),
    ],
  });
}

/** The left hand holds a vessel while the right one sets its lid on, turns it to the left and lifts it. */
function opens(name: "jar" | "bottle", vessel: IRound, lid: Omit<IRound, "length">): IStagedCase {
  const [mouth, rim] = [onPart(name, "top"), facing(onPart("lid", "bottom"))];
  const over = (y: number, degrees: number): IAutoMovieFrameReference => shifted(mouth, { y }, turnedBy("y", degrees));
  const threaded = during(at("opens/arrival1"), at("opens/arrival2"));
  const wide: boolean = lid.radius > 0.03;
  /** Metres by which it rises until it has turned from one place to the other. */
  const risen: number = (PITCH * 60) / 360;
  return companyCase(`utensil-open-${name}`, {
    seconds: 0.3 + 0.7 + 0.25 + 0.6 + 0.35 + 0.4, boxes: [stick.loose(stick({ id: name, ...vessel })), stick.loose(stick({ id: "lid", length: 0.02, ...lid }))],
    does: () => [
      inHand.holds(name, barGrip.join("left", { on: outAt({ x: 0, y: 0, z: 0 }, AXES.left, AXES.back, onPart(name, "middle")), radius: vessel.radius })), propAct.shapes("left holds", STAGE_START, "left", FINGERS.cupped, 0.2, null),
      // The fingers are round a lid with the palm over it, and three pads are on a cap.
      inHand.holds("lid", worked(gripOf({ on: onPart("lid", "top"), ...(wide ? { before: { y: 0.035, z: 0.05 } } : {}) }))), propAct.shapes("right holds", STAGE_START, "right", wide ? FINGERS.rounded : FINGERS.pinched, 0.2, null),
      propAct.keeps("comes", BEGIN, propAct.comes(mouth, before(0.04, -0.12, 0.32), 0.7, nearly(10))),
      propAct.leads("opens", BEGIN, rim, [[over(0.04, -30), 0.7], [over(0, -30), 0.25], [over(risen, 30), 0.6], [over(0.04, 30), 0.35]], within(4)),
      {
        type: "relation", id: "on the thread", location: here(), during: threaded, meet: "frames", a: mouth, b: rim,
        hold: { x: { type: "held", value: 0 }, y: { type: "open" }, z: { type: "held", value: 0 }, turnX: { type: "held", value: 0 }, turnY: { type: "open" }, turnZ: { type: "held", value: 0 } },
      },
      {
        type: "coupling", id: "thread", location: here(), during: threaded,
        // It begins with the lid seated at 30 degrees to the right.
        tie: { type: "sum", terms: [{ coordinate: { type: "direction", relation: "on the thread", direction: "y" }, factor: 1 }, { coordinate: { type: "direction", relation: "on the thread", direction: "turnY" }, factor: -PITCH / 360 }], range: { least: (PITCH * 30) / 360, most: (PITCH * 30) / 360 } },
      },
      seen.apart(rim, mouth, ["opens/arrival1", "opens/arrival2"], { most: 0.005 }), seen.apart(rim, mouth, "opens/arrival3", { least: 0.035 }),
    ],
  });
}

/** Metres by which a lid rises in a whole turn. */
const PITCH: number = 0.006;

/** Metres and kilograms of something round. */
interface IRound {
  readonly length: number;
  readonly radius: number;
  readonly mass: number;
}

/** A wrench is set on a nut whose axle looks at the person, and turns it to the left, once or again after it was set back. */
function turnsFastener(name: string, degrees: number, seconds: number, throws: 1 | 2): IStagedCase {
  const [nut, socket, half, clear] = [onPart("nut", "drive"), onPart("wrench", "drive"), degrees / 2, 0.04];
  // The place on the nut turns with it, so what is stated against it counts from the head.
  const over = (y: number, turned: number): IAutoMovieFrameReference => shifted(nut, { y }, turnedBy("y", turned));
  const turns = (id: string, from: string, seat: number, value: number): IAutoMovieStagingStatement =>
    propAct.drives({ id, from: at(from), join: { a: over(0, seat), b: socket, hold: SQUARE }, joint: ["nut", "turn"], arrives: 0.25, values: [[value, seconds]], lasts: 0.05 });
  const turnedTo = (moment: string, value: number): IAutoMovieStagingStatement => promised(`the nut is at ${value}`, here(), at(moment), { type: "coordinate", coordinate: { body: "nut", of: "turn" } }, { least: value - 2, most: value + 2 });
  return companyCase(name, {
    seconds: 0.3 + 0.7 + throws * (0.3 + seconds) + (throws - 1) * 0.8 + 0.3 + 0.3,
    things: () => [
      inHand.lying(AutoMovieArchetypeWheelService.createFastener({ location: here(), id: "nut", mass: 0.1 }), { at: { x: -0.05, y: 1.05, z: 0.7 }, facing: 90, fixed: true, values: [{ of: "turn", value: 0 }] }),
      inHand.loose(AutoMovieArchetypeWheelService.createWrench({ location: here(), id: "wrench", mass: 0.9 })),
    ],
    does: () => [
      inHand.round("right", "wrench", "grip", REFERENCE.barRadius), propAct.shapes("grips", STAGE_START, "right", FINGERS.gripped, 0.2, null),
      jointKept("nut", "turn", 0, { until: at("turns/contact") }), propAct.leads("nears", BEGIN, socket, [[over(clear, -half), 0.7]], within(5)), turns("turns", "nears/arrival0", -half, degrees), turnedTo("turns/value0", degrees),
      ...(throws === 1
        ? [propAct.leads("leaves", at("turns/end"), socket, [[over(clear, half - degrees), 0.3]], within(5)), jointKept("nut", "turn", degrees, { from: at("turns/end") })]
        : [
          propAct.leads("sets back", at("turns/end"), socket, [[over(clear, half - degrees), 0.3], [over(clear, -half - degrees), 0.4]], within(5)),
          // The nut stays where the first throw left it.
          AutoMovieMotionPosture.play({ id: "nut rests", location: here(), from: at("turns/end"), body: "nut", pace: { type: "keyed" }, keys: [{ when: 0, values: [{ of: "turn", value: degrees }] }, { when: at("turns again/contact"), values: [{ of: "turn", value: degrees }] }] }),
          turns("turns again", "sets back/arrival1", -half - degrees, 2 * degrees), turnedTo("turns again/value0", 2 * degrees),
          propAct.leads("leaves", at("turns again/end"), socket, [[over(clear, half - 2 * degrees), 0.3]], within(5)), jointKept("nut", "turn", 2 * degrees, { from: at("turns again/end") }),
        ]),
      seen.apart(socket, nut, "leaves/arrival0", { least: clear - 0.005 }),
    ],
  });
}

/** The crank of a jack is turned by its handle, and the saddle rises by as large a share of its lift. */
function cranksJack(): IStagedCase {
  const [turned, place] = [150, { x: -0.2, y: 0.85, z: 0.45 }];
  const rises: number = (REFERENCE.jackRise * turned) / 360;
  return companyCase("utensil-crank-jack", {
    seconds: 2.9, boxes: [tableAt(place)], things: () => [inHand.lying(AutoMovieArchetypeWheelService.createJack({ location: here(), id: "jack", mass: 4.8 }), { at: place, facing: 180, fixed: true, values: [{ of: "turn", value: 0 }] })],
    does: () => [
      jointKept("jack", "turn", 0, { until: at("cranks/contact") }), propAct.shapes("grips", BEGIN, "right", FINGERS.gripped, 0.7, at("cranks/end")),
      propAct.drives({ id: "cranks", from: BEGIN, join: barGrip.join("right", { on: onPart("jack", "grip"), radius: REFERENCE.crankGripRadius, turn: 180 }), joint: ["jack", "turn"], arrives: 0.7, values: [[turned, 0.9]], lasts: 0.1 }),
      propAct.home(at("cranks/end"), "right", 0.6), jointKept("jack", "turn", turned, { from: at("cranks/end") }),
      seen.moved(onPart("jack", "saddle"), "cranks/contact", "cranks/value0", { least: rises - 0.002, most: rises + 0.002 }, seen.UP),
    ],
  });
}

/** Both palms take a wheel by its tyre, draw it off its hub toward the person, hold it and set it back. */
function reseatsWheel(): IStagedCase {
  const [hub, wheel, place, out] = [onPart("hub", "mount"), onPart("wheel", "mount"), { x: 0, y: 0.95 - REFERENCE.radius, z: 0.62 }, 0.08];
  const off = (metres: number): IAutoMovieFrameReference => shifted(hub, { y: metres });
  return companyCase("utensil-reseat-wheel", {
    seconds: 0.3 + 0.6 + 0.2 + 0.7 + 0.35 + 0.7 + 0.2 + 0.7,
    things: () => [
      inHand.lying(AutoMovieArchetypeWheelService.createHub({ location: here(), id: "hub", mass: 5 }), { at: place, facing: 90, fixed: true }),
      inHand.lying(AutoMovieArchetypeWheelService.createWheel({ location: here(), id: "wheel", mass: 12 }), { at: place, facing: 90 }),
    ],
    does: () => [
      // The fingers go ahead over the tread, whose upright is the length of the site.
      ...propAct.steadies("left takes", "left", BEGIN, worked(gripOf({ side: "left", on: onPart("wheel", "gripLeft"), fingers: AXES.back, before: { y: 0.005 } })), 0.6, at("goes/arrival2", 0.2)),
      ...propAct.steadies("right takes", "right", BEGIN, worked(gripOf({ side: "right", on: onPart("wheel", "gripRight"), before: { y: 0.005 } })), 0.6, at("goes/arrival2", 0.2)),
      propAct.joins("wheel sits", STAGE_START, { a: wheel, b: hub }, at("goes/begin")), propAct.joins("wheel sits again", at("goes/arrival2"), { a: wheel, b: hub }, null),
      propAct.leads("goes", at("right takes/contact", 0.2), wheel, [[off(out), 0.7], [off(out), 0.35], [off(0), 0.7]]),
      seen.moved(wheel, "goes/begin", "goes/arrival0", { least: out - 0.005, most: out + 0.005 }, AXES.back), seen.moved(wheel, "goes/begin", "goes/arrival2", { most: 0.003 }),
    ],
  });
}

/** The index draws the trigger of a drill, which is fed ahead and taken back. */
function drills(): IStagedCase {
  const [ready, fed] = [{ x: -0.12, y: -0.12, z: 0.32 }, 0.012];
  const drill: IAutoMovieFrameReference = onPart("drill");
  const place = (ahead: number): IAutoMovieFrameReference => before(ready.x, ready.y, ready.z + ahead);
  return companyCase("utensil-drill", {
    seconds: 2.9, boxes: [drillBody()],
    does: () => [
      inHand.holds("drill", barGrip.join("right", { on: outAt({ x: 0, y: GRIP, z: 0 }, AXES.back, AXES.right, drill), radius: 0.02 })), propAct.shapes("grips", STAGE_START, "right", triggerPulled.HAND, 0.2, null),
      jointKept("drill", "trigger", 0, { until: at("pulls/contact") }), propAct.brings("comes", BEGIN, [propAct.comes(drill, place(0), 0.7, within(5))], at("pulls/value0")),
      propAct.drives({ id: "pulls", from: at("comes/brought"), join: { a: onPart("drill", "triggerPad"), b: facing(onPart("a", "rightIndexPad")), hold: nearly(45) }, joint: ["drill", "trigger"], arrives: 0.2, values: [[TRIGGER, 0.3], [TRIGGER, at("feeds/arrival1")], [0, 0.2]], lasts: 0.05 }),
      propAct.leads("feeds", at("pulls/value0"), drill, [[place(fed), 0.6], [place(0), 0.4], [place(0), 0.3]], within(5)),
      seen.moved(onPart("drill", "tip"), "pulls/value0", "feeds/arrival0", { least: fed - 0.002, most: fed + 0.002 }, seen.AHEAD),
    ],
  });
}

/** A drill with an upright grip, a barrel along `+Z` and a trigger that slides back by two millimetres. Its origin is below the grip. */
function drillBody(): IAutoMovieStagingBody {
  const level = turnedBy("y", 0);
  const ahead = turnedBy("x", 90);
  const mass = (kilograms: number, centre: IAutoMovieVector3, radius: number) => {
    const moment: number = kilograms * radius ** 2;
    return { mass: kilograms, centre, products: { x: 0, y: 0, z: 0 }, moments: { x: moment, y: moment, z: moment } };
  };
  return {
    id: "drill", location: STAGE_LOCATION,
    rig: {
      type: "rig", id: "drill", location: STAGE_LOCATION, materials: [{ id: "plastic", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        {
          id: "body", mass: mass(1.19, { x: 0, y: 0.1, z: 0.03 }, 0.07),
          solids: [
            { kind: "capsule", id: "grip", material: "plastic", radius: 0.02, halfLength: 0.04, transform: { position: { x: 0, y: GRIP, z: 0 }, rotation: level } },
            { kind: "capsule", id: "barrel", material: "plastic", radius: 0.03, halfLength: 0.08, transform: { position: { x: 0, y: 0.13, z: 0.06 }, rotation: ahead } },
          ],
        },
        { id: "trigger", mass: mass(0.01, { x: 0, y: 0, z: 0 }, 0.005), solids: [{ kind: "box", id: "pad", material: "plastic", halfExtents: { x: 0.005, y: 0.01, z: 0.004 }, transform: { position: { x: 0, y: 0, z: -0.004 }, rotation: level } }] },
      ],
      joints: [{
        id: "trigger", parent: "body", child: "trigger", frame: { position: { x: 0, y: 0.085, z: 0.03 }, rotation: level },
        motion: { type: "axes", axes: [{ id: "draw", motion: "slide", direction: { x: 0, y: 0, z: -1 }, range: { least: 0, most: TRIGGER }, rest: 0 }] },
      }],
      sites: [
        { id: "tip", material: "plastic", on: { type: "link", id: "body", frame: { position: { x: 0, y: 0.13, z: 0.2 }, rotation: ahead } }, surface: { type: "point" } },
        { id: "triggerPad", material: "plastic", on: { type: "link", id: "trigger", frame: { position: { x: 0, y: 0, z: 0 }, rotation: ahead } }, surface: { type: "point" } },
      ],
    },
  };
}

/** Metres from the foot of the drill to the middle of its grip, and by which its trigger moves. */
const GRIP: number = 0.06;
const TRIGGER: number = 0.002;

/** The head goes ahead over the floor and back while the shaft comes up and leans again. */
function cleansFloor(kind: floorTool.IKind): IStagedCase {
  const [near, stroke, head] = [0.55, 0.3, onPart(kind, "face")];
  return companyCase(`utensil-${kind === "mop" ? "mop" : "sweep"}`, {
    seconds: 2.5, things: () => [floorTool.thing(kind)],
    does: () => [
      ...floorTool.holds(kind), ...floorTool.strokes(kind, "cleans", BEGIN, [[0, near, 35, 0.6], [0, near + stroke, 25, 0.7], [0, near, 35, 0.5]]),
      seen.moved(head, "cleans/contact", "cleans leans/arrival1", { least: stroke - 0.02, most: stroke + 0.02 }, seen.AHEAD), seen.moved(head, "cleans/contact", "cleans/end", { most: 0.02 }),
    ],
  });
}
