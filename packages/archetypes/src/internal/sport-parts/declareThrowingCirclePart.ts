import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { roundRod } from "../part-templates/roundRod";
import { turnedFrame } from "../part-templates/turnedFrame";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { THROWING_CIRCLE_BANDS } from "../sport-implements/THROWING_CIRCLE_BANDS";
import { THROWING_CIRCLE_EVENTS } from "../sport-implements/THROWING_CIRCLE_EVENTS";
import { THROWING_CIRCLE_REFERENCE } from "../sport-implements/THROWING_CIRCLE_REFERENCE";
import { THROWING_CIRCLE_UNITS } from "../sport-implements/THROWING_CIRCLE_UNITS";
import { throwingSector } from "../sport-implements/throwingSector";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

type Dimension = AutoMovieArchetypeThrowingCircle.Dimension;

/**
 * A field throwing place laid on the floor facing `+Z`: either a throwing circle (with
 * optional shot-put stop board) centred at the origin, or a javelin runway ending at its
 * scratch arc at the origin, together with landing sector lines.
 */
export function declareThrowingCirclePart(
  input: AutoMovieArchetypeThrowingCircle.IPartParams = {},
): IAutoMoviePartAssembly {
  const event: AutoMovieArchetypeThrowingCircle.Event = input.event ?? "shot";
  const place = THROWING_CIRCLE_EVENTS[event];
  const runway: boolean = input.runway ?? place.runway;
  const stopBoard: boolean = !runway && (input.stopBoard ?? place.stopBoard);

  const { event: _event, runway: _runway, stopBoard: _board, massKg = 5, colors, ...stated } = input;
  const reference = THROWING_CIRCLE_REFERENCE;
  const base = runway
    ? { ...reference.runway, length: bandMiddle(THROWING_CIRCLE_BANDS.javelin.length!) }
    : {
        ...reference.circle,
        diameter: bandMiddle(THROWING_CIRCLE_BANDS[event === "javelin" ? "shot" : event].diameter!),
        ...(stopBoard ? reference.stopBoard : {}),
      };
  return declareDrawnPart<Dimension>({
    family: "throwingCircle",
    units: THROWING_CIRCLE_UNITS,
    laws: throwingSector(runway, stopBoard),
  }, {
    ...reference.lines, lineHeight: 0.005, mass: massKg, ...base, ...stated,
  }, (drawn) => buildPlace(drawn, runway, stopBoard, colors));
}

