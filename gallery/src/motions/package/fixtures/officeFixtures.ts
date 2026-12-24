import {
  AutoMovieArchetypeBag, AutoMovieArchetypeBoard, AutoMovieArchetypeBook, AutoMovieArchetypeComputerMouse,
  AutoMovieArchetypeDeskTools, AutoMovieArchetypeDrawerUnit, AutoMovieArchetypeLaptop, AutoMovieArchetypePaper,
  AutoMovieArchetypePen, AutoMovieArchetypePresentationTools,
} from "@automovie/archetypes";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import { AutoMovieMotionHumanOffice as Office } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { TOP, X, at, bench, fixture, inHand, loose, siteOf, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/officeFixtures.ts", line: 1, column: 1,
};

/**
 * Work at a desk, a board and a bag. Every tool ends its way where the work needs it,
 * and what is left to the other hand happens meanwhile.
 */
export function officeFixtures(): readonly MotionFixture[] {
  return [
    ...computer(), ...notebook(), ...board(), ...reading(), ...bag(), ...paperwork(),
  ];
}

/** Type, slide and click a mouse, roll its wheel and read; then scroll on the trackpad. */
function computer(): readonly MotionFixture[] {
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
    work({
      props: [
        bench(), laptop(),
        loose("mouse", AutoMovieArchetypeComputerMouse.create({
          location: LOCATION, id: "mouse", kind: "mouse", ...AutoMovieArchetypeComputerMouse.REFERENCE.mouse,
        }), at(-0.28, TOP, 0.55)),
      ],
      play: act("mouseAndKeyboardWorkflow", { beats: [
        { type: "type", name: "typed", keyboard: "laptop", text: "hello" },
        {
          type: "mouse", name: "mouse", mouse: "mouse", hand: "right", reach: 0.5, at: world(-0.28, TOP, 0.55),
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
    }),
    work({
      props: [bench(), laptop()],
      play: act("mouseAndKeyboardWorkflow", { beats: [{
        type: "trackpad", name: "scroll", hand: "right", reach: 0.6, fingers: scroll,
        // The heel of the hand rests ahead of the deck, its fingers toward the display.
        wrist: {
          type: "offset", of: siteOf("laptop", "trackpad"),
          transform: { position: { x: 0.01, y: 0.035, z: 0.16 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
        },
        count: 2, slide: 0.35, lift: 0.08, lower: 0.12, withdraw: 0.4,
      }] }),
    }),
  ];
}

/** Write, sketch and sign in a notebook with a clicked or an uncapped pen. */
function notebook(): readonly MotionFixture[] {
  const { REFERENCE } = AutoMovieArchetypeBook;
  /**
   * The top leaf of the open notebook, which lies to the writer's right. The turning leaf
   * lies on the back half of the book, whose two halves close around it.
   *
   * @todo Waits for a site of the archetypes' book on the leaf that lies open. Then the pen
   *   aims at that site and this height goes.
   */
  const page = { x: -0.1, y: TOP + (REFERENCE.thickness + REFERENCE.leaf) / 2, z: 0.5 } as const;
  const surface: IAutoMovieMotionFrameTarget = world(page.x, page.y, page.z);
  const book: IAutoMovieMotionPerformance.IProp = {
    ...fixture("notebook", AutoMovieArchetypeBook.create({ location: LOCATION, id: "notebook", ...REFERENCE }), at(page.x, TOP, page.z)),
    travels: { hinge: 180 },
  };
  const pen: IAutoMovieMotionPerformance.IProp = inHand("pen", AutoMovieArchetypePen.create({
    location: LOCATION, id: "pen", length: 0.135, thickness: 0.011, mass: 0.0105,
    clickButton: { length: 0.008, diameter: 0.006, travel: 0.005 },
  }), "right", "grip");
  const shared = {
    pen: "pen", tip: "face", hand: "right", surface, approach: 0.7, withdraw: 0.5,
    anchor: world(page.x + 0.045, page.y, page.z - 0.04, 180),
  } as const;
  return [
    work({
      props: [bench(), book, pen],
      play: act("writeLines", {
        ...shared,
        click: { button: "clickButton", travel: 0.005, press: 0.08, hold: 0.06 },
        flip: { book: "notebook", hand: "left", degrees: 170, pinch: 0.6, turn: 0.7, withdraw: 0.4 },
      }),
    }),
    work({
      props: [bench(), book, pen],
      play: act("sketch", shared),
    }),
    work({
      props: [bench(), book, pen],
      play: act("sign", shared),
    }),
  ];
}

/** Write on a whiteboard along two steps, wipe it, and point with a laser. */
function board(): readonly MotionFixture[] {
  const whiteboard: IAutoMovieMotionPerformance.IProp = fixture("board", AutoMovieArchetypeBoard.create({
    location: LOCATION, id: "board", kind: "whiteboard", size: "48-15/32x72-1/2", mass: 15,
  }, 1), at(0, 0, 0.55, 180));
  /** 13 cm under the middle of the board, +Y out of it, +X to the writer's left and +Z up. */
  const surface: IAutoMovieMotionFrameTarget = { type: "offset", of: siteOf("board", "face"), transform: at(0, 0, 0.13, 180) };
  const tools = AutoMovieArchetypePresentationTools.REFERENCE;
  /** The entered place of a foot, moved to the writer's right. */
  const aside = (site: "soleLeft" | "soleRight"): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: { type: "root" }, axes: "of",
    x: { from: { type: "site", site }, metres: -0.3 }, y: { from: { type: "site", site } }, z: { from: { type: "site", site } },
  });
  /** On the tray to the writer's right, 4 cm behind its front edge. */
  const rest = at(0.15, 0, -0.04, 180);
  return [
    work({
      props: [
        whiteboard,
        inHand("marker", AutoMovieArchetypePresentationTools.create({
          location: LOCATION, id: "marker", kind: "whiteboardMarker", ...tools.whiteboardMarker,
        }), "right", "grip"),
      ],
      play: act("whiteboardPresentAndErase", {
        mode: "write", marker: "marker", tip: "tip", hand: "right", surface, approach: 0.8,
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
    }),
    work({
      props: [
        whiteboard,
        {
          ...loose("eraser", AutoMovieArchetypePresentationTools.create({
            location: LOCATION, id: "eraser", kind: "boardEraser", ...tools.boardEraser,
          }), at(0, 0, 0)),
          mounted: { prop: "board", point: "tray", offset: rest },
        },
      ],
      play: act("whiteboardPresentAndErase", {
        mode: "erase", eraser: "eraser", hand: "right", surface,
        rest: { type: "offset", of: siteOf("board", "tray"), transform: rest },
        sweep: [{ x: 0.1, y: 0, z: 0.1 }, { x: -0.3, y: 0, z: 0.1 }, { x: -0.3, y: 0, z: 0.03 }, { x: 0.1, y: 0, z: 0.03 }],
        reach: 0.7, carry: 0.7, wipe: 1.4, withdraw: 0.4,
      }),
    }),
    work({
      props: [inHand("pointer", AutoMovieArchetypePresentationTools.create({
        location: LOCATION, id: "pointer", kind: "laserPointer", ...tools.laserPointer,
      }), "right", "grip")],
      play: act("whiteboardPresentAndErase", {
        mode: "laserPoint", pointer: "pointer", hand: "right", from: world(-0.2, 1.25, 0.4), raise: 0.7,
        spots: [
          { name: "high", at: world(0.6, 2, 4), hold: 0.8, travel: 0.5 },
          { name: "low", at: world(-0.8, 1.2, 4), hold: 0.8, travel: 0.5 },
        ],
        buttonTravel: 0.001, press: 0.08, withdraw: 0.6,
      }),
    }),
  ];
}

/** Read a book and turn its leaf, snap the crease of a folded sheet, and read a folder with both hands. */
function reading(): readonly MotionFixture[] {
  /** Before the chest with the text toward the eyes. */
  const place = { x: 0, y: 1.25, z: 0.36 } as const;
  const shown: IAutoMovieMotionFrameTarget = world(place.x, place.y, place.z, -60, X);
  return [
    work({
      props: [{
        ...inHand("book", AutoMovieArchetypeBook.create({ location: LOCATION, id: "book", ...AutoMovieArchetypeBook.REFERENCE }), "right", "grip"),
        travels: { hinge: 180 },
      }],
      play: act("readDocumentOrBook", {
        prop: "book", hand: "right", grip: "grip", place: shown, page: siteOf("book", "page-edge"), raise: 0.8,
        stretches: [
          {
            name: "text", seconds: 1.6, lines: 2, sweep: 4,
            turn: { name: "leaf", site: "page-edge", degrees: 170, pinch: 0.5, turn: 0.6, withdraw: 0.4 },
          },
          { name: "next", seconds: 1.6, lines: 2, sweep: 4 },
        ],
      }),
    }),
    work({
      props: [inHand("paper", AutoMovieArchetypePaper.create({
        location: LOCATION, id: "paper", format: "foldedMap", thickness: 0.007, mass: 0.089,
      }, 1), "left", "grip")],
      play: act("readDocumentOrBook", {
        prop: "paper", hand: "left", grip: "grip", place: shown, page: siteOf("paper", "face"), raise: 0.8,
        stretches: [
          {
            name: "text", seconds: 1.2, lines: 1, sweep: 4,
            turn: { name: "crease", site: "fold-edge", degrees: 40, pinch: 0.5, turn: 0.18, back: 0.14, withdraw: 0.4 },
          },
          { name: "next", seconds: 0.8, lines: 1, sweep: 0 },
        ],
      }),
    }),
    work({
      props: [inHand("folder", AutoMovieArchetypeDeskTools.create({
        location: LOCATION, id: "folder", kind: "fileFolder", ...AutoMovieArchetypeDeskTools.REFERENCE.fileFolder,
      }), "left", "tabGrip")],
      play: act("readDocumentOrBook", {
        prop: "folder", hand: "left", grip: "tabGrip", support: "spine", place: shown, page: siteOf("folder", "coverEdge"), raise: 0.8,
        stretches: [{ name: "text", seconds: 2, lines: 2, sweep: 4 }],
      }),
    }),
  ];
}

/** Open a tote's pocket and shut it, take a stamp out of the tote, and sling it. */
function bag(): readonly MotionFixture[] {
  const tote = AutoMovieArchetypeBag.create({
    location: LOCATION, id: "tote", kind: "tote", width: 0.34, height: 0.32, depth: 0.16,
    handleDrop: 0.18, strapDrop: 0.58, handleDiameter: 0.025, mass: 0.6, zip: { pullLength: 0.03 },
  });
  const onBench: IAutoMovieMotionPerformance.IProp = fixture("tote", tote, at(0, TOP, 0.55, 180));
  return [
    ...(["open", "close"] as const).map((action) => work({
      props: [bench(), { ...onBench, travels: { zipSlide: action === "open" ? 0 : 0.238 } }],
      play: act("zipAndSlingBag", {
        // The front of the tote is toward the performer, so the zip opens to their right.
        action, hand: "right", pull: { type: "site", entity: "tote", site: "zipPull" }, slider: "zipSlide", travel: 0.23,
        steady: siteOf("tote", "handle"), pinch: 0.7, draw: 0.7, withdraw: 0.5,
      }),
    })),
    work({
      props: [
        bench(), onBench,
        loose("stamp", AutoMovieArchetypeDeskTools.create({
          location: LOCATION, id: "stamp", kind: "rubberStamp", ...AutoMovieArchetypeDeskTools.REFERENCE.rubberStamp,
        }), at(0, TOP + 0.01, 0.55)),
      ],
      play: act("zipAndSlingBag", {
        action: "retrieve", hand: "right", item: { type: "site", entity: "stamp", site: "handle" },
        mouth: world(-0.05, TOP + 0.4, 0.55), out: world(-0.2, TOP + 0.35, 0.3), reach: 0.7, dip: 0.6, bring: 0.7,
      }),
    }),
    work({
      props: [loose("tote", tote, at(-0.4, 0, 0.2, 90))],
      play: act("zipAndSlingBag", {
        action: "sling", bag: "tote", strap: "strap", hand: "right", shoulder: "right",
        over: world(-0.35, 1.6, 0.15), seat: { type: "site", site: "shoulderRight" }, reach: 0.7, lift: 0.7, lower: 0.4, withdraw: 0.4,
      }),
    }),
  ];
}

/** Tap a folder even, staple a sheet, stamp it, and drop a folder into a drawer. */
function paperwork(): readonly MotionFixture[] {
  const tools = AutoMovieArchetypeDeskTools.REFERENCE;
  const folder = AutoMovieArchetypeDeskTools.create({ location: LOCATION, id: "folder", kind: "fileFolder", ...tools.fileFolder });
  const lying = at(0, TOP, 0.5);
  /** Where its middle is as it stands on its near edge. */
  const down = TOP + tools.fileFolder.depth / 2;
  const pad = at(-0.05, TOP, 0.55);
  const stampRest = at(-0.25, TOP, 0.5);
  const mark = { x: 0.12, y: TOP, z: 0.48 } as const;
  return [
    work({
      props: [bench(), loose("folder", folder, lying)],
      play: act("deskPaperworkAndStamp", {
        mode: "jogStack", stack: "folder", holds: { left: { site: "tabGrip" }, right: { site: "spine" } },
        lying: { type: "world", transform: lying }, laid: { type: "world", transform: lying },
        edges: [{ name: "foot", down: world(0, down, 0.5, -90, X), up: world(0, down + 0.03, 0.5, -90, X), taps: 2, tap: 0.14 }],
        reach: 0.7, turn: 0.6,
      }),
    }),
    work({
      props: [
        bench(),
        fixture("stapler", AutoMovieArchetypeDeskTools.create({
          location: LOCATION, id: "stapler", kind: "stapler", ...tools.stapler,
        }), at(-0.2, TOP, 0.5, 90)),
        inHand("sheet", AutoMovieArchetypePaper.create({
          location: LOCATION, id: "sheet", format: "sheet", width: 0.21, length: 0.297, thickness: 0.0001, mass: 0.00499,
        }), "left", "grip"),
      ],
      play: act("deskPaperworkAndStamp", {
        // The mouth opens toward the performer's left, and the sheet's corner lies in it.
        mode: "staple", stapler: "stapler", hand: "right", paper: "sheet", inserted: world(-0.02, TOP + 0.022, 0.4, 180),
        align: 0.9, degrees: 3.9, press: 0.12, dwell: 0.15, withdraw: 0.5,
      }),
    }),
    work({
      props: [
        bench(),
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
      play: act("deskPaperworkAndStamp", {
        mode: "stamp", stamp: "stamp", hand: "right", ink: siteOf("inkPad", "padFace"), mark: world(mark.x, mark.y, mark.z),
        over: world(0.04, TOP + 0.08, 0.5), rest: { type: "world", transform: stampRest },
        reach: 0.6, carry: 0.45, dab: 0.2, dwell: 0.3, withdraw: 0.4,
      }),
    }),
    work({
      props: [
        fixture("chest", AutoMovieArchetypeDrawerUnit.create({
          location: LOCATION, id: "chest", kind: "chest", model: "3832-E12", mass: 35, height: 0.9,
        }, 1), at(0, 0, 0.85, 180)),
        inHand("folder", folder, "right", "tabGrip"),
      ],
      play: act("deskPaperworkAndStamp", {
        mode: "fileInDrawer", pull: { type: "site", entity: "chest", site: "pull3" }, drawer: "drawer3", travel: 0.3,
        hand: "left", folder: "folder", inside: world(0, 0.68, 0.5), reach: 0.7, slide: 0.7, drop: 0.7, setback: 0.2, withdraw: 0.4,
      }),
    }),
  ];
}

/** An open laptop that lies on the bench with its keys toward the person. */
function laptop(): IAutoMovieMotionPerformance.IProp {
  return {
    ...loose("laptop", AutoMovieArchetypeLaptop.create({
      location: LOCATION, id: "laptop", model: "air13", opening: Office.LIDS.open.angle, margin: 0.008, lidThickness: 0.006, lidMass: 0.39,
      palmRest: { depth: 0.07, trackpadWidth: 0.1, trackpadDepth: 0.055 },
    }), at(0, 0, 0)),
    travels: { hinge: Office.LIDS.open.angle },
    mounted: { prop: "bench", point: "top", offset: at(0, 0, -0.13, 180) },
  };
}
