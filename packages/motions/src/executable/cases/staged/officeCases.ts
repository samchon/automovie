import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import {
  AutoMovieArchetypeBag, AutoMovieArchetypeBoard, AutoMovieArchetypeBook, AutoMovieArchetypeComputerMouse, AutoMovieArchetypeDeskTools, AutoMovieArchetypeDrawerUnit, AutoMovieArchetypeLaptop, AutoMovieArchetypePaper,
  AutoMovieArchetypePen, AutoMovieArchetypePresentationTools, AutoMovieArchetypeStylus,
} from "@automovie/archetypes";
import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieModelDeclaration, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieStagingValue } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import { goesAlong } from "./goesAlong";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { standsUntil } from "./standsUntil";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";
import { workBench } from "./workBench";

/**
 * Work at a desk, a board and a bag: a laptop, a mouse, a notebook, a whiteboard, a book, papers and a drawer.
 *
 * All metres, degrees and seconds are chosen. Things lie toward the person.
 *
 * The bag stands on the desk and keeps the shape of its lining. Ink and staples are smaller than a hint shows.
 */
export function officeCases(): readonly IStagedCase[] {
  return [...lids(), computer(), scrolls(), ...notebook(), ...board(), ...reading(), ...bag(), ...paperwork()];
}

const { TOP } = workBench;
const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
const { loose, lying } = inHand;
const { steadies, worked } = propAct;

function laptop(opening: number): IPlacedModel {
  return lying(AutoMovieArchetypeLaptop.create({
    location: here(), id: "laptop", model: "air13", opening: OPENING, margin: 0.008, lidThickness: 0.006, lidMass: 0.39, palmRest: { depth: 0.07, trackpadWidth: 0.1, trackpadDepth: 0.055 },
  }), { at: workBench.place(0, 0.55), facing: 180, fixed: true, values: [{ of: "hinge", value: opening }] });
}
const OPENING = 110;

/** One hand turns the lid by its edge and the other palm lies on the deck. */
function lids(): readonly IStagedCase[] {
  return ([["open", 0, OPENING, 1.2], ["close", OPENING, 0, 1]] as const).map(([way, from, to, turns]) => companyCase(`office-laptop-${way}`, {
    seconds: 0.3 + 0.7 + turns + 0.9, boxes: [workBench()], things: () => [laptop(from)],
    does: () => [
      propAct.shapes("pinches", BEGIN, "right", FINGERS.pinched, 0.5, at("turns/end")),
      propAct.drives({
        id: "turns", from: BEGIN, joint: ["laptop", "hinge"], arrives: 0.7, values: [[to, turns]], lasts: 0.1,
        // The pads follow the edge while the wrist turns less than the lid.
        join: worked(gripOf({ on: onPart("laptop", "lidGrip"), fingers: AXES.ahead, hold: { turnX: { type: "open" }, turnY: bounded(40), turnZ: bounded(40) } })),
      }),
      propAct.home(at("turns/end")),
      ...steadies("steadies", "left", BEGIN, { a: onPart("laptop", "palmRestSteady"), b: facing(onPart("a", "leftPalm")), hold: propAct.nearly(20) }, 0.6, "turns/end"),
      ...(way === "open" ? [AutoMovieMotionAttention.eyes({ body: "a", id: "looks", location: here(), from: at("turns/contact"), toward: onPart("laptop", "face"), arrives: turns, lasts: 0.8 })] : []),
      seen.moved(onPart("laptop", "lidGrip"), "turns/contact", "turns/value0", way === "open" ? { least: 0.1 } : { most: -0.1 }, seen.UP),
    ],
  }));
}

