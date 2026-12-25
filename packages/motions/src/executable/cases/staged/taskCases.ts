import { AutoMovieArchetypeCar, AutoMovieArchetypeCraftTool, AutoMovieArchetypeKerb, AutoMovieArchetypeRake, AutoMovieArchetypeVacuumCleaner, AutoMovieArchetypeWall, AutoMovieArchetypeWoodStock } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingBody, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { bounded } from "../../../internal/statement/bounded";
import { outOf } from "../../../internal/whole-body/outOf";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import { goesAlong } from "./goesAlong";
import { inCar } from "./inCar";
import { inHand } from "./inHand";
import { knelt } from "./knelt";
import { liesOnBack } from "./liesOnBack";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { propAct } from "./propAct";
import { softThing } from "./softThing";
import { standsUntil } from "./standsUntil";
import { stick } from "./stick";

/**
 * Work with a tool whose end follows a line, a vacuumed floor, a laid brick, a plank between two
 * people, and hands that are placed from a kneel and from the back.
 *
 * All metres and seconds are chosen, except the size of the brick.
 *
 * A bandage is a strip of cloth, and thread and yarn are cords that hang from their needles. What gives way to a tool is not
 * among the bodies, since it would stop the tool: a needle parts the cloth, a hoe parts the soil, and one stitch is a loop of some
 * millimetres.
 */
export function taskCases(): readonly IStagedCase[] {
  return [paints(), hoes(), vacuums(), bandages(), sews(), knits(), laysBrick(), carriesPlank(), worksBelow(), placesPalms()];
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);

/** A tool in the right hand whose end is brought to the first place of its line and then follows it. */
interface ILined extends Pick<companyCase.ICompany, "persons"> {
  readonly things?: () => readonly IPlacedModel[];
  readonly boxes?: readonly IAutoMovieStagingBody[];
  readonly holds: () => readonly IAutoMovieStagingStatement[];
  readonly end: IAutoMovieFrameReference;
  readonly first: IAutoMovieFrameReference;
  readonly stops: readonly [propAct.IStop, ...propAct.IStop[]];
  readonly hold?: IAutoMovieDirections;
  readonly also?: readonly IAutoMovieStagingStatement[];
}

function lined(name: string, { holds, end, first, stops, hold, also = [], ...stage }: ILined): IStagedCase {
  return companyCase(name, {
    ...stage, seconds: 0.3 + 0.7 + 0.3 + stops.reduce((sum, [, seconds]) => sum + seconds, 0) + 0.4,
    does: () => [...holds(), propAct.brings("comes", BEGIN, [propAct.comes(end, first, 0.7, hold ?? propAct.SQUARE)], 0.3), propAct.leads("works", at("comes/end"), end, stops, hold), ...also],
  });
}

/** A slender tool, which runs along its `+Z` to the tip. */
function craftTool(id: string, kind: "paintbrush" | "needle" | "knittingNeedle"): IPlacedModel {
  return inHand.placed(placeModel({ declaration: AutoMovieArchetypeCraftTool.create({ location: here(), id, kind }), at: { x: 0, y: 0, z: 0 } }));
}

/** Between the pads, with the palm over it and the fingers toward the tip. The site that holds it looks down. */
function pinches(id: string, side: "left" | "right" = "right"): readonly IAutoMovieStagingGroup[] {
  return [inHand.pinched(id, { side, site: "grip", out: AXES.down, fingers: AXES.left }), propAct.shapes(`${side} pinches`, STAGE_START, side, FINGERS.pinched, 0.2, null)];
}

/** The hairs go down a wall and stay on it. */
function paints(): IStagedCase {
  const middle = { x: -0.1, y: 1.3, z: 0.65 } as const;
  const on = (x: number, up: number): IAutoMovieFrameReference => outAt({ x: middle.x + x, y: middle.y + up, z: middle.z }, AXES.up, { x: 0, y: -0.4, z: 1 });
  return lined("task-paint-stroke", {
    things: () => [
      craftTool("brush", "paintbrush"), placeModel({ declaration: AutoMovieArchetypeWall.create({ location: here(), id: "wall", kind: "full", height: 2, length: 1.2, thickness: 0.1, mass: 160 }), at: { x: 0, y: 0, z: middle.z + 0.05 }, facing: 180, fixed: true }),
    ],
    holds: () => pinches("brush"), end: onPart("brush", "tip"), first: on(0.05, 0.05), stops: [[on(-0.02, -0.15), 0.9]],
  });
}

