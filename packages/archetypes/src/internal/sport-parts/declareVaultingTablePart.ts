import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { turnedFrame } from "../part-templates/turnedFrame";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { VAULTING_TABLE_BANDS } from "../sport-implements/VAULTING_TABLE_BANDS";
import { VAULTING_TABLE_REFERENCE } from "../sport-implements/VAULTING_TABLE_REFERENCE";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * A gymnastics vaulting table standing on its base plate at the origin with its curved nose
 * facing the gymnast's run at `-Z`.
 */
export function declareVaultingTablePart(
  input: AutoMovieArchetypeVaultingTable.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeVaultingTable.Kind = input.kind ?? "men";
  const bands = VAULTING_TABLE_BANDS[kind];
  const height: Measure = input.height ?? bandMiddle(bands.height!);
  const length: Measure = input.length ?? bandMiddle(bands.length!);
  const width: Measure = input.width ?? bandMiddle(bands.width!);
  const baseThickness: Measure = input.baseThickness ?? 0.05;
  const columnDiameter: Measure = input.columnDiameter ?? 0.12;
  const topThickness: Measure = input.topThickness ?? 0.25;
  const noseLength: Measure = input.noseLength ?? VAULTING_TABLE_REFERENCE.noseLength;
  const noseDrop: Measure = input.noseDrop ?? VAULTING_TABLE_REFERENCE.noseDrop;
  const massKg: Measure = input.massKg ?? 80;
  const colors = { ...SPORT_COLORS.vaultingTable, ...input.colors };
  const dress = (piece: string) => dressOf(SPORT_DRESSES.vaultingTable, piece);

  const halfL: Measure = MEASURE.times(0.5, length);
  const topBottomY: Measure = MEASURE.less(height, topThickness);
  const colHeight: Measure = MEASURE.less(topBottomY, baseThickness);

  const topDrawing: IStandingBodies.ISolid["drawing"] = AutoMovieArchetypeSketch.sweep<string>({
    correspondence: "parameter",
    spine: {
      points: [
        { x: 0, y: 0, z: MEASURE.times(-0.5, width) },
        { x: 0, y: 0, z: MEASURE.times(0.5, width) },
      ],
      normal: { x: 1, y: 0, z: 0 },
    },
    stations: (
      [
        [0, 0.16],
        [0.02, 0.07],
        [0.05, 0.02],
        [0.09, 0],
        [0.91, 0],
        [0.95, 0.02],
        [0.98, 0.07],
        [1, 0.16],
      ] as const
    ).map(([at, inset]) => {
      const drawn: Measure = MEASURE.times(inset, topThickness);
      const inner: Measure = MEASURE.less(halfL, drawn);
      return {
        at,
        section: {
          type: "polygon",
          points: [
            { x: MEASURE.times(-1, inner), y: drawn },
            { x: inner, y: drawn },
            { x: inner, y: MEASURE.less(topThickness, drawn) },
            {
              center: { x: MEASURE.less(noseLength, halfL), y: MEASURE.less(topThickness, noseDrop) },
              radii: { x: MEASURE.less(noseLength, drawn), y: MEASURE.less(noseDrop, drawn) },
              from: 90, to: 180,
            },
          ],
        },
      };
    }),
  });

  return declareStandingBodies({
    base: "table",
    bodies: {
      table: {
        solids: {
          base: {
            material: "steel",
            color: colors.frame,
            weight: { type: "allocated" },
            shape: { type: "box", width, height: baseThickness, depth: length },
            at: [0, MEASURE.times(0.5, baseThickness), 0],
            drawing: dress("base"),
          },
          column: {
            material: "steel",
            color: colors.frame,
            weight: { type: "allocated" },
            shape: roundRod(colHeight, MEASURE.times(0.5, columnDiameter)),
            at: [0, baseThickness, 0],
          },
          top: {
            material: "composite",
            color: colors.top,
            weight: { type: "allocated" },
            shape: {
              type: "extrusion",
              depth: width,
              outer: [
                { x: MEASURE.times(-1, halfL), y: 0 },
                { x: halfL, y: 0 },
                { x: halfL, y: topThickness },
                {
                  center: {
                    x: MEASURE.plus(MEASURE.times(-1, halfL), noseLength),
                    y: MEASURE.less(topThickness, noseDrop),
                  },
                  radii: { x: noseLength, y: noseDrop },
                  from: 90,
                  to: 180,
                },
              ],
            },
            at: [0, topBottomY, 0],
            turn: turnedFrame("y", -90),
            drawing: topDrawing,
          },
        },
        sites: {
          top: {
            at: [0, height, MEASURE.times(0.5, noseLength)],
            surface: { type: "rectangle", width, depth: MEASURE.less(length, noseLength) },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