/** A word is typed, the mouse glides, clicks and rolls its wheel, and the person leans in to read. */
function computer(): IStagedCase {
  const [grip, from] = [onPart("mouse", "grip"), 2.3];
  const reads: playRows.IShown = { "chest.flexion": 6 };
  const keys = [["h", "hPress", "right", "Index"], ["e", "ePress", "left", "Middle"], ["l", "lPress", "right", "Ring"], ["l", "lPress", "right", "Ring"], ["o", "oPress", "right", "Ring"]] as const;
  const click = (digit: "Index" | "Middle", button: "leftButton" | "rightButton", first: number, count: number): IAutoMovieStagingGroup => {
    const [down, ...others] = Array.from({ length: count }).flatMap(() => [[0.001, 0.06], [0.001, 0.06], [0, 0.06]] as const);
    return propAct.drives({
      id: button, from: at("glides/end", first), joint: ["mouse", button], arrives: 0.12, values: [down!, ...others], lasts: 0.02, join: { a: onPart("mouse", button), b: facing(onPart("a", `right${digit}Pad`)), hold: tilted(60) },
    });
  };
  return companyCase("office-computer-work", {
    seconds: 8, boxes: [workBench()],
    things: () => [laptop(OPENING), lying(AutoMovieArchetypeComputerMouse.create({ location: here(), id: "mouse", kind: "mouse", ...AutoMovieArchetypeComputerMouse.REFERENCE.mouse }), { at: workBench.place(-0.28, 0.55) })],
    does: () => [
      ...SIDES.map((side) => propAct.shapes(`${side} curves`, BEGIN, side, FINGERS.rounded, 0.4, at(side === "left" ? "press4/end" : "takes mouse/end"))),
      ...keys.map(([key, press, side, digit], index) => {
        const comes: number = index === 3 ? 0.11 : 0.24;
        return propAct.drives({
          id: `press${index}`, from: at(STAGE_START.id, 0.9 + 0.24 * index - comes), joint: ["laptop", press], arrives: comes, values: [[0.001, 0.04], [0, 0.04]], lasts: 0.02,
          join: { a: onPart("laptop", key), b: facing(onPart("a", `${side}${digit}Pad`)), hold: tilted(60) },
        });
      }),
      propAct.home(at("press4/end"), "left"),
      // The mouse stays under the hand from the way on until the wheel has been rolled.
      AutoMovieMotionContact.rest({ id: "mouse lies", location: here(), a: workBench.spot(-0.28, 0.55), b: facing(onPart("mouse")), from: STAGE_START, lasts: at("glides/begin"), stance: UNSTATED }),
      AutoMovieMotionContact.hold({
        id: "takes mouse", location: here(), from: at(STAGE_START.id, from), a: onPart("a", "rightPalm"), b: facing(shifted(onPart("mouse"), { y: 0.036, z: -0.01 })), hold: propAct.nearly(15), arrives: 0.5, lead: 0, lasts: at("rolls/end"), stance: UNSTATED,
      }),
      propAct.slides({ id: "glides", from: at("takes mouse/contact", 0.1), on: workBench.spot(-0.28, 0.55), end: facing(onPart("mouse")), arrives: 0.02, tilt: 1, points: [[0, 0], [0.06, 0.05, 0.5]] }),
      click("Index", "leftButton", 0, 2), click("Middle", "rightButton", 0.6, 1),
      propAct.drives({ id: "rolls", from: at("glides/end", 1), joint: ["mouse", "scrollWheel"], arrives: 0.15, values: [[-40, 0.4]], lasts: 0.05, join: { a: onPart("mouse", "scrollWheel"), b: facing(onPart("a", "rightIndexPad")), hold: { ...tilted(70), x: OPEN, y: OPEN, z: OPEN } } }),
      propAct.home(at("rolls/end"), "right", 0.6), playRows("reads", 5.4, [[0, still(reads)], [0.6, reads], [1, reads], [0.6, still(reads)]]),
      seen.moved(grip, "glides/contact", "glides/end", { least: 0.055 }, seen.LEFT), seen.moved(grip, "glides/end", "rolls/begin", { most: 0.003 }),
    ],
  });
}

/** Two pads slide up the trackpad side by side, twice. */
function scrolls(): IStagedCase {
  const pads = [["Index", -0.01], ["Middle", 0.01]] as const;
  return companyCase("office-trackpad-scroll", {
    seconds: 2.7, boxes: [workBench()], things: () => [laptop(OPENING)],
    does: () => [
      propAct.shapes("points", BEGIN, "right", FINGERS.paired, 0.4, at("slides1 Index/end")),
      ...[0, 1].flatMap((count) => pads.map(([digit, x]) => propAct.slides({
        id: `slides${count} ${digit}`, from: count === 0 ? BEGIN : at("slides0 Index/end"), on: onPart("laptop", "trackpad"), end: onPart("a", `right${digit}Pad`), arrives: count === 0 ? 0.6 : 0.2, tilt: 60, points: [[x, 0.012], [x, -0.012, 0.35]],
      }))),
      propAct.home(at("slides1 Index/end")), seen.moved("rightIndexPad", "slides0 Index/contact", "slides0 Index/end", { least: limbs.arm(0.032) }, seen.AHEAD),
    ],
  });
}

/** A mark on a page whose `x` runs to the left of the writer and whose `z` runs up it, metres and seconds. */
type IMark = readonly [propAct.IPoint, propAct.IPoint, ...propAct.IPoint[]];