/** Metres from the edge of the blade of the hoe to the foot of its handle. */
const HOE: number = 0.1;

/** The blade comes down into the bed, goes through it toward the worker and comes up. */
function hoes(): IStagedCase {
  const [length, blade, radius] = [1.55, onPart("hoe", "face"), 0.014];
  /** Round the handle so many metres above the edge of the blade, the thumb up. */
  const round = (side: AutoMovieBodySide, up: number) => barGrip.join(side, { on: onPart("hoe", "grip"), x: up - (HOE + length) / 2, turn: side === "right" ? 0 : 180, radius });
  // The handle runs down and ahead, and the blade looks down and back at the worker.
  const place = (y: number, z: number): IAutoMovieFrameReference => outAt({ x: -0.1, y, z: 0.8 + z }, { x: 0, y: -0.66, z: -0.75 }, AXES.right);
  return lined("task-hoe-bed", {
    things: () => [inHand.loose(AutoMovieArchetypeRake.create({ location: here(), id: "hoe", kind: "hoe", length, width: 0.16, bladeHeight: HOE, handleDiameter: 2 * radius, mass: 1.2 }))],
    holds: () => [
      inHand.holds("hoe", round("right", length - 0.1)),
      AutoMovieMotionContact.hold({
        ...round("left", length - 0.5), id: "left holds", location: here(), from: STAGE_START, arrives: 0.8, lead: 1, lasts: null, stance: UNSTATED,
      }),
      ...SIDES.map((side) => propAct.shapes(`${side} grips`, STAGE_START, side, FINGERS.gripped, 0.8, null)),
    ],
    end: blade, first: place(0.15, 0.1), hold: propAct.within(12), stops: [[place(0.005, 0), 0.4], [place(0.005, -0.2), 0.6], [place(0.1, -0.22), 0.4]],
    also: [seen.moved(blade, "works/arrival0", "works/arrival1", { most: -0.19 }, AXES.ahead)],
  });
}

/** One hand sends the head of the cleaner out along the floor and draws it back. */
function vacuums(): IStagedCase {
  const [stroke, head] = [0.35, onPart("cleaner", "floorHead")];
  const { REFERENCE } = AutoMovieArchetypeVacuumCleaner;
  return companyCase("task-vacuum-stroke", {
    seconds: 3.2,
    things: () => {
      const { body, ...model } = placeModel({ declaration: AutoMovieArchetypeVacuumCleaner.create({ location: here(), id: "cleaner", ...REFERENCE }, 1), at: { x: -0.2, y: 0, z: 0.75 } });
      return [{ ...model, body: { ...body, start: { ...body.start!, values: [{ of: "neckHinge", value: 40 }] } } }];
    },
    does: () => [
      inHand.round("right", "cleaner", "grip", REFERENCE.handleDiameter / 2), propAct.shapes("grips", STAGE_START, "right", FINGERS.gripped, 0.3, null),
      propAct.slides({ id: "goes", from: BEGIN, on: shifted(onPart("ground", "top"), { x: -0.2, z: 0.75 }), end: head, arrives: 0.4, tilt: 3, points: [[0, 0], [0, stroke, 0.9], [0, 0, 0.7]] }),
      seen.moved(head, "goes/begin", "goes/end", { least: -0.02, most: 0.02 }, AXES.ahead),
    ],
  });
}

