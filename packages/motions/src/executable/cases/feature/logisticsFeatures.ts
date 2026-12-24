import {
  AutoMovieArchetypeBox, AutoMovieArchetypeDrinkware, AutoMovieArchetypePackingTools, AutoMovieArchetypeTable,
} from "@automovie/archetypes";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanLogistics as Logistics } from "../../../templates/everyday/tasks/AutoMovieMotionHumanLogistics";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, facing, goesTo, gripsOn, point, region, siteAt, touches, UP, workCase, X } from "./workCase";

const { at, fixture, loose, siteOf, world } = socialActCase;

/** A carton on a low table is cut open and emptied, or folded shut and taped. */
export function logisticsFeatures(): readonly IMotionFeatureCase[] {
  return [unbox(), pack()];
}

const DOWN = { x: 0, y: -1, z: 0 } as const;
const RIGHT = { x: -1, y: 0, z: 0 } as const;
const BACK = { x: 0, y: 0, z: -1 } as const;

const TABLE = 0.72;
const HEIGHT = 0.2;
const LID = TABLE + HEIGHT;
const Z = 0.52;

const table = () => fixture("table", AutoMovieArchetypeTable.create({ kind: "desk", id: "table", location: LOCATION, height: TABLE, length: 1.2, depth: 0.635, mass: 40 }, 1), at(0, 0, 0.6));

/** A carton of 36 by 26 cm, its flaps shut or turned open by these degrees. */
function carton(open: number) {
  return {
    ...fixture("box", AutoMovieArchetypeBox.create({
      location: LOCATION, id: "box", width: 0.36, height: HEIGHT, depth: 0.26, mass: 0.35, flaps: { board: 0.004, minorReach: 0.12 },
    }), at(0, TABLE, Z)),
    ...(open === 0 ? {} : { travels: { flapFront: open, flapBack: open, flapLeft: open, flapRight: open } }),
  };
}

const MAJOR = { left: "flapFront", right: "flapBack" } as const;
const MINOR = { left: "flapLeft", right: "flapRight" } as const;
/** The same flaps stated by joint and edge, as those of a box with other names are. */
const MINOR_STATED = {
  left: { articulation: "flapLeft", handle: "flapLeftEdge" }, right: { articulation: "flapRight", handle: "flapRightEdge" },
} as const satisfies Logistics.IFold["flaps"];
const FOLD = { seconds: 0.8, reach: 0.6, settle: 0.1, withdraw: 0.3 } as const;

/** Both flaps are held while they turn. */
function turns(name: string, flaps: Readonly<Record<"left" | "right", Logistics.Flap>>): readonly IMotionFeaturePromise[] {
  return (["left", "right"] as const).flatMap((side) => [
    gripsOn(side, "box", `${flaps[side]}Edge`, `${name}Held`, name),
    goesTo("box", `${flaps[side]}Edge`, `${name}Held`, name, undefined, 0.15),
  ]);
}

function unbox(): IMotionFeatureCase {
  const { REFERENCE, create } = AutoMovieArchetypePackingTools;
  const rest = at(-0.36, TABLE, 0.42);
  // The blade leans back from the way it goes.
  const blade = (x: number) => facing(x, LID - 0.006, Z, { x: 0.6, y: -0.8, z: 0 }, { x: -0.8, y: -0.6, z: 0 });
  return workCase({
    name: "logistics-unbox",
    props: [
      table(), carton(0),
      loose("cutter", create({ location: LOCATION, id: "cutter", kind: "boxCutter", ...REFERENCE.boxCutter }), rest),
      loose("mug", AutoMovieArchetypeDrinkware.create({ location: LOCATION, id: "mug", kind: "mug", wall: 0.004, handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012, mass: 0.31 }, 1), at(0, TABLE + 0.004, Z)),
    ],
    play: Logistics.unboxAndPackBox({
      type: "unbox", box: "box", hand: "right",
      cut: {
        cutter: "cutter", ready: facing(-0.2, LID + 0.18, 0.4, { x: 0.8, y: -0.6, z: 0 }, BACK), blade: { from: blade(0.12), to: blade(-0.16) },
        steady: facing(0.18, TABLE + 0.08, Z - 0.04, X, UP), rest: { type: "rest", on: { type: "world", transform: rest } },
        reach: 0.7, way: 0.5, slide: 0.3, seconds: 0.9, withdraw: 0.3,
      },
      folds: [{ name: "majors", flaps: MAJOR, travel: 160, ...FOLD }, { name: "minors", flaps: MINOR_STATED, travel: 160, ...FOLD }],
      contents: {
        prop: "mug", grip: "body", out: facing(-0.1, LID + 0.18, 0.45, RIGHT, AHEAD), to: { type: "rest", on: world(-0.42, TABLE, 0.55) },
        reach: 0.7, way: 0.7, withdraw: 0.4,
      },
    }),
    promises: [
      actingOrder("cutterTaken", "readied", "cutting", "cut", "cleared", "cutterPlaced", "majors", "minors", "contentTaken", "contentOut", "contentPlaced"),
      // The blade slides out of the body and back into it.
      { type: "apart", a: siteAt("cutter", "bladeTip"), b: siteAt("cutter", "grip"), during: actingDuring("cutting", "cut"), minimum: 0.14 },
      { type: "apart", a: siteAt("cutter", "bladeTip"), b: siteAt("cutter", "grip"), during: actingAt("cutterTaken", "cutterPlaced"), maximum: 0.13 },
      goesTo("cutter", "bladeTip", "cutting", "cut", RIGHT, 0.27),
      { type: "apart", a: siteAt("cutter", "bladeTip"), b: region("palmLeft"), during: actingDuring("cutting", "cut"), minimum: 0.1 },
      touches("left", "box", true, actingDuring("cutting", "cut")),
      ...turns("majors", MAJOR), ...turns("minors", MINOR),
      { type: "past", point: siteAt("mug", "body"), of: siteAt("box", "seamLine"), along: UP, minimum: 0.1, during: actingAt("contentOut") },
      { type: "apart", a: siteAt("mug", "body"), b: point(-0.42, TABLE, 0.55), during: actingAt("end"), maximum: 0.12 },
      touches("right", "mug", false, actingAt("end")),
    ],
  });
}