/** Two short lines of joined writing, quick hatching, and a loop, a wave and a line under it. */
const LINES: readonly IMark[] = [
  [[0.05, 0.03], [0.044, 0.035, 0.12], [0.04, 0.03, 0.12], [0.034, 0.034, 0.12], [0.03, 0.03, 0.12], [0.022, 0.037, 0.14], [0.018, 0.03, 0.14], [0.012, 0.034, 0.12], [0.006, 0.03, 0.12]],
  [[0.05, 0.018], [0.044, 0.022, 0.12], [0.04, 0.018, 0.12], [0.032, 0.025, 0.14], [0.028, 0.018, 0.14], [0.02, 0.022, 0.12], [0.014, 0.018, 0.12]],
];
const HATCHES: readonly IMark[] = [
  [[0.02, 0], [-0.005, 0.025, 0.14], [0.016, -0.002, 0.14], [-0.009, 0.023, 0.14], [0.012, -0.004, 0.14], [-0.013, 0.021, 0.14], [0.008, -0.006, 0.14], [-0.017, 0.019, 0.14], [0.004, -0.008, 0.14]],
];
const NAME: readonly IMark[] = [
  [[0.03, 0], [0.022, 0.018, 0.14], [0.018, -0.004, 0.14], [0.01, 0.007, 0.1], [0.004, 0, 0.1], [-0.004, 0.006, 0.1], [-0.016, 0.001, 0.12]], [[0.028, -0.009], [-0.018, -0.006, 0.18]],
];

const lasts = (mark: IMark): number => mark.reduce((sum, [, , when = 0]) => sum + when, 0);

function notebook(): readonly IStagedCase[] {
  const [thick, page] = [AutoMovieArchetypeBook.REFERENCE.thickness, { x: -0.1, z: 0.5 }];
  const above: number = thick / 2 + 0.0001;
  const surface: IAutoMovieFrameReference = shifted(workBench.spot(page.x, page.z), { y: above });
  const tip: IAutoMovieFrameReference = onPart("pen", "face");
  /** Each mark begins as long after the one before as the pen needs above the page. */
  const writes = (name: string, marks: readonly IMark[], before: number = 0, after: number = 0, also: () => readonly IAutoMovieStagingStatement[] = () => []): IStagedCase => {
    const last: string = `mark${marks.length - 1}/end`;
    return companyCase(`office-notebook-${name}`, {
      seconds: 1.4 + before + marks.reduce((sum, mark) => sum + lasts(mark) + 0.4, 0) + after + 0.6, boxes: [workBench()],
      things: () => [
        lying(AutoMovieArchetypeBook.create({ location: here(), id: "notebook", ...AutoMovieArchetypeBook.REFERENCE }), { at: workBench.place(page.x, page.z), fixed: true, values: [{ of: "hinge", value: 180 }] }),
        loose(AutoMovieArchetypePen.create({ location: here(), id: "pen", length: 0.135, thickness: 0.011, mass: 0.0105, clickButton: { length: 0.008, diameter: 0.006, travel: 0.005 } })),
      ],
      does: () => [
        inHand.pinched("pen", { at: { x: 0, y: 0, z: 0.1 }, fingers: AXES.ahead }), propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.2, null),
        ...marks.map((points, index) => propAct.slides({ id: `mark${index}`, from: index === 0 ? at(STAGE_START.id, 0.3 + before) : at(`mark${index - 1}/end`), on: surface, end: tip, arrives: index === 0 ? 0.8 : 0.4, tilt: 50, points })),
        propAct.home(at(last), "right", 0.6),
        ...steadies("steadies", "left", BEGIN, { a: shifted(surface, { x: 0.045, z: -0.04 }), b: facing(onPart("a", "leftPalm")), hold: propAct.nearly(25) }, 0.8, last),
        seen.apart(tip, surface, ["mark0/contact", "mark0/end"], { most: 0.08 }), ...also(),
      ],
    });
  };
  const button = onPart("pen", "clickButtonPad");
  return [
    writes("write-and-turn", LINES, 0.7, 2, () => [
      propAct.drives({ id: "clicks", from: BEGIN, join: { a: button, b: facing(onPart("a", "rightThumbPad")), hold: tilted(60) }, joint: ["pen", "clickButton"], arrives: 0.4, values: [[0.005, 0.08], [0.005, 0.06], [0, 0.08]], lasts: 0.02 }),
      propAct.shapes("pinches leaf", at("steadies/end"), "left", FINGERS.pinched, 0.5, at("turns leaf/end")),
      propAct.drives({ id: "turns leaf", from: at("steadies/end"), join: worked(gripOf({ side: "left", on: onPart("notebook", "page-edge"), fingers: AXES.back, hold: LEAF })), joint: ["notebook", "page"], arrives: 0.6, values: [[170, 0.7]], lasts: 0.05 }),
      seen.moved(onPart("notebook", "page-edge"), "turns leaf/contact", "turns leaf/value0", { most: -0.2 }, seen.LEFT),
    ]),
    writes("sketch", HATCHES), writes("sign", NAME),
  ];
}