/** Somebody holds out the left forearm. The roll goes over the top of it, never into it, and comes down on its other side. */
function bandages(): IStagedCase {
  const [limb, roll, way, wide, strip] = [0.04, 0.018, 0.065, 0.04, 0.3];
  // Level and to the other person, its `+Y` runs back to the elbow and its `+Z` looks up. The middle of the bandage is so many metres toward the hand.
  const [forearm, middle] = [onPart("b", "leftLowerArm"), -0.14];
  const round = (degrees: number): IAutoMovieFrameReference => {
    const angle: number = (degrees * Math.PI) / 180;
    return outAt({ x: -way * Math.sin(angle), y: middle + 0.1, z: way * Math.cos(angle) }, AXES.up, AXES.back, forearm);
  };
  /** The bandage begins below the limb, at its far end, and runs to the right. */
  const below = (along: number): IAutoMovieFrameReference => outAt({ x: 0, y: middle + 0.07 + along, z: -limb - 0.001 }, AXES.ahead, AXES.left, forearm);
  const fast = (end: "Left" | "Right", along: number) => [
    propAct.joins(`the begin is fast ${end}`, STAGE_START, { a: onPart("bandage", `near${end}`), b: below(along), hold: propAct.ANYHOW }, null),
    propAct.joins(`the roll has it ${end}`, STAGE_START, { a: onPart("bandage", `far${end}`), b: shifted(onPart("roll", "middle"), { y: 0.02 + along, z: roll * Math.SQRT1_2 }), hold: propAct.ANYHOW, closes: 0.6 }, null),
  ];
  return lined("task-wrap-bandage", {
    persons: [{ id: "a" }, { id: "b", at: { x: 0.13, y: 0, z: 0.67 }, facing: 180 }],
    boxes: [
      // The model of a bandage roll lies on a flat tail of its own, and here the tail is the strip that goes round the limb.
      stick.loose(stick({ id: "roll", radius: roll * Math.SQRT1_2, length: 0.1, mass: 0.03 })),
      softThing.cloth({ id: "bandage", width: wide, length: strip, matter: "gauze", in: below(0), at: { x: 0, y: 0, z: strip / 2 } }),
    ],
    holds: () => [
      AutoMovieMotionContact.hold({
        id: "b holds out the arm", location: here(), from: STAGE_START, lead: 0, a: outAt(limbs.arms({ x: 0.31, y: 0.4, z: 0.22 }, "b"), AXES.back, AXES.up, held(onPart("b"), STAGE_START)), b: forearm, hold: propAct.nearly(10), lasts: null, stance: UNSTATED,
      }),
      ...fast("Left", wide / 2), ...fast("Right", -wide / 2),
      // The far end of the roll looks along the limb, and the hand has the near one.
      inHand.pinched("roll", { at: { x: 0, y: -0.03, z: 0 }, out: AXES.back, fingers: AXES.up }), propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.2, null),
    ],
    end: onPart("roll", "top"), first: round(-160), hold: propAct.nearly(20), stops: [[round(-80), 0.3], [round(0), 0.3], [round(80), 0.3], [round(160), 0.3]],
    also: [seen.past(onPart("roll", "top"), shifted(forearm, { y: middle }), AXES.up, "works/arrival1", { least: 0.045 })],
  });
}

/** A cord that hangs down from a place, which a needle then draws to itself. */
function hangs(id: "thread" | "yarn", from: IAutoMovieVector3): IAutoMovieStagingBody {
  return softThing.cord({ id, matter: id, from, to: { ...from, y: from.y - 0.4 }, sites: { end: 0 } });
}
function hung(id: string, on: IAutoMovieFrameReference): IAutoMovieStagingStatement {
  return propAct.joins(`${id} hangs`, STAGE_START, { a: onPart(id, "end"), b: on, hold: propAct.ANYHOW, closes: 0.5 }, null);
}

/** The point goes through the cloth, under it, out of it again and draws the thread up. */
function sews(): IStagedCase {
  const on = (y: number, z: number): IAutoMovieFrameReference => outAt({ x: -0.05, y: 1.15 + y, z: 0.3 + z }, AXES.up, { x: 0, y: -0.3, z: 1 });
  return lined("task-sew-stitch", {
    things: () => [craftTool("needle", "needle")], boxes: [hangs("thread", { x: -0.2, y: 1, z: 0.2 })], holds: () => [...pinches("needle"), hung("thread", onPart("needle", "eye"))], end: onPart("needle", "tip"), first: on(0.02, 0), hold: propAct.nearly(35),
    stops: [[on(-0.003, 0.005), 0.3], [on(-0.006, 0.012), 0.3], [on(0, 0.02), 0.3], [on(0.06, 0.05), 0.4]],
    also: [seen.moved(onPart("needle", "tip"), "works/arrival2", "works/arrival3", { least: 0.055 }, AXES.up)],
  });
}