function pack(): IMotionFeatureCase {
  const { REFERENCE, create } = AutoMovieArchetypePackingTools;
  const rest = at(-0.42, TABLE, 0.45);
  const radius: number = 0.0102;
  /** The axle lies along the depth of the box, and the handle goes ahead of the roller. */
  const roller = (x: number, y: number, lead: Parameters<typeof facing>[4]) => facing(x, y, Z, BACK, lead);
  const wall = { left: 0.18 + radius, right: -0.18 - radius } as const;
  const top: number = LID + radius;
  const fold = (name: string, flaps: Logistics.IFold["flaps"]): Logistics.IFold => ({ name, flaps, travel: "rest", ...FOLD });
  /** The roller is as far over the lid as it is thick. */
  const rolling = (instants: IMotionFeatureCase.Span, y: number): IMotionFeaturePromise => ({
    type: "past", point: siteAt("dispenser", "roller"), of: { type: "world", point: { x: 0, y, z: 0 } } satisfies IMotionFeaturePoint,
    along: UP, during: instants, minimum: 0.008, maximum: 0.013,
  });
  return workCase({
    name: "logistics-pack-and-tape",
    props: [
      table(), carton(160),
      loose("dispenser", create({ location: LOCATION, id: "dispenser", kind: "packingTapeDispenser", ...REFERENCE.packingTapeDispenser }), rest),
    ],
    play: Logistics.unboxAndPackBox({
      type: "packAndTape", box: "box", hand: "right", folds: [fold("minors", MINOR), fold("majors", MAJOR)],
      tape: {
        dispenser: "dispenser",
        // The frame's +Z is where the handle does not point.
        laid: [
          { name: "stuck", roller: roller(wall.left, LID - 0.08, DOWN), turned: 0, seconds: 0.9 },
          { name: "atEdge", roller: roller(wall.left, LID, DOWN), turned: -450, seconds: 0.4 },
          { name: "onLid", roller: roller(0.18, top, X), turned: -450, seconds: 0.3 },
          { name: "acrossLid", roller: roller(-0.18, top, X), turned: -2470, seconds: 1 },
          { name: "overEdge", roller: roller(wall.right, LID, UP), turned: -2470, seconds: 0.3 },
          { name: "down", roller: roller(wall.right, LID - 0.05, UP), turned: -2750, seconds: 0.3 },
        ],
        flick: { roller: facing(-0.21, LID - 0.04, Z, BACK, { x: 0.42, y: 0.9, z: 0 }), seconds: 0.2 },
        rest: { type: "rest", on: { type: "world", transform: rest } }, reach: 0.7, way: 0.7, withdraw: 0.4,
      },
      smooth: { hand: "left", on: { type: "offset", of: siteOf("box", "top"), transform: at(0, 0, 0) }, along: { from: 0.12, to: -0.12 }, reach: 0.5, seconds: 0.8, withdraw: 0.4 },
    }),
    promises: [
      actingOrder("minors", "majors", "dispenserTaken", "stuck", "atEdge", "onLid", "acrossLid", "overEdge", "down", "severed", "smoothing", "smoothed"),
      ...turns("minors", MINOR), ...turns("majors", MAJOR),
      gripsOn("right", "dispenser", "handle", "dispenserTaken", "dispenserPlaced"),
      rolling(actingDuring("onLid", "acrossLid"), LID), goesTo("dispenser", "roller", "onLid", "acrossLid", RIGHT, 0.35),
      goesTo("dispenser", "roller", "stuck", "atEdge", UP, 0.075), goesTo("dispenser", "roller", "overEdge", "down", DOWN, 0.045),
      touches("left", "box", true, actingDuring("smoothing", "smoothed")),
      { type: "travel", point: region("palmLeft"), from: actingEvent("smoothing"), to: actingEvent("smoothed"), along: RIGHT, minimum: 0.22 },
    ],
  });
}

const LOCATION = here();