function board(): readonly IStagedCase[] {
  const tools = AutoMovieArchetypePresentationTools.REFERENCE;
  // The frame of the board stands 15.9 mm off the wall.
  const front = 0.55 - 0.015875;
  const hangs = () => lying(AutoMovieArchetypeBoard.create({ location: here(), id: "board", kind: "whiteboard", size: "48-15/32x72-1/2", mass: 15 }, 1), { at: { x: 0, y: 0, z: 0.55 }, facing: 180, fixed: true });
  /** `+Y` out of the board, `+X` to the left of the writer and `+Z` down. */
  const surface: IAutoMovieFrameReference = outAt({ x: 0, y: 1.4, z: front }, AXES.back, AXES.down);
  return [writes(), wipes(), points()];

  function writes(): IStagedCase {
    const marker = onPart("marker", "tip");
    const gait = { way: { x: -1 }, step: 0.3, steps: 2, seconds: 0.6, first: "right" } as const;
    return {
      ...companyCase("office-whiteboard-write", {
        seconds: 5, persons: [{ id: "a", moves: true }],
        things: () => [hangs(), loose(AutoMovieArchetypeStylus.create({ location: here(), id: "marker", ...AutoMovieArchetypeStylus.REFERENCE }, 1))],
        does: () => [
          inHand.pinched("marker", { site: "grip", out: AXES.down, fingers: AXES.left }), propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.2, null),
          standsUntil("a", at("steps/begin")), goesAlong({ ...gait, id: "steps", from: at(STAGE_START.id, 1.3) }),
          propAct.slides({ id: "writes", from: BEGIN, on: surface, end: facing(facing(marker)), arrives: 0.8, tilt: 45, points: [[0, 0], [-0.1, -0.05, 0.5], [-0.25, 0, 0.7], [-0.4, -0.05, 0.7], [-0.5, 0, 0.5]] }),
          propAct.home(at("writes/end")), playRows("looks back", 2.2, [[0, { "head.twist": 0, "neck.twist": 0 }], [0.5, { "head.twist": 35, "neck.twist": 25 }], [0.5, { "head.twist": 35, "neck.twist": 25 }], [0.5, { "head.twist": 0, "neck.twist": 0 }]]),
          seen.moved(marker, "writes/contact", "writes/end", { least: -0.51, most: -0.49 }, seen.LEFT),
        ],
      }),
    };
  }

  /** The eraser comes from the tray, goes round over the marks and back. */
  function wipes(): IStagedCase {
    const [felt, rest] = [onPart("eraser", "feltFace"), worldAt({ x: -0.15, y: 0.925, z: 0.51 })];
    return companyCase("office-whiteboard-erase", {
      seconds: 5, things: () => [hangs(), lying(AutoMovieArchetypePresentationTools.create({ location: here(), id: "eraser", kind: "boardEraser", ...tools.boardEraser }), { at: { x: -0.15, y: 0.925, z: 0.51 } })],
      does: () => [
        propAct.takes({ id: "takes", from: BEGIN, thing: "eraser", grip: gripOf({ on: onPart("eraser", "grip") }), lies: rest, arrives: 0.7, holds: at("puts/leaves"), closes: { open: "cupped" } }),
        propAct.slides({ id: "wipes", from: at("takes/end"), on: surface, end: felt, arrives: 0.7, tilt: 3, points: [[0.1, -0.1], [-0.3, -0.1, 0.65], [-0.3, -0.03, 0.15], [0.1, -0.03, 0.6]] }),
        propAct.puts({ id: "puts", from: at("wipes/end"), thing: "eraser", on: rest, arrives: 0.7 }), seen.moved(felt, "wipes/contact", "wipes/end", { most: 0.08 }),
      ],
    });
  }

  /** The beam goes to one place after another, while the thumb keeps the button down. */
  function points(): IStagedCase {
    const [mouth, hand] = [onPart("pointer", "emitterAxis"), { x: -0.2, y: 1.25, z: 0.4 }];
    const spot = (x: number, y: number, z: number): IAutoMovieFrameReference => outAt(hand, AXES.up, { x: x - hand.x, y: y - hand.y, z: z - hand.z });
    // Along the pointer, which runs to its mouth.
    const line: IAutoMovieFrameReference = { type: "aimed", from: mouth, axis: AXES.ahead, toward: shifted(onPart("pointer"), { z: 10 }) };
    const beam = (id: string, from: IAutoMovieInstantReference, x: number, y: number, z: number): IAutoMovieStagingGroup => propAct.brings(id, from, [propAct.comes(line, spot(x, y, z), 0.5, { turnX: ZERO, turnY: ZERO, turnZ: OPEN })], 0.8);
    return companyCase("office-laser-point", {
      seconds: 4.2, things: () => [loose(AutoMovieArchetypePresentationTools.create({ location: here(), id: "pointer", kind: "laserPointer", ...tools.laserPointer }))],
      does: () => [
        inHand.round("right", "pointer", "grip", tools.laserPointer.diameter / 2), propAct.shapes("grips", STAGE_START, "right", { ...FINGERS.gripped, Thumb: [10, 20, 20] }, 0.2, null),
        beam("high", BEGIN, 0.6, 2, 4), beam("low", at("high/end"), -0.8, 1.2, 4),
        propAct.drives({ id: "lights", from: BEGIN, join: { a: onPart("pointer", "thumbButtonPad"), b: facing(onPart("a", "rightThumbPad")), hold: tilted(60) }, joint: ["pointer", "thumbButton"], arrives: 0.42, values: [[0.001, 0.08], [0.001, at("low/end")], [0, 0.08]], lasts: 0.02 }),
        propAct.home(at("low/end"), "right", 0.6), seen.moved(mouth, "high/brought", "low/end", { most: 0.02 }),
      ],
    });
  }
}