/** The working needle goes through every mark of a stitch about the tip of a needle that the other hand keeps still. */
function knits(): IStagedCase {
  const tip = { x: 0, y: 1.15, z: 0.42 } as const;
  const [resting, working] = [{ x: -1, y: 0, z: 1 }, { x: 1, y: 0, z: 1 }] as const satisfies readonly IAutoMovieVector3[];
  // Metres to the side, up and along the resting needle from its tip.
  const about = (side: number, up: number, along: number): IAutoMovieFrameReference =>
    outAt({ x: tip.x + (side - along) * Math.SQRT1_2, y: tip.y + up, z: tip.z + (side + along) * Math.SQRT1_2 }, AXES.up, working);
  const [rests, works] = [onPart("resting", "tip"), onPart("needle", "tip")];
  return lined("task-knit-stitch", {
    things: () => [craftTool("resting", "knittingNeedle"), craftTool("needle", "knittingNeedle")], boxes: [hangs("yarn", { x: 0.2, y: 1, z: 0.25 })],
    holds: () => [hung("yarn", onPart("resting", "stitch")), ...pinches("resting", "left"), ...pinches("needle"), propAct.keeps("keeps", BEGIN, propAct.comes(rests, outAt(tip, AXES.up, resting), 0.6, propAct.SQUARE))],
    end: works, first: about(0.02, 0.03, -0.04), stops: [[about(0, 0.005, -0.02), 0.3], [about(0.008, 0.01, -0.018), 0.3], [about(0, 0.02, -0.03), 0.3], [about(0, 0.04, 0.01), 0.3]],
    also: [seen.apart(works, rests, ["works/arrival0", "works/arrival1"], { most: 0.03 })],
  });
}

/**
 * A brick comes down flat on its bed and stays there.
 *
 * @reference BS EN 771-1
 */
function laysBrick(): IStagedCase {
  const half = { x: 0.05125, y: 0.0325, z: 0.1075 } as const;
  const course = { x: 0, y: 0.93, z: 0.45 } as const;
  return companyCase("task-set-brick", {
    seconds: 2.6, boxes: [{ ...stick.loose(placeBox({ id: "brick", half, mass: 2.2, at: course })) }],
    things: () => [placeModel({ declaration: AutoMovieArchetypeWall.create({ location: here(), id: "wall", kind: "low", height: course.y, length: 1, thickness: 2 * half.x, mass: 180 }), at: { ...course, y: 0 }, fixed: true })],
    does: () => [
      inHand.pinched("brick", { at: { x: 0, y: half.y, z: 0 }, before: { y: 0.005, z: 0.03 } }, at("lays/leaves")), propAct.shapes("grips", STAGE_START, "right", FINGERS.cupped, 0.2, at("lays/leaves")),
      propAct.puts({ id: "lays", from: BEGIN, thing: "brick", base: "bottom", on: shifted(onPart("wall", "top"), { x: -0.2, z: -half.x }), arrives: 1.1, releases: 0.3, clear: 0.05 }),
      seen.moved(onPart("brick"), "lays/leaves", "lays/end", { most: 0.002 }),
    ],
  });
}

