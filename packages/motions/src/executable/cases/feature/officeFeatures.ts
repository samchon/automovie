import {
  AutoMovieArchetypeBag, AutoMovieArchetypeBoard, AutoMovieArchetypeBook, AutoMovieArchetypeComputerMouse,
  AutoMovieArchetypeDeskTools, AutoMovieArchetypeDrawerUnit, AutoMovieArchetypeLaptop, AutoMovieArchetypePaper,
  AutoMovieArchetypePen, AutoMovieArchetypePresentationTools, AutoMovieArchetypeStylus, AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanOffice as Office } from "../../../templates/everyday/tasks/AutoMovieMotionHumanOffice";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";

const { at, fixture, inHand, loose, siteOf, world } = socialActCase;

/**
 * Work at a desk, a board and a bag. Every tool ends its way where the work needs it,
 * and what is left to the other hand happens meanwhile.
 */
export function officeFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...lids(), ...computer(), ...notebook(), ...board(), ...reading(), ...bag(), ...paperwork(),
  ];
}

/** Type, slide and click a mouse, roll its wheel and read; then scroll on the trackpad. */
function computer(): readonly IMotionFeatureCase[] {
  const mouseHeld = actingDuring("mouseHeld", "mouseLeft");
  /** A place on the trackpad. Its +X is on the reader's right and its +Z toward the reader. */
  const pad = (x: number, y: number, z: number): IAutoMovieMotionFrameTarget => ({
    type: "offset", of: siteOf("laptop", "trackpad"),
    transform: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const scroll = (["indexPad", "middlePad"] as const).map((digit, i) => {
    const x: number = i * 0.02 - 0.01;
    return { digit, from: pad(x, 0, 0.012), to: pad(x, 0, -0.012), over: pad(x, 0.015, 0) };
  });
  return [
    scene({
      name: "office-computer-work",
      props: [
        BENCH, LAPTOP,
        loose("mouse", AutoMovieArchetypeComputerMouse.create({
          location: LOCATION, id: "mouse", kind: "mouse", ...AutoMovieArchetypeComputerMouse.REFERENCE.mouse,
        }), at(-0.28, TOP, 0.55)),
      ],
      play: Office.mouseAndKeyboardWorkflow({ beats: [
        { type: "type", name: "typed", keyboard: "laptop", text: "hello" },
        {
          type: "mouse", name: "mouse", mouse: "mouse", hand: "right", at: world(-0.28, TOP, 0.55),
          grip: 0.15, clickTravel: 0.001, withdraw: 0.4,
          acts: [
            { type: "glide", name: "glide", to: world(-0.22, TOP, 0.6), seconds: 0.5 },
            { type: "click", name: "click", button: "leftButton", times: 2, press: 0.06, hold: 0.06, gap: 0.12 },
            { type: "click", name: "menu", button: "rightButton", times: 1, press: 0.06, hold: 0.08, gap: 0.12 },
            { type: "scroll", name: "scroll", on: siteOf("mouse", "scrollWheel"), degrees: -40, seconds: 0.4 },
          ],
        },
        { type: "pause", name: "read", settle: 0.6, hold: 1, body: { lean: 6 } },
      ] }),
      promises: [
        actingOrder("typedDone", "mouseHeld", "glide", "click", "click1", "click2", "menu1", "scroll", "mouseLeft", "mouseDone", "readHeld", "readLeft"),
        { type: "meet", a: { type: "socket", socket: "gripRight" }, b: siteAt("mouse", "bodyGrip"), during: mouseHeld },
        goesTo("mouse", "bodyGrip", "glide", "click", { x: 1, y: 0, z: 0 }, 0.055),
        still("mouse", "bodyGrip", "click", "mouseLeft"),
        // A pressed button is a millimetre down.
        { type: "meet", a: region("indexTipRight"), b: siteAt("mouse", "leftButton"), during: actingAt("click1", "click2"), within: 0.003 },
        { type: "meet", a: region("middleTipRight"), b: siteAt("mouse", "rightButton"), during: actingAt("menu1"), within: 0.003 },
        { type: "bend", bone: "chest", axis: "flexion", since: actingEvent("mouseDone"), during: actingAt("readHeld", "readLeft"), minimum: 1 },
      ],
    }),
    scene({
      name: "office-trackpad-scroll",
      props: [BENCH, LAPTOP],
      play: Office.mouseAndKeyboardWorkflow({ beats: [{
        type: "trackpad", name: "scroll", hand: "right", fingers: scroll,
        // The heel of the hand rests ahead of the deck, its fingers toward the display.
        wrist: {
          type: "offset", of: siteOf("laptop", "trackpad"),
          transform: { position: { x: 0.01, y: 0.035, z: 0.16 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
        },
        count: 2, slide: 0.35, lift: 0.08, lower: 0.12, withdraw: 0.4,
      }] }),
      promises: [
        actingOrder("scroll1", "scroll2", "scrollLeft"),
        ...(["indexPadRight", "middlePadRight"] as const).flatMap((pad): IMotionFeaturePromise[] => [
          actingApartFrom(pad, "laptop", "trackpad", actingDuring("scroll1", "scroll1Up"), 0.03),
          actingApartFrom(pad, "laptop", "trackpad", actingDuring("scroll2", "scroll2Up"), 0.03),
          // Away from the reader while they slide.
          { type: "travel", point: region(pad), along: AHEAD, from: actingEvent("scroll1"), to: actingEvent("scroll1Up"), minimum: 0.018 },
          { type: "travel", point: region(pad), along: AHEAD, from: actingEvent("scroll2"), to: actingEvent("scroll2Up"), minimum: 0.018 },
        ]),
      ],
    }),
  ];
}

/** Write, sketch and sign in a notebook with a clicked or an uncapped pen. */
function notebook(): readonly IMotionFeatureCase[] {
  /** The top leaf of the open notebook, which lies to the writer's right. */
  const page = { x: -0.1, y: TOP + 0.01205, z: 0.5 } as const;
  const surface: IAutoMovieMotionFrameTarget = world(page.x, page.y, page.z);
  const book: IAutoMovieMotionPerformance.IProp = {
    ...fixture("notebook", AutoMovieArchetypeBook.create({ location: LOCATION, id: "notebook", ...AutoMovieArchetypeBook.REFERENCE }), at(page.x, TOP, page.z)),
    travels: { hinge: 180 },
  };
  const pen: IAutoMovieMotionPerformance.IProp = inHand("pen", AutoMovieArchetypePen.create({
    location: LOCATION, id: "pen", length: 0.135, thickness: 0.011, mass: 0.0105,
    clickButton: { length: 0.008, diameter: 0.006, travel: 0.005 },
  }), "right", "grip");
  const shared = {
    pen: "pen", tip: "face", hand: "right", surface, withdraw: 0.5,
    anchor: world(page.x + 0.045, page.y, page.z - 0.04, 180),
  } as const;
  const tip = siteAt("pen", "face");
  /** The point is where a mark of the page is, at this instant. */
  const marked = (instant: string, { x, y, z }: { x: number; y: number; z: number }): IMotionFeaturePromise => ({
    type: "meet", a: tip, during: actingAt(instant),
    b: { type: "world", point: { x: page.x + x, y: page.y + y, z: page.z + z } },
  });
  const anchored: IMotionFeaturePromise = {
    type: "contact", part: "leftHand", open: true, during: actingDuring("marks", "lifted"),
  };
  const { writeLines, sketch, sign } = Office.MARKS;
  return [
    scene({
      name: "office-notebook-write-and-turn",
      props: [BENCH, book, pen],
      play: Office.sketchAndFlipNotebook({
        ...shared, ...writeLines,
        click: { button: "clickButton", travel: 0.005, press: 0.08, hold: 0.06 },
        flip: { book: "notebook", hand: "left", degrees: 170, pinch: 0.6, turn: 0.7, withdraw: 0.4 },
      }),
      promises: [
        actingOrder("clicked", "marks", "mark1", "mark10", "lifted", "pageHeld", "pageTurned"),
        { type: "meet", a: region("thumbTipRight"), b: siteAt("pen", "clickButton"), during: actingAt("clicked"), within: 0.006 },
        // The first line, the pen off the page between the lines, and the second line.
        marked("marks", writeLines.first), marked("mark8", writeLines.segments[7].point),
        marked("mark9", writeLines.segments[8].point), marked("mark10", writeLines.segments[9].point),
        marked("lifted", writeLines.segments[15].point), anchored,
        goesTo("notebook", "page-edge", "pageHeld", "pageTurned", { x: -1, y: 0, z: 0 }, 0.2),
        { type: "custody", subject: "a", prop: "pen", during: actingAt("end") },
      ],
    }),
    scene({
      name: "office-notebook-sketch",
      props: [BENCH, book, pen],
      play: Office.sketchAndFlipNotebook({ ...shared, ...sketch }),
      promises: [
        actingOrder("marks", "mark1", "mark2", "lifted"), anchored,
        ...sketch.segments.slice(0, 4).map(({ point }, i) => marked(`mark${i + 1}`, point)),
      ],
    }),
    scene({
      name: "office-notebook-sign",
      props: [BENCH, book, pen],
      play: Office.sketchAndFlipNotebook({ ...shared, ...sign }),
      promises: [
        actingOrder("marks", "mark7", "mark8", "lifted"), anchored,
        marked("mark1", sign.segments[0].point),
        // Off the page before the line under the name.
        marked("mark7", sign.segments[6].point), marked("lifted", sign.segments[8].point),
      ],
    }),
  ];
}

/** Write on a whiteboard along two steps, wipe it, and point with a laser. */
function board(): readonly IMotionFeatureCase[] {
  const whiteboard: IAutoMovieMotionPerformance.IProp = fixture("board", AutoMovieArchetypeBoard.create({
    location: LOCATION, id: "board", kind: "whiteboard", size: "48-15/32x72-1/2", mass: 15,
  }, 1), at(0, 0, 0.55, 180));
  /** The front of the board stands its frame's 15.9 mm off the wall. */
  const front: number = 0.55 - 0.015875;
  /** +Y out of the board, +X to the writer's left and +Z up. */
  const surface: IAutoMovieMotionFrameTarget = world(0, 1.4, front, -90, X);
  const on = (x: number, y: number, z: number): IMotionFeaturePoint =>
    ({ type: "world", point: { x, y: 1.4 + z, z: front - y } });
  const tools = AutoMovieArchetypePresentationTools.REFERENCE;
  /** The entered place of a foot, moved to the writer's right. */
  const aside = (site: "soleLeft" | "soleRight"): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: { type: "root" }, axes: "of",
    x: { from: { type: "site", site }, metres: -0.3 }, y: { from: { type: "site", site } }, z: { from: { type: "site", site } },
  });
  const rest = at(-0.15, 0.925, 0.51);
  const mouth = siteAt("pointer", "emitterAxis");
  return [
    scene({
      name: "office-whiteboard-write",
      props: [
        whiteboard,
        // The marker of the archetypes cannot lose its cap, so a stylus writes.
        inHand("marker", AutoMovieArchetypeStylus.create({
          location: LOCATION, id: "marker", ...AutoMovieArchetypeStylus.REFERENCE,
        }, 1), "right", "grip"),
      ],
      play: Office.whiteboardPresentAndErase({
        mode: "write", marker: "marker", tip: "tip", hand: "right", surface,
        first: { x: 0, y: 0, z: 0 },
        segments: [
          { point: { x: -0.1, y: 0, z: 0.05 }, seconds: 0.5 }, { point: { x: -0.25, y: 0, z: 0 }, seconds: 0.7 },
          { point: { x: -0.4, y: 0, z: 0.05 }, seconds: 0.7 }, { point: { x: -0.5, y: 0, z: 0 }, seconds: 0.5 },
        ],
        steps: [
          { side: "right", leave: "mark1", time: "mark2", target: aside("soleRight") },
          { side: "left", leave: "mark2", time: "mark3", target: aside("soleLeft") },
        ],
        lift: 0.03, withdraw: 0.5,
        glance: { at: world(1.5, 1.6, -2), start: "mark2", end: "lifted" },
      }),
      promises: [
        actingOrder("marks", "mark1", "mark2", "mark3", "lifted"),
        ...([["marks", 0, 0], ["mark1", -0.1, 0.05], ["mark3", -0.4, 0.05], ["lifted", -0.5, 0]] as const).map(
          ([instant, x, z]): IMotionFeaturePromise => ({ type: "meet", a: siteAt("marker", "tip"), b: on(x, 0, z), during: actingAt(instant) }),
        ),
        { type: "travel", point: region("soleRight"), along: { x: -1, y: 0, z: 0 }, from: actingEvent("mark1"), to: actingEvent("mark2"), minimum: 0.25 },
        { type: "travel", point: region("soleLeft"), along: { x: -1, y: 0, z: 0 }, from: actingEvent("mark2"), to: actingEvent("mark3"), minimum: 0.25 },
        // The audience stands behind the writer's left shoulder.
        { type: "bend", bone: "head", axis: "twist", since: actingEvent("mark2"), during: actingAt("mark3"), minimum: 10 },
      ],
    }),
    scene({
      name: "office-whiteboard-erase",
      props: [
        whiteboard,
        loose("eraser", AutoMovieArchetypePresentationTools.create({
          location: LOCATION, id: "eraser", kind: "boardEraser", ...tools.boardEraser,
        }), rest),
      ],
      play: Office.whiteboardPresentAndErase({
        mode: "erase", eraser: "eraser", hand: "right", surface, rest: { type: "world", transform: rest },
        sweep: [{ x: 0.1, y: 0, z: 0.1 }, { x: -0.3, y: 0, z: 0.1 }, { x: -0.3, y: 0, z: 0.03 }, { x: 0.1, y: 0, z: 0.03 }],
        carry: 0.7, wipe: 1.4, withdraw: 0.4,
      }),
      promises: [
        actingOrder("eraserHeld", "wipe", "wiped", "eraserLeft"),
        { type: "meet", a: siteAt("eraser", "feltFace"), b: on(0.1, 0, 0.1), during: actingAt("wipe") },
        { type: "meet", a: siteAt("eraser", "feltFace"), b: on(0.1, 0, 0.03), during: actingAt("wiped") },
        // Half of the way is the middle of the turn at the far side.
        {
          type: "past", point: siteAt("eraser", "feltFace"), of: on(0, 0, 0), along: { x: -1, y: 0, z: 0 }, minimum: 0.2,
          during: { type: "at", instants: [{ type: "share", from: actingEvent("wipe"), to: actingEvent("wiped"), share: 0.5 }] },
        },
        { type: "travel", point: siteAt("eraser", "grip"), from: actingEvent("start"), to: actingEvent("end"), maximum: 0.01 },
        { type: "contact", part: "rightHand", with: "eraser", open: false, during: actingAt("end") },
      ],
    }),
    scene({
      name: "office-laser-point",
      props: [inHand("pointer", AutoMovieArchetypePresentationTools.create({
        location: LOCATION, id: "pointer", kind: "laserPointer", ...tools.laserPointer,
      }), "right", "grip")],
      play: Office.whiteboardPresentAndErase({
        mode: "laserPoint", pointer: "pointer", hand: "right", from: world(-0.2, 1.25, 0.4),
        spots: [
          { name: "high", at: world(0.6, 2, 4), hold: 0.8, travel: 0.5 },
          { name: "low", at: world(-0.8, 1.2, 4), hold: 0.8, travel: 0.5 },
        ],
        buttonTravel: 0.001, press: 0.08, withdraw: 0.6,
      }),
      promises: [
        actingOrder("high", "highLeft", "low", "lowLeft"),
        { type: "meet", a: mouth, b: { type: "world", point: { x: -0.2, y: 1.25, z: 0.4 } }, during: actingDuring("high", "highLeft") },
        { type: "meet", a: region("thumbTipRight"), b: siteAt("pointer", "thumbButton"), during: actingDuring("high", "lowLeft"), within: 0.003 },
        { type: "custody", subject: "a", prop: "pointer", during: actingAt("end") },
        // The body of the pointer lies behind its mouth, on the line to each place.
        {
          type: "past", point: mouth, of: siteAt("pointer", "grip"), along: { x: 1, y: 0, z: 0 }, minimum: 0.005,
          during: actingAt("high"),
        },
        {
          type: "past", point: mouth, of: siteAt("pointer", "grip"), along: { x: -1, y: 0, z: 0 }, minimum: 0.005,
          during: actingAt("low"),
        },
      ],
    }),
  ];
}

/** Read a book and turn its leaf, snap the crease of a folded sheet, and read a folder with both hands. */
function reading(): readonly IMotionFeatureCase[] {
  /** Before the chest with the text toward the eyes. */
  const place = { x: 0, y: 1.25, z: 0.36 } as const;
  const shown: IAutoMovieMotionFrameTarget = world(place.x, place.y, place.z, -60, X);
  const raised = (prop: string, site: string): IMotionFeaturePromise =>
    ({ type: "travel", point: siteAt(prop, site), from: actingEvent("start"), to: actingEvent("text"), minimum: 0.1 });
  return [
    scene({
      name: "office-read-book",
      props: [{
        ...inHand("book", AutoMovieArchetypeBook.create({ location: LOCATION, id: "book", ...AutoMovieArchetypeBook.REFERENCE }), "right", "grip"),
        travels: { hinge: 180 },
      }],
      play: Office.readDocumentOrBook({
        prop: "book", hand: "right", grip: "grip", place: shown, page: siteOf("book", "page-edge"), raise: 0.8,
        stretches: [
          {
            name: "text", seconds: 1.6, lines: 2, sweep: 4,
            turn: { name: "leaf", site: "page-edge", degrees: 170, pinch: 0.5, turn: 0.6, withdraw: 0.4 },
          },
          { name: "next", seconds: 1.6, lines: 2, sweep: 4 },
        ],
      }),
      promises: [
        actingOrder("text", "leafReach", "leafHeld", "leafTurned", "next", "lowered"), raised("book", "grip"),
        {
          type: "meet", a: { type: "socket", socket: "gripLeft" }, b: siteAt("book", "page-edge"),
          during: actingDuring("leafHeld", "leafTurned"),
        },
        goesTo("book", "page-edge", "leafHeld", "leafTurned", { x: -1, y: 0, z: 0 }, 0.2),
        ...scans("text", "leafReach", 4),
        { type: "custody", subject: "a", prop: "book", during: actingAt("end") },
      ],
    }),
    scene({
      name: "office-snap-newspaper",
      props: [inHand("paper", AutoMovieArchetypePaper.create({
        location: LOCATION, id: "paper", format: "foldedMap", thickness: 0.007, mass: 0.089,
      }, 1), "left", "grip")],
      play: Office.readDocumentOrBook({
        prop: "paper", hand: "left", grip: "grip", place: shown, page: siteOf("paper", "face"), raise: 0.8,
        stretches: [
          {
            name: "text", seconds: 1.2, lines: 1, sweep: 4,
            turn: { name: "crease", site: "fold-edge", degrees: 40, pinch: 0.5, turn: 0.18, back: 0.14, withdraw: 0.4 },
          },
          { name: "next", seconds: 0.8, lines: 1, sweep: 0 },
        ],
      }),
      promises: [
        actingOrder("text", "creaseHeld", "creaseTurned", "creaseBack", "next"), raised("paper", "grip"),
        goesTo("paper", "fold-edge", "creaseHeld", "creaseTurned", undefined, 0.02),
        { type: "travel", point: siteAt("paper", "fold-edge"), from: actingEvent("creaseHeld"), to: actingEvent("creaseBack"), maximum: 0.002 },
        {
          type: "meet", a: { type: "socket", socket: "gripRight" }, b: siteAt("paper", "fold-edge"),
          during: actingDuring("creaseHeld", "creaseBack"),
        },
      ],
    }),
    scene({
      name: "office-read-document",
      props: [inHand("folder", AutoMovieArchetypeDeskTools.create({
        location: LOCATION, id: "folder", kind: "fileFolder", ...AutoMovieArchetypeDeskTools.REFERENCE.fileFolder,
      }), "left", "tabGrip")],
      play: Office.readDocumentOrBook({
        prop: "folder", hand: "left", grip: "tabGrip", support: "spine", place: shown, page: siteOf("folder", "coverEdge"), raise: 0.8,
        stretches: [{ name: "text", seconds: 2, lines: 2, sweep: 4 }],
      }),
      promises: [
        actingOrder("text", "lowered"), raised("folder", "tabGrip"), ...scans("text", "lowered", 4),
        ...(["leftHand", "rightHand"] as const).map((part): IMotionFeaturePromise => ({
          type: "contact", part, with: "folder", open: true, during: actingDuring("text", "lowered"),
        })),
        { type: "contact", part: "rightHand", with: "folder", open: false, during: actingAt("end") },
      ],
    }),
  ];
}

/** Open a tote's pocket and shut it, take a stamp out of the tote, and sling it. */
function bag(): readonly IMotionFeatureCase[] {
  const tote = AutoMovieArchetypeBag.create({
    location: LOCATION, id: "tote", kind: "tote", width: 0.34, height: 0.32, depth: 0.16,
    handleDrop: 0.18, strapDrop: 0.58, handleDiameter: 0.025, mass: 0.6, zip: { pullLength: 0.03 },
  });
  const onBench: IAutoMovieMotionPerformance.IProp = fixture("tote", tote, at(0, TOP, 0.55, 180));
  return [
    ...(["open", "close"] as const).map((action) => scene({
      name: `office-bag-${action}`,
      props: [BENCH, { ...onBench, travels: { zipSlide: action === "open" ? 0 : 0.238 } }],
      play: Office.zipAndSlingBag({
        // The front of the tote is toward the performer, so the zip opens to their right.
        action, hand: "right", pull: { type: "site", entity: "tote", site: "zipPull" }, slider: "zipSlide", travel: 0.23,
        steady: siteOf("tote", "handle"), pinch: 0.7, draw: 0.7, withdraw: 0.5,
      }),
      promises: [
        actingOrder("pinched", "drawn"),
        // The track runs to the performer's right.
        goesTo("tote", "zipPull", "pinched", "drawn", { x: action === "open" ? -1 : 1, y: 0, z: 0 }, 0.2),
        ...(["leftHand", "rightHand"] as const).map((part): IMotionFeaturePromise => ({
          type: "contact", part, with: "tote", open: true, during: actingDuring("pinched", "drawn"),
        })),
      ],
    })),
    scene({
      name: "office-bag-retrieve",
      props: [
        BENCH, onBench,
        loose("stamp", AutoMovieArchetypeDeskTools.create({
          location: LOCATION, id: "stamp", kind: "rubberStamp", ...AutoMovieArchetypeDeskTools.REFERENCE.rubberStamp,
        }), at(0, TOP + 0.01, 0.55)),
      ],
      play: Office.zipAndSlingBag({
        action: "retrieve", hand: "right", item: { type: "site", entity: "stamp", site: "handle" },
        mouth: world(-0.05, TOP + 0.4, 0.55), out: world(-0.2, TOP + 0.35, 0.3), dip: 0.6, bring: 0.7,
      }),
      promises: [
        actingOrder("itemHeld", "itemOut"),
        { type: "travel", point: siteAt("stamp", "handle"), from: actingEvent("itemHeld"), to: actingEvent("itemOut"), measure: "height", minimum: 0.3 },
        { type: "meet", a: siteAt("stamp", "handle"), b: { type: "world", point: { x: -0.2, y: TOP + 0.35, z: 0.3 } }, during: actingAt("end") },
        { type: "custody", subject: "a", prop: "stamp", during: actingAt("end") },
      ],
    }),
    scene({
      name: "office-bag-sling",
      props: [loose("tote", tote, at(-0.4, 0, 0.2, 90))],
      play: Office.zipAndSlingBag({
        action: "sling", bag: "tote", strap: "strap", hand: "right", shoulder: "right",
        over: world(-0.35, 1.6, 0.15), seat: { type: "site", site: "shoulderRight" }, lift: 0.7, lower: 0.4, withdraw: 0.4,
      }),
      promises: [
        actingOrder("strapHeld", "slung"),
        { type: "meet", a: siteAt("tote", "strap"), b: region("shoulderRight"), during: actingDuring("slung", "end") },
        { type: "contact", part: "rightHand", with: "tote", open: false, during: actingAt("end") },
        { type: "custody", subject: "a", prop: "tote", during: actingAt("end") },
      ],
    }),
  ];
}

/** Tap a folder even, staple a sheet, stamp it, and drop a folder into a drawer. */
function paperwork(): readonly IMotionFeatureCase[] {
  const tools = AutoMovieArchetypeDeskTools.REFERENCE;
  const folder = AutoMovieArchetypeDeskTools.create({ location: LOCATION, id: "folder", kind: "fileFolder", ...tools.fileFolder });
  const lying = at(0, TOP, 0.5);
  /** On its near edge, with half of its 31 cm above the desk. */
  const down = TOP + 0.155;
  const pad = at(-0.05, TOP, 0.55);
  const stampRest = at(-0.25, TOP, 0.5);
  const mark = { x: 0.12, y: TOP, z: 0.48 } as const;
  const face = siteAt("stamp", "stampFace");
  return [
    scene({
      name: "office-jog-stack",
      props: [BENCH, loose("folder", folder, lying)],
      play: Office.deskPaperworkAndStamp({
        mode: "jogStack", stack: "folder", holds: { left: { site: "tabGrip" }, right: { site: "spine" } },
        lying: { type: "world", transform: lying }, laid: { type: "world", transform: lying },
        edges: [{ name: "foot", down: world(0, down, 0.5, -90, X), up: world(0, down + 0.03, 0.5, -90, X), taps: 2, tap: 0.14 }],
        reach: 0.7, turn: 0.6,
      }),
      promises: [
        actingOrder("stackHeld", "footUp", "foot1", "foot1Up", "foot2", "foot2Up", "laid"),
        ...(["foot1", "foot2"] as const).map((tap): IMotionFeaturePromise => ({
          type: "travel", point: siteAt("folder", "tabGrip"), measure: "height",
          from: actingEvent(tap), to: actingEvent(`${tap}Up`), minimum: 0.025,
        })),
        {
          type: "travel", point: siteAt("folder", "tabGrip"), measure: "height",
          from: actingEvent("footUp"), to: actingEvent("foot1"), maximum: -0.025,
        },
        ...(["leftHand", "rightHand"] as const).map((part): IMotionFeaturePromise => ({
          type: "contact", part, with: "folder", open: true, during: actingDuring("foot1", "foot2"),
        })),
      ],
    }),
    scene({
      name: "office-staple",
      props: [
        BENCH,
        fixture("stapler", AutoMovieArchetypeDeskTools.create({
          location: LOCATION, id: "stapler", kind: "stapler", ...tools.stapler,
        }), at(-0.2, TOP, 0.5, 90)),
        inHand("sheet", AutoMovieArchetypePaper.create({
          location: LOCATION, id: "sheet", width: 0.21, length: 0.297, thickness: 0.0001, mass: 0.00499,
        }), "left", "grip"),
      ],
      play: Office.deskPaperworkAndStamp({
        // The mouth opens toward the performer's left, and the sheet's corner lies in it.
        mode: "staple", stapler: "stapler", hand: "right", paper: "sheet", inserted: world(-0.02, TOP + 0.022, 0.4, 180),
        align: 0.9, degrees: 3.9, press: 0.12, dwell: 0.15, withdraw: 0.5,
      }),
      promises: [
        actingOrder("ready", "pressed", "released"),
        goesTo("stapler", "pressPad", "ready", "pressed", { x: 0, y: -1, z: 0 }, 0.006),
        goesTo("stapler", "pressPad", "pressed", "released", { x: 0, y: 1, z: 0 }, 0.006),
        { type: "meet", a: region("palmRight"), b: siteAt("stapler", "pressPad"), during: actingDuring("ready", "released") },
        still("sheet", "face", "ready", "released"),
      ],
    }),
    scene({
      name: "office-stamp",
      props: [
        BENCH,
        {
          ...fixture("inkPad", AutoMovieArchetypeDeskTools.create({
            location: LOCATION, id: "inkPad", kind: "inkPad", ...tools.inkPad,
          }), pad),
          travels: { lid: 100 },
        },
        loose("stamp", AutoMovieArchetypeDeskTools.create({
          location: LOCATION, id: "stamp", kind: "rubberStamp", ...tools.rubberStamp,
        }), stampRest),
      ],
      play: Office.deskPaperworkAndStamp({
        mode: "stamp", stamp: "stamp", hand: "right", ink: siteOf("inkPad", "padFace"), mark: world(mark.x, mark.y, mark.z),
        over: world(0.04, TOP + 0.08, 0.5), rest: { type: "world", transform: stampRest },
        carry: 0.45, dab: 0.2, dwell: 0.3, withdraw: 0.4,
      }),
      promises: [
        actingOrder("stampHeld", "inked", "stamped", "lifted", "stampLeft"),
        { type: "meet", a: face, b: siteAt("inkPad", "padFace"), during: actingAt("inked"), flat: true },
        { type: "meet", a: face, b: { type: "world", point: mark, normal: { x: 0, y: 1, z: 0 } }, during: actingDuring("stamped", "lifted"), flat: true },
        { type: "travel", point: face, from: actingEvent("start"), to: actingEvent("end"), maximum: 0.01 },
        { type: "contact", part: "rightHand", with: "stamp", open: false, during: actingAt("end") },
      ],
    }),
    scene({
      name: "office-file-in-drawer",
      props: [
        fixture("chest", AutoMovieArchetypeDrawerUnit.create({
          location: LOCATION, id: "chest", kind: "chest", model: "3832-E12", mass: 35, height: 0.9,
        }, 1), at(0, 0, 0.85, 180)),
        inHand("folder", folder, "right", "tabGrip"),
      ],
      play: Office.deskPaperworkAndStamp({
        mode: "fileInDrawer", pull: { type: "site", entity: "chest", site: "pull3" }, drawer: "drawer3", travel: 0.3,
        hand: "left", folder: "folder", inside: world(0, 0.68, 0.5), reach: 0.7, slide: 0.7, drop: 0.7, setback: 0.2, withdraw: 0.4,
      }),
      promises: [
        actingOrder("pullHeld", "drawerOpen", "filed", "pushing", "drawerShut"),
        goesTo("chest", "pull3", "pullHeld", "drawerOpen", { x: 0, y: 0, z: -1 }, 0.25),
        goesTo("chest", "pull3", "pushing", "drawerShut", AHEAD, 0.25),
        { type: "contact", part: "rightHand", with: "folder", open: false, during: actingAt("end") },
        { type: "travel", point: siteAt("folder", "tabGrip"), from: actingEvent("drawerOpen"), to: actingEvent("filed"), measure: "height", maximum: -0.05 },
      ],
    }),
  ];
}

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 48, column: 5,
};

/** The height of the workbench. */
const TOP = 0.92;

const X = { x: 1, y: 0, z: 0 } as const;
const AHEAD = { x: 0, y: 0, z: 1 } as const;

/** The act of a person who stood before it, on the average body. */
function scene(props: {
  name: string;
  props: NonNullable<IMotionFeatureCase["props"]>;
  play: IAutoMovieMotionHumanPlay;
  promises: readonly IMotionFeaturePromise[];
}): IMotionFeatureCase {
  const { name, play, promises } = props;
  return {
    name, location: LOCATION, promises, props: props.props, performers: [PERFORMER],
    composition: STANDING.play({ id: "act", location: LOCATION, ...play }),
  };
}

function siteAt(prop: string, site: string): IMotionFeaturePoint {
  return { type: "site", prop, site };
}

function region(name: AutoMovieHumanoidRegion): IMotionFeaturePoint {
  return { type: "region", region: name };
}

/** A site of a prop goes at least these metres between two instants, along a direction where one is given. */
function goesTo(
  prop: string, site: string, from: string, to: string, along: IAutoMovieVector3 | undefined, minimum: number,
): IMotionFeaturePromise {
  return {
    type: "travel", point: siteAt(prop, site), from: actingEvent(from), to: actingEvent(to), minimum,
    ...(along === undefined ? {} : { along }),
  };
}

/** A site of a prop is where it was. */
function still(prop: string, site: string, from: string, to: string): IMotionFeaturePromise {
  return {
    type: "travel", point: siteAt(prop, site), from: actingEvent(from), to: actingEvent(to),
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
  };
}

/** A place on the performer stays within these metres of a site. */
function actingApartFrom(
  name: AutoMovieHumanoidRegion, prop: string, site: string, during: IMotionFeatureCase.Span, maximum: number,
): IMotionFeaturePromise {
  return { type: "apart", a: region(name), b: siteAt(prop, site), during, maximum };
}

/** The head reaches one end of the first line at a quarter of two lines, and the other end at three quarters. */
function scans(from: string, to: string, sweep: number): readonly IMotionFeaturePromise[] {
  const share = (k: number): IMotionFeatureCase.IShare => ({ type: "share", from: actingEvent(from), to: actingEvent(to), share: k });
  return [{
    type: "bend", bone: "head", axis: "twist", since: share(3 / 4), during: { type: "at", instants: [share(1 / 4)] }, minimum: sweep,
  }];
}

/**
 * A person at a workbench opens a laptop and shuts it. One hand holds the lid's
 * edge until it has turned, the other palm lies on the deck meanwhile, the deck
 * stays where it stood, and the eyes end on the display that was opened.
 */
function lids(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "office-laptop-open",
      location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 20, column: 7 },
      performers: [PERFORMER],
      props: [BENCH, { ...LAPTOP, travels: { hinge: OPENING } }],
      composition: STANDING.play({
        id: "laptop",
        location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 24, column: 29 },
        ...AutoMovieMotionHumanChain.modify(
          Office.openCloseLaptop({
            laptop: LAPTOP.id, hand: "right", steady: "palmRestSteady", gripClosed: 0.14, turn: 1.2, move: Office.LIDS.open,
          }),
          { gaze: {
            target: { type: "site", entity: LAPTOP.id, site: "screen" },
            recruit: "head", start: "turnStart", end: "end",
          } },
        ),
      }),
      promises: [
        ...HANDS,
        { ...LID_TRAVEL, minimum: 0.1 },
        ...(["leftEye", "rightEye"] as const).map((bone): IMotionFeaturePromise => ({
          type: "aim",
          bone,
          at: { type: "site", prop: LAPTOP.id, site: "screen" },
          during: { type: "at", instants: [event("lidTurned")] },
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
        })),
      ],
    },
    {
      name: "office-laptop-close",
      location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 50, column: 7 },
      performers: [PERFORMER],
      props: [BENCH, LAPTOP],
      composition: STANDING.play({
        id: "laptop",
        location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 54, column: 29 },
        ...Office.openCloseLaptop({
          laptop: LAPTOP.id, hand: "right", steady: "palmRestSteady", gripClosed: 0.14, turn: 1, move: Office.LIDS.close,
        }),
      }),
      promises: [...HANDS, { ...LID_TRAVEL, maximum: -0.1 }],
    },
  ];
}