/** The eyes and the head go along lines of a text, to one side and back. */
function scans(from: number, lines: number, seconds: number): IAutoMovieStagingGroup {
  const [first, each] = [0.2, seconds / lines];
  return playRows("reads", from, [
    [0, { "head.twist": 0, "head.flexion": 8 }],
    ...Array.from({ length: lines }).flatMap((_, index) => [[index === 0 ? first : 0.15, { "head.twist": 4, "head.flexion": 8 + index }], [each - (index === 0 ? first : 0.15), { "head.twist": -4, "head.flexion": 8 + index }]] as const),
    [0.4, { "head.twist": 0, "head.flexion": 0 }],
  ]);
}

function reading(): readonly IStagedCase[] {
  // Before the chest, the text toward the eyes.
  const shown: IAutoMovieFrameReference = outAt({ x: 0, y: 1.25, z: 0.36 }, { x: 0, y: 0.5, z: -0.866 }, { x: 0, y: -0.866, z: -0.5 });
  const raises = (thing: string, until: string): readonly IAutoMovieStagingGroup[] => [propAct.brings("raises", BEGIN, [comesTo(onPart(thing), shown, 0.8)], at(until))];
  return [
    companyCase("office-read-book", {
      seconds: 6.6, things: () => [loose(AutoMovieArchetypeBook.create({ location: here(), id: "book", ...AutoMovieArchetypeBook.REFERENCE }), [{ of: "hinge", value: 180 }])],
      does: () => [
        // The spine lies in the right hand, with the cover on the fingers.
        inHand.pinched("book", { site: "grip", fingers: AXES.ahead, before: { y: 0.01, z: 0.04 } }), propAct.shapes("holds", STAGE_START, "right", FINGERS.cupped, 0.2, null), ...raises("book", "next/key5"),
        scans(1.1, 2, 1.6), propAct.shapes("pinches", at(STAGE_START.id, 2.2), "left", FINGERS.pinched, 0.5, at("turns/end")),
        propAct.drives({ id: "turns", from: at(STAGE_START.id, 2.2), join: worked(gripOf({ side: "left", on: onPart("book", "page-edge"), fingers: AXES.back, hold: LEAF })), joint: ["book", "page"], arrives: 0.5, values: [[170, 0.6]], lasts: 0.05 }),
        propAct.home(at("turns/end"), "left", 0.4), { ...scans(3.6, 2, 1.6), id: "next" }, propAct.home(at("raises/end")),
        seen.moved(onPart("book", "page-edge"), "turns/contact", "turns/value0", { most: -0.2 }, seen.LEFT),
      ],
    }),
    companyCase("office-snap-newspaper", {
      seconds: 5, things: () => [loose(AutoMovieArchetypePaper.create({ location: here(), id: "paper", format: "foldedMap", thickness: 0.007, mass: 0.089 }, 1))],
      does: () => [
        inHand.pinched("paper", { side: "left", site: "grip" }), propAct.shapes("holds", STAGE_START, "left", FINGERS.pinched, 0.2, null), ...raises("paper", "reads/key3"),
        scans(1.1, 1, 2.6), propAct.shapes("pinches", at(STAGE_START.id, 1.9), "right", FINGERS.pinched, 0.5, at("snaps/end")),
        propAct.drives({ id: "snaps", from: at(STAGE_START.id, 1.9), join: worked(gripOf({ on: onPart("paper", "fold-edge"), hold: LEAF })), joint: ["paper", "fold"], arrives: 0.5, values: [[40, 0.18], [0, 0.14]], lasts: 0.05 }),
        propAct.home(at("snaps/end"), "right", 0.4), propAct.home(at("raises/end"), "left"),
        seen.moved(onPart("paper", "fold-edge"), "snaps/contact", "snaps/value0", { least: 0.02 }), seen.moved(onPart("paper", "fold-edge"), "snaps/contact", "snaps/value1", { most: 0.002 }),
      ],
    }),
    companyCase("office-read-document", {
      seconds: 4.3, things: () => [loose(folder())],
      does: () => [
        inHand.pinched("folder", { side: "left", site: "tabGrip" }), propAct.shapes("holds", STAGE_START, "left", FINGERS.pinched, 0.2, null), ...raises("folder", "reads/key5"), scans(1.1, 2, 2),
        ...steadies("supports", "right", BEGIN, gripOf({ on: onPart("folder", "spine") }), 0.8, "raises/end"), propAct.shapes("pinches", BEGIN, "right", FINGERS.pinched, 0.5, at("raises/end")),
        propAct.home(at("raises/end"), "left"), seen.moved(onPart("folder", "tabGrip"), "raises/begin", "raises/brought", { least: 0.1 }, seen.UP),
      ],
    }),
  ];
}

