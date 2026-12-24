import {
  AutoMovieArchetypeBox, AutoMovieArchetypeDrinkware, AutoMovieArchetypePackingTools, AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieMotionHumanLogistics as Logistics } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { AHEAD, UP, X, at, facing, fixture, loose, siteOf, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/logisticsFixtures.ts", line: 1, column: 1,
};

/** A carton on a low table is cut open and emptied, or folded shut and taped. */
export function logisticsFixtures(): readonly MotionFixture[] {
  return [unbox(), pack()];
}

const DOWN = { x: 0, y: -1, z: 0 } as const;
const RIGHT = { x: -1, y: 0, z: 0 } as const;
const BACK = { x: 0, y: 0, z: -1 } as const;

const TABLE = 0.72;
const HEIGHT = 0.2;
const WIDTH = 0.36;
const LID = TABLE + HEIGHT;
const Z = 0.52;

const table = () => fixture("table", AutoMovieArchetypeTable.create({ kind: "desk", id: "table", location: LOCATION, height: TABLE, length: 1.2, depth: 0.635, mass: 40 }, 1), at(0, 0, 0.6));

/** A carton of 36 by 26 cm, its flaps shut or turned open by these degrees. */
function carton(open: number) {
  return {
    ...fixture("box", AutoMovieArchetypeBox.create({
      location: LOCATION, id: "box", width: WIDTH, height: HEIGHT, depth: 0.26, mass: 0.35, flaps: { board: 0.004, minorReach: 0.12 },
    }), at(0, TABLE, Z)),
    ...(open === 0 ? {} : { travels: { flapFront: open, flapBack: open, flapLeft: open, flapRight: open } }),
  };
}

const MAJOR = { left: "flapFront", right: "flapBack" } as const;
const MINOR = { left: "flapLeft", right: "flapRight" } as const;
const FOLD = { seconds: 0.8, reach: 0.6, settle: 0.1, withdraw: 0.3 } as const;

function unbox(): MotionFixture {
  const { REFERENCE, create } = AutoMovieArchetypePackingTools;
  const rest = at(-0.36, TABLE, 0.42);
  // The blade leans back from the way it goes.
  const blade = (x: number) => facing(x, LID - 0.006, Z, { x: 0.6, y: -0.8, z: 0 }, { x: -0.8, y: -0.6, z: 0 });
  return work({
      props: [
      table(), carton(0),
      loose("cutter", create({ location: LOCATION, id: "cutter", kind: "boxCutter", ...REFERENCE.boxCutter }), rest),
      loose("mug", AutoMovieArchetypeDrinkware.create({ location: LOCATION, id: "mug", kind: "mug", wall: 0.004, handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012, mass: 0.31 }, 1), at(0, TABLE + 0.004, Z)),
    ],
      play: act("unboxAndPackBox", {
      type: "unbox", box: "box", hand: "right",
      cut: {
        cutter: "cutter", ready: facing(-0.2, LID + 0.18, 0.4, { x: 0.8, y: -0.6, z: 0 }, BACK), blade: { from: blade(0.12), to: blade(-0.16) },
        steady: facing(0.18, TABLE + 0.08, Z - 0.04, X, UP), rest: { type: "rest", on: { type: "world", transform: rest } },
        reach: 0.7, way: 0.5, slide: 0.3, seconds: 0.9, withdraw: 0.3,
      },
      folds: [{ name: "majors", flaps: MAJOR, travel: 160, ...FOLD }, { name: "minors", flaps: MINOR, travel: 160, ...FOLD }],
      contents: {
        prop: "mug", grip: "body", out: facing(-0.1, LID + 0.18, 0.45, RIGHT, AHEAD), to: { type: "rest", on: world(-0.42, TABLE, 0.55) },
        reach: 0.7, way: 0.7, withdraw: 0.4,
      },
    }),
  });
}

function pack(): MotionFixture {
  const { REFERENCE, create } = AutoMovieArchetypePackingTools;
  const rest = at(-0.42, TABLE, 0.45);
  const { rollerDiameter, tapeThickness } = REFERENCE.packingTapeDispenser;
  /** From the axle of the roller to the box, with the tape between them. */
  const radius: number = rollerDiameter / 2 + tapeThickness;
  /** Half of the carton's width, and how far the tape goes down each wall. */
  const half: number = WIDTH / 2;
  const down = { near: 0.08, far: 0.05 } as const;
  /** Degrees the roller turns over this many metres of the box without a slip. A negative turn feeds tape. */
  const fed = (metres: number): number => -(metres / radius) * (180 / Math.PI);
  /** The axle lies along the depth of the box, and the handle goes ahead of the roller. */
  const roller = (x: number, y: number, lead: Parameters<typeof facing>[4]) => facing(x, y, Z, BACK, lead);
  const wall = { left: half + radius, right: -half - radius } as const;
  const top: number = LID + radius;
  const fold = (name: string, flaps: Logistics.IFold["flaps"]): Logistics.IFold => ({ name, flaps, travel: "rest", ...FOLD });
  return work({
      props: [
      table(), carton(160),
      loose("dispenser", create({ location: LOCATION, id: "dispenser", kind: "packingTapeDispenser", ...REFERENCE.packingTapeDispenser }), rest),
    ],
      play: act("unboxAndPackBox", {
      type: "packAndTape", box: "box", hand: "right", folds: [fold("minors", MINOR), fold("majors", MAJOR)],
      tape: {
        dispenser: "dispenser",
        // The frame's +Z is where the handle does not point.
        laid: [
          { name: "stuck", roller: roller(wall.left, LID - down.near, DOWN), turned: 0, seconds: 0.9 },
          { name: "atEdge", roller: roller(wall.left, LID, DOWN), turned: fed(down.near), seconds: 0.4 },
          { name: "onLid", roller: roller(half, top, X), turned: fed(down.near), seconds: 0.3 },
          { name: "acrossLid", roller: roller(-half, top, X), turned: fed(down.near + WIDTH), seconds: 1 },
          { name: "overEdge", roller: roller(wall.right, LID, UP), turned: fed(down.near + WIDTH), seconds: 0.3 },
          { name: "down", roller: roller(wall.right, LID - down.far, UP), turned: fed(down.near + WIDTH + down.far), seconds: 0.3 },
        ],
        flick: { roller: facing(-0.21, LID - 0.04, Z, BACK, { x: 0.42, y: 0.9, z: 0 }), seconds: 0.2 },
        rest: { type: "rest", on: { type: "world", transform: rest } }, reach: 0.7, way: 0.7, withdraw: 0.4,
      },
      smooth: { hand: "left", on: { type: "offset", of: siteOf("box", "top"), transform: at(0, 0, 0) }, along: { from: 0.12, to: -0.12 }, reach: 0.5, seconds: 0.8, withdraw: 0.4 },
    }),
  });
}
