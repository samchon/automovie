import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTableTennisTable } from "../../models/sport/court/AutoMovieArchetypeTableTennisTable";
import { MEASURE } from "../authored-measures/MEASURE";
import { squareNet } from "../contact-surfaces/squareNet";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { RACQUET_COLORS } from "../racquet-geometry/RACQUET_COLORS";
import { RACQUET_DRESSES } from "../racquet-geometry/RACQUET_DRESSES";
import { TABLE_TENNIS_TABLE_REFERENCE } from "../racquet-geometry/TABLE_TENNIS_TABLE_REFERENCE";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A regulation table tennis table standing on four legs over the origin, length along `Z`,
 * with clamped net posts and taped net across the middle.
 */
export function declareTableTennisTablePart(
  input: AutoMovieArchetypeTableTennisTable.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    length = TABLE_TENNIS_TABLE_REFERENCE.length,
    width = TABLE_TENNIS_TABLE_REFERENCE.width,
    height = TABLE_TENNIS_TABLE_REFERENCE.height,
    net = TABLE_TENNIS_TABLE_REFERENCE.net,
    overhang = TABLE_TENNIS_TABLE_REFERENCE.overhang,
    netThickness = TABLE_TENNIS_TABLE_REFERENCE.netThickness,
    netMesh = TABLE_TENNIS_TABLE_REFERENCE.netMesh,
    twine = TABLE_TENNIS_TABLE_REFERENCE.twine,
    netDensity = TABLE_TENNIS_TABLE_REFERENCE.netDensity,
    netBand = TABLE_TENNIS_TABLE_REFERENCE.netBand,
    post = TABLE_TENNIS_TABLE_REFERENCE.post,
    clamp = TABLE_TENNIS_TABLE_REFERENCE.clamp,
    clampWidth = TABLE_TENNIS_TABLE_REFERENCE.clampWidth,
    clampThickness = TABLE_TENNIS_TABLE_REFERENCE.clampThickness,
    top = TABLE_TENNIS_TABLE_REFERENCE.top,
    leg = TABLE_TENNIS_TABLE_REFERENCE.leg,
    inset = TABLE_TENNIS_TABLE_REFERENCE.inset,
    massKg = 130,
  } = input;
  const colors = { ...RACQUET_COLORS.tableTennisTable, ...input.colors };
  const dress = (piece: string) => dressOf(RACQUET_DRESSES.tableTennisTable, piece);

  const halfW: Measure = MEASURE.times(0.5, width);
  const halfL: Measure = MEASURE.times(0.5, length);
  const outer: Measure = MEASURE.plus(halfW, overhang);
  const reach: Measure = MEASURE.less(outer, MEASURE.times(2, post));
  const hem: Measure = MEASURE.less(net, netBand);
  const underside: Measure = MEASURE.less(height, top);
  const clampLen: Measure = MEASURE.less(MEASURE.plus(clamp, overhang), MEASURE.times(2, post));
  const postBottomY: Measure = MEASURE.less(underside, clampThickness);
  const postLen: Measure = MEASURE.less(MEASURE.plus(height, net), postBottomY);

  const solids: Record<string, IStandingBodies.Solid> = {
    top: {
      material: "wood",
      color: colors.top,
      weight: { type: "allocated" },
      shape: { type: "box", width, height: top, depth: length },
      at: [0, MEASURE.less(height, MEASURE.times(0.5, top)), 0],
      drawing: dress("top"),
    },
    net: {
      material: "fabric",
      color: colors.net,
      opacity: 0,
      weight: { type: "allocated", density: netDensity },
      shape: { type: "box", width: MEASURE.times(2, reach), height: hem, depth: netThickness },
      at: [0, MEASURE.plus(height, MEASURE.times(0.5, hem)), 0],
    },
    netMesh: {
      material: "fabric",
      color: colors.net,
      weight: { type: "drawing" },
      shape: squareNet<string>({
        corners: [
          { x: MEASURE.times(-1, reach), y: 0 },
          { x: reach, y: 0 },
          { x: reach, y: hem },
          { x: MEASURE.times(-1, reach), y: hem },
        ],
        pitch: netMesh,
        twine,
      }),
      at: [0, height, 0],
    },
    netBand: {
      material: "fabric",
      color: colors.band,
      weight: { type: "allocated", density: netDensity },
      shape: { type: "box", width: MEASURE.times(2, reach), height: netBand, depth: netThickness },
      at: [0, MEASURE.plus(height, hem, MEASURE.times(0.5, netBand)), 0],
    },
  };

  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    const px: Measure = MEASURE.times(side, MEASURE.less(outer, post));
    solids[`post-${name}`] = {
      material: "steel",
      color: colors.stand,
      weight: { type: "allocated" },
      shape: roundRod(postLen, post),
      at: [px, postBottomY, 0],
      drawing: dress(`post-${name}`),
    };
    const clampInnerX: Measure = MEASURE.less(halfW, clamp);
    solids[`clamp-${name}`] = {
      material: "steel",
      color: colors.stand,
      weight: { type: "allocated" },
      shape: { type: "box", width: clampLen, height: clampThickness, depth: clampWidth },
      at: [
        MEASURE.times(side, MEASURE.plus(clampInnerX, MEASURE.times(0.5, clampLen))),
        MEASURE.less(underside, MEASURE.times(0.5, clampThickness)),
        0,
      ],
      drawing: dress(`clamp-${name}`),
    };
  }

  for (const [name, sx, sz] of [
    ["leg-left-near", 1, -1],
    ["leg-left-far", 1, 1],
    ["leg-right-near", -1, -1],
    ["leg-right-far", -1, 1],
  ] as const) {
    solids[name] = {
      material: "steel",
      color: colors.stand,
      weight: { type: "allocated" },
      shape: { type: "box", width: leg, height: underside, depth: leg },
      at: [
        MEASURE.times(sx, MEASURE.less(halfW, inset)),
        MEASURE.times(0.5, underside),
        MEASURE.times(sz, MEASURE.less(halfL, inset)),
      ],
      drawing: dress(name),
    };
  }

  return declareStandingBodies({
    base: "table",
    bodies: {
      table: {
        solids,
        sites: {
          top: {
            at: [0, height, 0],
            surface: { type: "rectangle", width, depth: length },
          },
          net: {
            at: [0, MEASURE.plus(height, net), 0],
            surface: { type: "point" },
          },
          end: {
            at: [0, height, MEASURE.times(-1, halfL)],
            surface: { type: "point" },
          },
          far: {
            at: [0, height, halfL],
            surface: { type: "point" },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