function folder(): IAutoMovieModelDeclaration {
  return AutoMovieArchetypeDeskTools.create({ location: here(), id: "folder", kind: "fileFolder", ...AutoMovieArchetypeDeskTools.REFERENCE.fileFolder });
}

function stamp(): IAutoMovieModelDeclaration {
  return AutoMovieArchetypeDeskTools.create({ location: here(), id: "stamp", kind: "rubberStamp", ...AutoMovieArchetypeDeskTools.REFERENCE.rubberStamp });
}

/** The front of the tote is toward the person, so that its zip opens to the right. */
function bag(): readonly IStagedCase[] {
  const tote = () => AutoMovieArchetypeBag.create({
    location: here(), id: "tote", kind: "tote", width: 0.34, height: 0.32, depth: 0.16, handleDrop: 0.18, strapDrop: 0.58, handleDiameter: 0.025, mass: 0.6, zip: { pullLength: 0.03 },
  }, 1);
  const stands = (values: readonly IAutoMovieStagingValue[] = []): IPlacedModel => lying(tote(), { at: workBench.place(0, 0.55), facing: 180, fixed: true, values });
  const [shut, wide] = [0, 0.23];
  return [
    ...([["open", shut, wide], ["close", wide, shut]] as const).map(([way, from, to]) => companyCase(`office-bag-${way}`, {
      seconds: 2.6, boxes: [workBench()], things: () => [stands([{ of: "zipSlide", value: from }])],
      does: () => [
        propAct.shapes("pinches", BEGIN, "right", FINGERS.pinched, 0.5, at("draws/end")),
        propAct.drives({ id: "draws", from: BEGIN, join: worked(gripOf({ on: onPart("tote", "zipPull"), hold: propAct.nearly(40) })), joint: ["tote", "zipSlide"], arrives: 0.7, values: [[to, 0.7]], lasts: 0.05 }),
        propAct.home(at("draws/end")), ...steadies("steadies", "left", BEGIN, barGrip.join("left", { on: onPart("tote", "grip"), radius: 0.0125 }), 0.6, "draws/end"),
        seen.moved(onPart("tote", "zipPull"), "draws/contact", "draws/value0", way === "open" ? { most: -0.2 } : { least: 0.2 }, seen.LEFT),
      ],
    })),
    companyCase("office-bag-retrieve", {
      seconds: 3.2, boxes: [workBench()], things: () => [stands(), lying(stamp(), { at: workBench.place(0, 0.55, 0.01) })],
      does: () => [
        // The hand goes in and comes out over the rim.
        propAct.leads("dips", BEGIN, onPart("a", "rightPalm"), [[outAt({ x: -0.05, y: TOP + 0.42, z: 0.5 }, { x: 0.8, y: 0, z: 0.6 }, AXES.down), 0.6]], propAct.nearly(50)),
        propAct.takes({ id: "takes", from: at("dips/arrival0"), thing: "stamp", grip: gripOf({ on: onPart("stamp", "grip"), out: { x: -0.6, y: 0.8, z: 0 }, fingers: { x: 0.8, y: 0.6, z: 0 } }), lies: onPart("tote", "inside"), arrives: 0.6, clear: 0.35 }),
        propAct.brings("brings", at("takes/end"), [propAct.comes(onPart("stamp", "grip"), worldAt({ x: -0.2, y: TOP + 0.35, z: 0.3 }), 0.7)], 0.4),
        seen.moved(onPart("stamp", "grip"), "takes/contact", "brings/brought", { least: 0.3 }, seen.UP),
      ],
    }),
    companyCase("office-bag-sling", {
      seconds: 3.4, things: () => [lying(tote(), { at: { x: -0.4, y: 0, z: 0.2 }, facing: 90 })],
      does: () => [
        propAct.takes({
          id: "takes", from: BEGIN, thing: "tote", grip: barGrip.join("right", { on: onPart("tote", "strap"), radius: 0.0125 }), lies: shifted(onPart("ground", "top"), { x: -0.4, z: 0.2 }, worldTurned(90)), arrives: 0.7, clear: 0.1,
          closes: { digits: ["Index", "Middle", "Ring", "Little"], open: "cupped" }, holds: at("slings/leaves"), carry: propAct.comes(onPart("tote", "strap"), worldAt({ x: -0.35, y: 1.6, z: 0.15 }), 0.7),
        }),
        propAct.puts({ id: "slings", from: at("takes/end"), thing: "tote", base: "strap", on: facing(facing(onPart("a", "rightShoulderTop"))), hold: propAct.nearly(35), arrives: 0.4, returns: { arrives: 0.4 } }),
        seen.apart(onPart("tote", "strap"), "rightShoulderTop", ["slings/contact", "slings/end"], { most: 0.03 }),
      ],
    }),
  ];
}