function buildPlace(
  size: Readonly<Record<Dimension, Measure>>,
  runway: boolean,
  stopBoard: boolean,
  paint: AutoMovieArchetypeThrowingCircle.IPartParams["colors"],
): IAutoMoviePartAssembly {
  const { line, lineLength, tape, sectorLength, lineHeight, mass: massKg, halfSector } = size;
  const colors = { ...SPORT_COLORS.throwingCircle, ...paint };
  const dress = (piece: string) => dressOf(SPORT_DRESSES.throwingCircle, piece);

  const addSectorLines = (
    solids: Record<string, IStandingBodies.Solid>,
    centreZ: Measure,
    near: Measure,
  ): void => {
    const halfLine: Measure = MEASURE.times(0.5, line);
    const halfTape: Measure = MEASURE.times(0.5, tape);
    const alongMid: Measure = MEASURE.plus(near, MEASURE.times(0.5, sectorLength));
    for (const [name, side] of [["left", 1], ["right", -1]] as const) {
      const ang: Measure = MEASURE.times(side, halfSector);
      solids[`${name}SectorLine`] = {
        material: "composite",
        color: colors.paint,
        weight: { type: "allocated" },
        shape: { type: "box", width: line, height: tape, depth: sectorLength },
        at: [0, halfTape, centreZ],
        origin: [MEASURE.times(-side, halfLine), 0, MEASURE.times(-1, alongMid)],
        turn: turnedFrame("y", ang),
      };
    }
  };

  if (runway) {
    const { length, width, radius, arcWidth, halfWidth: halfW, arcEnd, arcReach } = size;
    const centreZ: Measure = MEASURE.times(-1, radius);
    const cornerZ: Measure = MEASURE.less(arcReach, radius);
    const backZ: Measure = MEASURE.times(-1, length);
    const edgeLen: Measure = MEASURE.less(cornerZ, backZ);

    const solids: Record<string, IStandingBodies.Solid> = {
      runway: {
        material: "composite",
        color: colors.runway,
        weight: { type: "allocated" },
        shape: {
          type: "extrusion",
          outer: [
            { x: MEASURE.times(-1, halfW), y: backZ },
            { x: halfW, y: backZ },
            {
              center: { x: 0, y: centreZ },
              radii: { x: radius, y: radius },
              from: arcEnd,
              to: MEASURE.less(180, arcEnd),
            },
          ],
          depth: lineHeight,
        },
        at: [0, MEASURE.times(0.5, lineHeight), 0],
        turn: PART_FRAMES.Y_TO_POS_Z,
      },
      arc: {
        material: "composite",
        color: colors.paint,
        weight: { type: "allocated" },
        shape: {
          type: "tube",
          arc: { from: arcEnd, to: MEASURE.less(180, arcEnd) },
          stations: [
            { y: 0, inner: radius, outer: MEASURE.plus(radius, arcWidth) },
            { y: lineHeight, inner: radius, outer: MEASURE.plus(radius, arcWidth) },
          ],
        },
        at: [0, 0, centreZ],
        drawing: ROUND_DRESSES.annularPlate,
      },
    };

    for (const [name, side] of [["left", 1], ["right", -1]] as const) {
      solids[`${name}EdgeLine`] = {
        material: "composite",
        color: colors.paint,
        weight: { type: "allocated" },
        shape: { type: "box", width: line, height: lineHeight, depth: edgeLen },
        at: [
          MEASURE.times(side, MEASURE.plus(halfW, MEASURE.times(0.5, line))),
          MEASURE.times(0.5, lineHeight),
          MEASURE.less(cornerZ, MEASURE.times(0.5, edgeLen)),
        ],
      };
      solids[`${name}EndLine`] = {
        material: "composite",
        color: colors.paint,
        weight: { type: "allocated" },
        shape: { type: "box", width: lineLength, height: lineHeight, depth: arcWidth },
        at: [
          MEASURE.times(side, MEASURE.plus(halfW, MEASURE.times(0.5, lineLength))),
          MEASURE.times(0.5, lineHeight),
          MEASURE.plus(cornerZ, MEASURE.times(0.5, arcWidth)),
        ],
      };
    }

    addSectorLines(solids, centreZ, MEASURE.plus(radius, arcWidth));

    return declareStandingBodies({
      base: "place",
      bodies: {
        place: {
          solids,
          sites: {
            arc: {
              at: [0, lineHeight, 0],
              surface: { type: "rectangle", width, depth: radius },
            },
          },
        },
      },
      totalKg: massKg,
    });
  }

  // Throwing circle (shot, discus, hammer)
  const { diameter, sunk, rim, sectorNear, stopWidth, stopHeight, stopEnd, stopChord } = size;
  const radius: Measure = MEASURE.times(0.5, diameter);
  const edge: Measure = MEASURE.plus(lineHeight, sunk);


  const solids: Record<string, IStandingBodies.Solid> = {
    circle: {
      material: "concrete",
      color: colors.floor,
      weight: { type: "allocated" },
      shape: roundRod(lineHeight, radius),
    },
    rim: {
      material: "steel",
      color: colors.paint,
      weight: { type: "allocated" },
      shape: {
        type: "tube",
        stations: [
          { y: 0, inner: radius, outer: MEASURE.plus(radius, rim) },
          { y: edge, inner: radius, outer: MEASURE.plus(radius, rim) },
        ],
      },
      drawing: dress("rim"),
    },
  };

  const sideLineW: Measure = MEASURE.plus(rim, lineLength);
  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    solids[`${name}Line`] = {
      material: "composite",
      color: colors.paint,
      weight: { type: "allocated" },
      shape: { type: "box", width: sideLineW, height: edge, depth: line },
      at: [MEASURE.times(side, MEASURE.plus(radius, MEASURE.times(0.5, sideLineW))), MEASURE.times(0.5, edge), MEASURE.times(0.5, line)],
    };
  }

  addSectorLines(solids, 0, sectorNear);

  if (stopBoard) {
    const rise: Measure = MEASURE.less(MEASURE.plus(lineHeight, stopHeight), edge);
    const footDepth: Measure = MEASURE.less(stopWidth, rim);
    solids["stopBoard"] = {
      material: "wood",
      color: colors.paint,
      weight: { type: "allocated" },
      shape: {
        type: "extrusion",
        outer: [
          { x: MEASURE.times(-0.5, stopChord), y: MEASURE.plus(radius, stopWidth) },
          {
            center: { x: 0, y: 0 },
            radii: { x: radius, y: radius },
            from: MEASURE.less(180, stopEnd),
            to: stopEnd,
          },
          { x: MEASURE.times(0.5, stopChord), y: MEASURE.plus(radius, stopWidth) },
        ],
        depth: rise,
      },
      at: [0, MEASURE.plus(edge, MEASURE.times(0.5, rise)), 0],
      turn: PART_FRAMES.Y_TO_POS_Z,
    };
    solids["stopFoot"] = {
      material: "wood",
      color: colors.paint,
      weight: { type: "allocated" },
      shape: { type: "box", width: stopChord, height: edge, depth: footDepth },
      at: [0, MEASURE.times(0.5, edge), MEASURE.less(MEASURE.plus(radius, stopWidth), MEASURE.times(0.5, footDepth))],
      drawing: dress("stopFoot"),
    };
  }

  return declareStandingBodies({
    base: "place",
    bodies: {
      place: {
        solids,
        sites: {
          circle: {
            at: [0, lineHeight, 0],
            surface: { type: "rectangle", width: diameter, depth: diameter },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
