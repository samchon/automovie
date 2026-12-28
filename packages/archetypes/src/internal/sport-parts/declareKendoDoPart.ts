import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
  IAutoMoviePartAssembly,
  IAutoMovieVector2,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeKendoDo } from "../../models/sport/equipment/AutoMovieArchetypeKendoDo";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { KENDO_DO_REFERENCE } from "../sport-implements/KENDO_DO_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";

type Measure = IStandingBodies.Measure;

const QUARTER = [
  [1, 0],
  [0.9239, 0.3827],
  [0.7071, 0.7071],
  [0.3827, 0.9239],
  [0, 1],
] as const;

const HALF = [
  ...QUARTER.slice(0, 4),
  ...QUARTER.map(([u, v]) => [-v, u] as const),
] as const;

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
  const plateHeight: Measure = input.plateHeight ?? M.times(0.62, height);
  const wrap: Measure = input.wrap ?? M.times(0.45, width);
  const chestArc: Measure = input.chestArc ?? KENDO_DO_REFERENCE.chestArc!;
  const massKg: Measure = input.massKg ?? 1.2;
  const colors = { ...SPORT_COLORS.kendoDo, ...input.colors };

  const chestHeight: Measure = M.less(height, plateHeight);
  const half: Measure = M.times(0.5, width);
  const foot: Measure = M.times(-0.5, height);
  const back: Measure = M.less(depth, wrap);
  const chest: Measure = M.times(0.5, chestArc);

  const band = (
    from: Measure,
    to: Measure,
  ): readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, string>[] => [
    { center: { x: 0, y: 0 }, radii: { x: half, y: wrap }, from, to },
    {
      center: { x: 0, y: 0 },
      radii: { x: M.less(half, pad), y: M.less(wrap, pad) },
      from: to,
      to: from,
    },
  ];

  const plateDrawing: NonNullable<IStandingBodies.ISolid["drawing"]> = Sketch.sweep<string>({
    correspondence: "parameter",
    spine: {
      points: [
        { x: 0, y: 0, z: M.times(-0.5, plateHeight) },
        { x: 0, y: 0, z: M.times(0.5, plateHeight) },
      ],
      normal: { x: 1, y: 0, z: 0 },
    },
    stations: ([[0, 0], [0.05, 0], [0.055, 0.14], [0.945, 0.14], [0.95, 0], [1, 0]] as const).map(
      ([at, cut]) => {
        const arc = (within: number) =>
          HALF.map(([u, v]) => ({
            x: M.times(u, M.less(half, M.times(within, pad))),
            y: M.times(v, M.less(wrap, M.times(within, pad))),
          }));
        return {
          at,
          section: {
            type: "polygon" as const,
            points: [...arc(cut), ...arc(1 - cut).reverse()] as readonly IAutoMovieVector2[],
          },
        };
      },
    ),
  });

  const plateMidY: Measure = M.plus(foot, M.times(0.5, plateHeight));
  const strikeX: Measure = M.times(Math.SQRT1_2, half);
  const strikeZ: Measure = M.plus(back, M.times(Math.SQRT1_2, wrap));

  return declareStandingBodies({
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
              outer: band(M.less(90, chest), M.plus(90, chest)),
              depth: chestHeight,
            },
            at: [0, M.plus(M.plus(foot, plateHeight), M.times(0.5, chestHeight)), back],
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
            at: [M.times(-1, strikeX), plateMidY, strikeZ],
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
}