function worldTurned(degrees: number) {
  return workBench.spot(0, 0, degrees).by.rotation;
}

function paperwork(): readonly IStagedCase[] {
  const tools = AutoMovieArchetypeDeskTools.REFERENCE;
  return [
    /** A folder is tapped even on its near edge and laid down again. */
    companyCase("office-jog-stack", {
      seconds: 4.8, boxes: [workBench()], things: () => [lying(folder(), { at: workBench.place(0, 0.5) })],
      does: () => {
        const down: number = TOP + tools.fileFolder.depth / 2;
        const stands = (up: number): IAutoMovieFrameReference => outAt({ x: 0, y: down + up, z: 0.5 }, AXES.back, AXES.down);
        const thing = onPart("folder");
        return [
          propAct.takes({ id: "takes", from: BEGIN, thing: "folder", grip: gripOf({ side: "left", on: onPart("folder", "tabGrip") }), lies: workBench.spot(0, 0.5), arrives: 0.7, closes: { side: "left" }, holds: at("lays/leaves") }),
          propAct.shapes("pinches", BEGIN, "right", FINGERS.pinched, 0.6, at("lays/leaves")), ...steadies("holds too", "right", BEGIN, gripOf({ on: onPart("folder", "spine") }), 0.7, "lays/leaves"),
          propAct.leads("taps", at("takes/end"), thing, [[stands(0.03), 0.6], [stands(0), 0.07], [stands(0.03), 0.07], [stands(0), 0.07], [stands(0.03), 0.07]]),
          propAct.puts({ id: "lays", from: at("taps/arrival4"), thing: "folder", on: workBench.spot(0, 0.5), arrives: 0.6, returns: { side: "left" } }),
          seen.moved(thing, "taps/arrival1", "taps/arrival2", { least: 0.025 }, seen.UP),
        ];
      },
    }),
    /** The corner of a sheet lies in the mouth, and the palm presses the arm down. */
    companyCase("office-staple", {
      seconds: 3, boxes: [workBench()],
      things: () => [
        lying(AutoMovieArchetypeDeskTools.create({ location: here(), id: "stapler", kind: "stapler", ...tools.stapler }), { at: workBench.place(-0.2, 0.5), facing: 90, fixed: true }),
        loose(AutoMovieArchetypePaper.create({ location: here(), id: "sheet", format: "sheet", width: 0.21, length: 0.297, thickness: 0.0001, mass: 0.00499 })),
      ],
      does: () => [
        inHand.pinched("sheet", { side: "left", site: "grip" }), propAct.shapes("holds", STAGE_START, "left", FINGERS.pinched, 0.2, null),
        propAct.brings("inserts", BEGIN, [comesTo(onPart("sheet"), outAt({ x: -0.02, y: TOP + 0.022, z: 0.4 }, AXES.up, AXES.back), 0.8)], at("presses/end")), propAct.home(at("inserts/end"), "left"),
        propAct.shapes("flat", BEGIN, "right", FINGERS.flat, 0.6, at("presses/end")),
        propAct.drives({ id: "presses", from: at("inserts/brought"), join: { a: onPart("stapler", "pressPad"), b: facing(onPart("a", "rightPalm")), hold: propAct.nearly(25) }, joint: ["stapler", "pressTop"], arrives: 0.5, values: [[3.9, 0.12], [3.9, 0.15], [0, 0.12]], lasts: 0.05 }),
        propAct.home(at("presses/end")), seen.moved(onPart("stapler", "pressPad"), "presses/contact", "presses/value0", { most: -0.006 }, seen.UP), seen.moved(onPart("sheet"), "presses/contact", "presses/end", { most: 0.004 }),
      ],
    }),
    /** The stamp is inked, pressed on its mark and put back. */
    companyCase("office-stamp", {
      seconds: 5, boxes: [workBench()],
      things: () => [
        lying(AutoMovieArchetypeDeskTools.create({ location: here(), id: "inkPad", kind: "inkPad", ...tools.inkPad }), { at: workBench.place(-0.05, 0.55), fixed: true, values: [{ of: "lid", value: 100 }] }), lying(stamp(), { at: workBench.place(-0.25, 0.5) }),
      ],
      does: () => {
        const [face, rest] = [onPart("stamp", "stampFace"), workBench.spot(-0.25, 0.5)];
        const press = (id: string, from: IAutoMovieInstantReference, on: IAutoMovieFrameReference, arrives: number, stays: number) =>
          AutoMovieMotionContact.press({ id, location: here(), from, end: face, sites: [{ on, when: arrives, lasts: stays }], hold: propAct.nearly(3), force: null, clear: 0.05 });
        return [
          propAct.takes({ id: "takes", from: BEGIN, thing: "stamp", grip: gripOf({ on: onPart("stamp", "grip") }), lies: rest, arrives: 0.7, clear: 0.06, holds: at("puts/leaves"), closes: { open: "cupped" } }),
          press("inks", at("takes/end"), onPart("inkPad", "padFace"), 0.45, 0.2), press("stamps", at("inks/end"), workBench.spot(0.12, 0.48), 0.45, 0.3),
          propAct.puts({ id: "puts", from: at("stamps/end"), thing: "stamp", on: rest, arrives: 0.6 }), seen.moved(face, "stamps/contact0", "stamps/leave0", { most: 0.002 }),
        ];
      },
    }),
    /** The left hand draws the drawer, the right one lets a folder into it, and the drawer goes shut. */
    companyCase("office-file-in-drawer", {
      seconds: 5.2, things: () => [lying(AutoMovieArchetypeDrawerUnit.create({ location: here(), id: "chest", kind: "chest", model: "3832-E12", mass: 35, height: 0.9 }, 1), { at: { x: 0, y: 0, z: 0.85 }, facing: 180, fixed: true }), loose(folder())],
      does: () => {
        const pull = onPart("chest", "pull3");
        return [
          inHand.pinched("folder", { site: "tabGrip" }, at("files/leaves")), propAct.shapes("holds", STAGE_START, "right", FINGERS.pinched, 0.2, at("files/leaves")),
          propAct.shapes("hooks", BEGIN, "left", FINGERS.gripped, 0.6, at("works/end")),
          propAct.drives({ id: "works", from: BEGIN, join: barGrip.join("left", { on: pull, radius: 0.01, hold: "firm" }), joint: ["chest", "drawer3"], arrives: 0.7, values: [[0.3, 0.7], [0.3, 1.6], [0, 0.7]], lasts: 0.1 }),
          propAct.puts({ id: "files", from: at("works/value0"), thing: "folder", on: worldAt({ x: 0, y: 0.68, z: 0.5 }), arrives: 0.7, releases: 0.1, clear: 0.15 }), propAct.home(at("works/end"), "left"),
          seen.moved(pull, "works/contact", "works/value0", { most: -0.25 }, seen.AHEAD), seen.moved(pull, "works/value1", "works/value2", { least: 0.25 }, seen.AHEAD),
        ];
      },
    }),
  ];
}

/** The pads follow an edge and turn less than the leaf. */
const LEAF = { turnX: OPEN, turnY: bounded(40), turnZ: OPEN } as const;