/** Two people keep a square timber level between them by its ends and walk it to its place. */
function carriesPlank(): IStagedCase {
  const [grip, radius, aside] = [0.45, 0.02, 0.65];
  const gait = { step: 0.3, steps: 3, seconds: 0.6 } as const;
  const plank = shifted(onPart("plank"), { y: radius });
  const place = { x: 0, y: 0.95, z: 0.33 } as const;
  const hand = (person: "a" | "b") => barGrip.join(person === "a" ? "left" : "right", { person, on: plank, x: person === "a" ? -grip : grip, radius });
  return companyCase("task-carry-plank", {
    seconds: 1 + goesAlong.lasts(gait) + 0.7, persons: [{ id: "a", at: { x: -aside, y: 0, z: 0 }, moves: true }, { id: "b", at: { x: aside, y: 0, z: 0 }, moves: true }],
    things: () => [inHand.loose(AutoMovieArchetypeWoodStock.create({ location: here(), id: "plank", kind: "board", length: 2 * grip + 0.1, width: 2 * radius, thickness: 2 * radius, mass: 0.8 }))],
    does: () => [
      ...(["a", "b"] as const).flatMap((person) => [standsUntil(person, at(`${person} goes/begin`)), goesAlong({ ...gait, person, id: `${person} goes`, from: at(STAGE_START.id, 1) })]),
      inHand.holds("plank", hand("a")), AutoMovieMotionContact.hold({ ...hand("b"), id: "b holds", location: here(), from: STAGE_START, lead: 1, lasts: null, stance: UNSTATED }),
      propAct.shapes("a grips", STAGE_START, "left", FINGERS.gripped, 0.2, null),
      propAct.brings("levels", STAGE_START, [comesTo(plank, worldAt(place), 0.3)], at("a goes/begin")),
      // It rides along with the hips of the one, level.
      propAct.keeps("rides", at("levels/end"), { ...comesTo(plank, { type: "offset", from: onPart("a"), by: { position: { x: aside, y: 0, z: place.z }, rotation: turnedBy("y", 0) } }, 0.4), hold: { ...propAct.SQUARE, y: bounded(0.05) } }),
    ],
  });
}

/** Somebody on the back between the two runways of a car that stands high has the palm up against its floor over the shoulder, and then the arm is down again. */
function worksBelow(): IStagedCase {
  const raised = 0.45;
  /** The lower side of the floor, which is so many metres thick. */
  const under: number = raised + AutoMovieArchetypeCar.FLOOR - AutoMovieArchetypeCar.BUILD.sheet.floor;
  const runway = (side: "left" | "right"): IPlacedModel => placeModel({
    declaration: AutoMovieArchetypeKerb.create({ location: here(), id: `${side}Runway`, form: { name: "runway", bedded: false }, height: raised, length: 0.4, depth: 5, mass: 2000 }), at: { x: 0.77 * outOf(side), y: 0, z: -2.5 }, fixed: true,
  });
  return companyCase("task-work-under-car", {
    seconds: 3, persons: [], things: (person) => [liesOnBack.placed({ id: "a", person, at: { x: 0, y: 0, z: 0 } }), inCar.sedan("button", [], { x: 0, y: raised, z: 0 }), runway("left"), runway("right")],
    does: () => [
      liesOnBack.stays("a"), propAct.shapes("opens", BEGIN, "right", FINGERS.flat, 0.4, at("pushes/end")),
      propAct.presses("pushes", BEGIN, "rightPalm", [[outAt({ x: -0.2, y: under, z: -0.45 }, AXES.down, AXES.ahead), 0.8, 0.6]], { hold: propAct.nearly(20), clear: 0.05 }), propAct.home(at("pushes/end"), "right", 0.8),
      seen.past("rightPalm", "sternum", AXES.up, ["pushes/contact0", "pushes/leave0"], { least: limbs.arm(0.52) }),
    ],
  });
}

/** From the knees both palms go down one on the other, and stay. */
function placesPalms(): IStagedCase {
  return knelt("task-cpr-reach", "one", {
    seconds: 1.7,
    does: (from) => [
      propAct.shapes("flat", from, "left", FINGERS.flat, 0.5, null), propAct.shapes("flat too", from, "right", FINGERS.flat, 0.5, null),
      propAct.brings("places", from, [
        comesTo(onPart("a", "leftPalm"), outAt({ x: 0, y: 0.6, z: 0 }, AXES.down, AXES.ahead), 0.7), propAct.comes(onPart("a", "rightPalm"), facing(onPart("a", "leftHandBack")), 0.7, propAct.nearly(25)),
      ], 0.8),
      seen.past("rightPalm", "leftPalm", AXES.up, ["places/brought", "places/end"], { least: limbs.arm(0.026) }),
    ],
  });
}
