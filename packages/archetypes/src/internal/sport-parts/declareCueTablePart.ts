import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCueTable } from "../../models/sport/court/AutoMovieArchetypeCueTable";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { CUE_TABLE_BANDS } from "../sport-implements/CUE_TABLE_BANDS";
import { CUE_TABLE_REFERENCE } from "../sport-implements/CUE_TABLE_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A 9 ft six-pocket pool table standing on the floor at the origin, length along `Z`,
 * with bored cabinet, six leather pocket bags, bed cloth and six cushioned rail sections.
 */
export function declareCueTablePart(
  input: AutoMovieArchetypeCueTable.IPartParams = {},
): IAutoMoviePartAssembly {
  const width: Measure = input.width ?? bandMiddle(CUE_TABLE_BANDS.width!);
  const length: Measure = input.length ?? bandMiddle(CUE_TABLE_BANDS.length!);
  const height: Measure = input.height ?? bandMiddle(CUE_TABLE_BANDS.height!);
  const nose: Measure = input.nose ?? bandMiddle(CUE_TABLE_BANDS.nose!);
  const ball = CUE_TABLE_BANDS.ballDiameter;
  const ballDiameter: Measure = input.ballDiameter ?? MEASURE.times(0.5, MEASURE.plus(ball.minimum, ball.maximum));
  const rail: Measure = input.rail ?? bandMiddle(CUE_TABLE_BANDS.rail!);
  const mouth: Measure = input.mouth ?? bandMiddle(CUE_TABLE_BANDS.mouth!);
  const sideMouth: Measure = input.sideMouth ?? bandMiddle(CUE_TABLE_BANDS.sideMouth!);
  const bedDepth: Measure = input.bedDepth ?? CUE_TABLE_REFERENCE.bedDepth;
  const pocket: Measure = input.pocket ?? CUE_TABLE_REFERENCE.pocket;
  const bagWall: Measure = input.bagWall ?? CUE_TABLE_REFERENCE.bagWall;
  const bagDepth: Measure = input.bagDepth ?? CUE_TABLE_REFERENCE.bagDepth;
  const massKg: Measure = input.massKg ?? 300;
  const colors = { ...SPORT_COLORS.cueTable, ...input.colors };
  const dress = (piece: string) => dressOf(SPORT_DRESSES.cueTable, piece);

  const corner: Measure = MEASURE.times(Math.SQRT1_2, mouth);
  const tray: Measure = MEASURE.less(height, bedDepth);
  const upstand: Measure = MEASURE.plus(MEASURE.times(nose, ballDiameter), bedDepth);
  const noseY: Measure = MEASURE.plus(tray, upstand);
  const run: Measure = MEASURE.less(MEASURE.times(0.5, length), MEASURE.plus(corner, MEASURE.times(0.5, sideMouth)));
  const across: Measure = MEASURE.less(width, MEASURE.times(2, corner));
  const outerW: Measure = MEASURE.plus(width, MEASURE.times(2, rail));
  const outerL: Measure = MEASURE.plus(length, MEASURE.times(2, rail));
  const halfOuterW: Measure = MEASURE.times(0.5, outerW);
  const halfOuterL: Measure = MEASURE.times(0.5, outerL);
  const halfW: Measure = MEASURE.times(0.5, width);
  const halfL: Measure = MEASURE.times(0.5, length);
  const halfRail: Measure = MEASURE.times(0.5, rail);
  const halfRun: Measure = MEASURE.times(0.5, run);

  const cornerX = (side: 1 | -1): Measure => MEASURE.times(MEASURE.times(side, 0.5), MEASURE.less(width, corner));
  const cornerZ = (end: 1 | -1): Measure => MEASURE.times(MEASURE.times(end, 0.5), MEASURE.less(length, corner));

  const pockets = [
    ["headLeftPocket", cornerX(1), cornerZ(-1)],
    ["headRightPocket", cornerX(-1), cornerZ(-1)],
    ["leftPocket", halfW, 0],
    ["rightPocket", MEASURE.times(-1, halfW), 0],
    ["footLeftPocket", cornerX(1), cornerZ(1)],
    ["footRightPocket", cornerX(-1), cornerZ(1)],
  ] as const;

  const solids: Record<string, IStandingBodies.Solid> = {
    cabinet: {
      material: "wood",
      color: colors.cabinet,
      weight: { type: "allocated" },
      shape: {
        type: "extrusion",
        outer: [
          { x: MEASURE.times(-1, halfOuterW), y: MEASURE.times(-1, halfOuterL) },
          { x: halfOuterW, y: MEASURE.times(-1, halfOuterL) },
          { x: halfOuterW, y: halfOuterL },
          { x: MEASURE.times(-1, halfOuterW), y: halfOuterL },
        ],
        holes: pockets.map(([, x, z]) => [
          {
            center: { x, y: z },
            radii: { x: pocket, y: pocket },
            from: 0,
            to: 360,
          },
        ]),
        depth: tray,
      },
      at: [0, MEASURE.times(0.5, tray), 0],
      turn: PART_FRAMES.Y_TO_POS_Z,
    },
    bedCenter: {
      material: "fabric",
      color: colors.cloth,
      weight: { type: "allocated" },
      shape: { type: "box", width: across, height: bedDepth, depth: length },
      at: [0, MEASURE.plus(tray, MEASURE.times(0.5, bedDepth)), 0],
    },
    railHead: {
      material: "wood",
      color: colors.rails,
      weight: { type: "allocated" },
      shape: { type: "box", width: across, height: upstand, depth: rail },
      at: [0, MEASURE.plus(tray, MEASURE.times(0.5, upstand)), MEASURE.times(-1, MEASURE.plus(halfL, halfRail))],
      drawing: dress("rail-head"),
    },
    railFoot: {
      material: "wood",
      color: colors.rails,
      weight: { type: "allocated" },
      shape: { type: "box", width: across, height: upstand, depth: rail },
      at: [0, MEASURE.plus(tray, MEASURE.times(0.5, upstand)), MEASURE.plus(halfL, halfRail)],
      drawing: dress("rail-foot"),
    },
  };

  const bagInner: Measure = MEASURE.less(pocket, bagWall);
  const bagBottomY: Measure = MEASURE.less(tray, bagDepth);
  const sites: Record<string, IStandingBodies.ISite> = {
    top: {
      at: [0, height, 0],
      surface: { type: "rectangle", width, depth: length },
    },
    headRail: {
      at: [0, noseY, MEASURE.times(-1, halfL)],
      turn: PART_FRAMES.TURN_180_Y,
      surface: { type: "span", length: across, radius: MEASURE.times(0.5, ballDiameter) },
    },
    footRail: {
      at: [0, noseY, halfL],
      surface: { type: "span", length: across, radius: MEASURE.times(0.5, ballDiameter) },
    },
  };

  for (const [name, px, pz] of pockets) {
    solids[`${name}BagFloor`] = {
      material: "leather",
      color: colors.bags,
      weight: { type: "allocated" },
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: pocket },
          { y: bagWall, outer: pocket },
        ],
      },
      at: [px, bagBottomY, pz],
    };
    solids[`${name}Bag`] = {
      material: "leather",
      color: colors.bags,
      weight: { type: "allocated" },
      shape: {
        type: "tube",
        stations: [
          { y: bagWall, inner: bagInner, outer: pocket },
          { y: bagDepth, inner: bagInner, outer: pocket },
        ],
      },
      at: [px, bagBottomY, pz],
      drawing: dress(`${name}Bag`),
    };
    sites[name] = {
      at: [px, height, pz],
      surface: { type: "round", radius: pocket },
    };
  }

  const sideCenterZ = (end: 1 | -1): Measure =>
    MEASURE.times(end, MEASURE.plus(MEASURE.times(0.5, sideMouth), halfRun));

  for (const [side, railName, bedName, xSign, zSign] of [
    ["left", "rail-left", "bedSideLeftHead", 1, -1],
    ["leftFoot", "rail-left-foot", "bedSideLeftFoot", 1, 1],
    ["right", "rail-right", "bedSideRightHead", -1, -1],
    ["rightFoot", "rail-right-foot", "bedSideRightFoot", -1, 1],
  ] as const) {
    const cz: Measure = sideCenterZ(zSign);
    solids[railName] = {
      material: "wood",
      color: colors.rails,
      weight: { type: "allocated" },
      shape: { type: "box", width: rail, height: upstand, depth: run },
      at: [MEASURE.times(xSign, MEASURE.plus(halfW, halfRail)), MEASURE.plus(tray, MEASURE.times(0.5, upstand)), cz],
      drawing: dress(railName),
    };
    solids[bedName] = {
      material: "fabric",
      color: colors.cloth,
      weight: { type: "allocated" },
      shape: { type: "box", width: corner, height: bedDepth, depth: run },
      at: [
        MEASURE.times(xSign, MEASURE.less(halfW, MEASURE.times(0.5, corner))),
        MEASURE.plus(tray, MEASURE.times(0.5, bedDepth)),
        cz,
      ],
    };
    if (side === "left") {
      sites["leftRail"] = {
        at: [halfW, noseY, cz],
        turn: [0, Math.SQRT1_2, 0, Math.SQRT1_2],
        surface: { type: "span", length: run, radius: MEASURE.times(0.5, ballDiameter) },
      };
    } else if (side === "right") {
      sites["rightRail"] = {
        at: [MEASURE.times(-1, halfW), noseY, cz],
        turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
        surface: { type: "span", length: run, radius: MEASURE.times(0.5, ballDiameter) },
      };
    }
  }

  return declareStandingBodies({
    base: "table",
    bodies: {
      table: { solids, sites },
    },
    totalKg: massKg,
    rig: {
      symmetries: [
        declareMirrorSymmetry([
          ["leftRail", "rightRail"],
          ["headLeftPocket", "headRightPocket"],
          ["leftPocket", "rightPocket"],
          ["footLeftPocket", "footRightPocket"],
        ]),
      ],
    },
  });
}
