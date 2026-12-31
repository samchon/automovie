import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDart } from "../../models/sport/equipment/AutoMovieArchetypeDart";
import { MEASURE } from "../authored-measures/MEASURE";
import { DART_BUILD } from "../dart/DART_BUILD";
import { DART_COLORS } from "../dart/DART_COLORS";
import { DART_DRESS } from "../dart/DART_DRESS";
import { DART_REFERENCE } from "../dart/DART_REFERENCE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { turnedFrame } from "../part-templates/turnedFrame";
import { dressOf } from "./dressOf";
import { roundGrip } from "./roundGrip";

type Measure = IStandingBodies.Measure;

/**
 * A steel-tipped dart standing along `+Y` from the rear of its flight at `base` to its point:
 * stem with four vanes, knurled barrel, and tapered needle.
 */
export function declareDartPart(
  input: AutoMovieArchetypeDart.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    length,
    pointLength,
    barrelLength,
    barrelDiameter,
    flightWidth,
    massKg = DART_REFERENCE.mass,
  } = { ...DART_REFERENCE, ...input };
  const build = {
    ...DART_BUILD,
    ...input.build,
    flight: { ...DART_BUILD.flight, ...input.build?.flight },
  };
  const colors = { ...DART_COLORS, ...input.colors };

  const front: Measure = MEASURE.less(length, pointLength);
  const rear: Measure = MEASURE.less(front, barrelLength);
  const barrelRadius: Measure = MEASURE.times(0.5, barrelDiameter);
  const needleRadius: Measure = MEASURE.times(MEASURE.times(0.5, build.needle), barrelDiameter);
  const stemRadius: Measure = MEASURE.times(MEASURE.times(0.5, build.stem), barrelDiameter);
  const vaneLength: Measure = MEASURE.times(build.flight.long, flightWidth);
  const vaneThick: Measure = MEASURE.times(build.flight.thick, flightWidth);

  const vaneShape: IStandingBodies.ISolid["shape"] = {
    type: "extrusion",
    outer: [
      { x: 0, y: 0 },
      ...build.flight.edge.map(({ out, up }) => ({
        x: MEASURE.times(MEASURE.times(0.5, out), flightWidth),
        y: MEASURE.times(up, vaneLength),
      })),
      { x: 0, y: vaneLength },
    ],
    depth: vaneThick,
  };

  const solids: Record<string, IStandingBodies.Solid> = {
    stem: {
      material: "plastic",
      color: colors.stem,
      weight: { type: "allocated" },
      shape: roundRod(rear, stemRadius),
      drawing: dressOf(DART_DRESS, "stem"),
    },
    barrel: {
      material: "steel",
      color: colors.barrel,
      weight: { type: "allocated" },
      shape: roundRod(barrelLength, barrelRadius),
      at: [0, rear, 0],
      drawing: dressOf(DART_DRESS, "barrel"),
    },
    needle: {
      material: "steel",
      color: colors.point,
      weight: { type: "allocated" },
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: needleRadius },
          { y: MEASURE.less(pointLength, barrelDiameter), outer: needleRadius },
          { y: pointLength, outer: 0 },
        ],
      },
      at: [0, front, 0],
    },
  };

  for (let i: number = 0; i < 4; i += 1) {
    solids[`vane${i + 1}`] = {
      material: "plastic",
      color: colors.flight,
      weight: { type: "allocated" },
      shape: vaneShape,
      turn: turnedFrame("y", MEASURE.times(i, 90)),
    };
  }

  return declareStandingBodies({
    base: "dart",
    bodies: {
      dart: {
        solids,
        sites: {
          grip: roundGrip(
            [0, MEASURE.plus(rear, MEASURE.times(0.5, barrelLength)), 0],
            barrelLength,
            barrelRadius,
          ),
          tip: {
            at: [0, length, 0],
            surface: { type: "point" },
          },
          tail: {
            at: [0, 0, 0],
            turn: PART_FRAMES.Y_TO_NEG_Y,
            surface: { type: "point" },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
