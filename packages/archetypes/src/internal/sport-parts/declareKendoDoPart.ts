import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeKendoDo } from "../../models/sport/equipment/AutoMovieArchetypeKendoDo";
import { MEASURE } from "../authored-measures/MEASURE";
import { ellipsePoint } from "../object-parts/ellipsePoint";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { KENDO_DO_REFERENCE } from "../sport-implements/KENDO_DO_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";

type Measure = IStandingBodies.Measure;

/**
 * The do, the breastplate of kendo armour, standing as worn facing `+Z`, `+Y` up and wearer's
 * left toward `+X`.
 */
export function declareKendoDoPart(
  input: AutoMovieArchetypeKendoDo.IPartParams = {},
): IAutoMoviePartAssembly {
  const width: Measure = input.width ?? 0.36;
  const height: Measure = input.height ?? 0.4;
  const depth: Measure = input.depth ?? 0.06;
  const pad: Measure = input.padThickness ?? 0.02;
  const plateHeight: Measure = input.plateHeight ?? MEASURE.times(0.62, height);
  const wrap: Measure = input.wrap ?? MEASURE.times(0.45, width);
  const chestArc: Measure = input.chestArc ?? KENDO_DO_REFERENCE.chestArc;
  const massKg: Measure = input.massKg ?? 1.2;
  const colors = { ...SPORT_COLORS.kendoDo, ...input.colors };

  const chestHeight: Measure = MEASURE.less(height, plateHeight);
  const half: Measure = MEASURE.times(0.5, width);
  const foot: Measure = MEASURE.times(-0.5, height);
  const back: Measure = MEASURE.less(depth, wrap);
  const chest: Measure = MEASURE.times(0.5, chestArc);

  const band = (
    from: Measure,
    to: Measure,
  ): readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string>[] => [
    { center: { x: 0, y: 0 }, radii: { x: half, y: wrap }, from, to },
    {
      center: { x: 0, y: 0 },
      radii: { x: MEASURE.less(half, pad), y: MEASURE.less(wrap, pad) },
      from: to,
      to: from,
    },
  ];

  const plateDrawing: NonNullable<IStandingBodies.ISolid["drawing"]> = AutoMovieArchetypeSketch.sweep<string>({
    correspondence: "parameter",
    spine: {
      points: [
        { x: 0, y: 0, z: MEASURE.times(-0.5, plateHeight) },
        { x: 0, y: 0, z: MEASURE.times(0.5, plateHeight) },
      ],
      normal: { x: 1, y: 0, z: 0 },
    },
    stations: ([[0, 0], [0.05, 0], [0.055, 0.14], [0.945, 0.14], [0.95, 0], [1, 0]] as const).map(
      ([at, cut]) => {
        const arc = (within: Measure, from: number, to: number) => ({
          center: { x: 0, y: 0 },
          radii: {
            x: MEASURE.less(half, MEASURE.times(within, pad)),
            y: MEASURE.less(wrap, MEASURE.times(within, pad)),
          },
          from, to, segments: 8,
        });
        return {
          at,
          section: {
            type: "polygon" as const,
            points: [arc(cut, 0, 180), arc(MEASURE.less(1, cut), 180, 0)],
          },
        };
      },
    ),
  });

  const plateMidY: Measure = MEASURE.plus(foot, MEASURE.times(0.5, plateHeight));
  const strike = ellipsePoint("kendoDo", half, wrap, 45);
  const strikeX: Measure = strike.x;
  const strikeZ: Measure = MEASURE.plus(back, strike.y);

  const plate = declareStandingBodies({
    base: "do",
    bodies: {
      do: {
        solids: {
          plate: {
            material: "composite",
            color: colors.plate,
            weight: { type: "allocated", share: 0.65 },
            shape: { type: "extrusion", outer: band(0, 180), depth: plateHeight },
            at: [0, plateMidY, back],
            turn: PART_FRAMES.Y_TO_POS_Z,
            drawing: plateDrawing,
          },
          chest: {
            material: "fabric",
            color: colors.pad,
            weight: { type: "allocated", share: 0.35 },
            shape: {
              type: "extrusion",
              outer: band(MEASURE.less(90, chest), MEASURE.plus(90, chest)),
              depth: chestHeight,
            },
            at: [0, MEASURE.plus(MEASURE.plus(foot, plateHeight), MEASURE.times(0.5, chestHeight)), back],
            turn: PART_FRAMES.Y_TO_POS_Z,
          },
        },
        sites: {
          wear: {
            at: [0, 0, 0],
            turn: PART_FRAMES.Y_TO_NEG_Z,
            surface: { type: "point" },
          },
          hidariDo: {
            at: [strikeX, plateMidY, strikeZ],
            turn: [0.5, 0.5, -0.5, 0.5],
            surface: { type: "point" },
          },
          migiDo: {
            at: [MEASURE.times(-1, strikeX), plateMidY, strikeZ],
            turn: [-0.5, 0.5, 0.5, 0.5],
            surface: { type: "point" },
          },
        },
      },
    },
    totalKg: massKg,
    ...(input.pressed !== undefined
      ? { rig: { materials: [{ id: "fabric", pressed: input.pressed }] } }
      : {}),
  });
  return strike.bind(plate);
}