/** An instant of the act on the laptop. */
function event(name: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event: name, action: "laptop" };
}

const PERFORMER: IMotionFeatureCase.IPerformer = { subject: "a", body: "m-average" };

/** The person stands at the bench before the act. */
const STANDING = AutoMovieMotionHumanChain.subject("a").play({
  id: "stand",
  location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 74, column: 57 },
  ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
});

const BENCH: IAutoMovieMotionPerformance.IProp = AutoMovieMotionHumanObject.prop({
  id: "bench",
  location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 80, column: 77 },
  subject: AutoMovieArchetypeTable.create({
    kind: "workbench",
    id: "bench",
    location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 83, column: 36 },
    height: 0.92,
    mass: 52,
  }, 1),
  frame: { position: { x: 0, y: 0, z: 0.72 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  fixed: true,
});

/** How far the laptop's hinge turns, in degrees. It stands open at 0. */
const OPENING = Office.LIDS.open.angle;

/** The laptop lies on the bench with its keys toward the person. */
const LAPTOP: IAutoMovieMotionPerformance.IProp = AutoMovieMotionHumanObject.prop({
  id: "laptop",
  location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 98, column: 78 },
  subject: AutoMovieArchetypeLaptop.create({
    id: "laptop",
    location: { file: "packages/motions/src/executable/cases/feature/officeFeatures.ts", line: 101, column: 37 },
    model: "air13",
    opening: OPENING,
    margin: 0.008,
    lidThickness: 0.006,
    lidMass: 0.39,
    palmRest: { depth: 0.07, trackpadWidth: 0.1, trackpadDepth: 0.055 },
  }),
  frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  mounted: {
    prop: "bench",
    point: "top",
    offset: { position: { x: 0, y: 0, z: -0.13 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
  },
});

/** The lid's edge moves up or down while it is held. */
const LID_TRAVEL = {
  type: "travel",
  point: { type: "site", prop: "laptop", site: "lidGrip" },
  from: event("turnStart"),
  to: event("lidTurned"),
  measure: "height",
} as const satisfies IMotionFeaturePromise.ITravel;

/** What both hands do, whichever way the lid turns. */
const HANDS: readonly IMotionFeaturePromise[] = [
  { type: "order", instants: [event("lidHeld"), event("turnStart"), event("lidTurned"), event("end")] },
  {
    type: "meet",
    a: { type: "socket", socket: "gripRight" },
    b: { type: "site", prop: "laptop", site: "lidGrip" },
    during: { type: "between", from: event("turnStart"), to: event("lidTurned") },
  },
  {
    type: "meet",
    a: { type: "region", region: "palmLeft" },
    b: { type: "site", prop: "laptop", site: "palmRestSteady" },
    during: { type: "between", from: event("lidHeld"), to: event("lidTurned") },
  },
  {
    type: "travel",
    point: { type: "site", prop: "laptop", site: "palmRestSteady" },
    from: event("start"),
    to: event("end"),
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
  },
  { type: "end", base: "standing" },
];
