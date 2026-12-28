import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { turnedFrame } from "../part-templates/turnedFrame";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { THROWING_CIRCLE_BANDS } from "../sport-implements/THROWING_CIRCLE_BANDS";
import { THROWING_CIRCLE_EVENTS } from "../sport-implements/THROWING_CIRCLE_EVENTS";
import { THROWING_CIRCLE_REFERENCE } from "../sport-implements/THROWING_CIRCLE_REFERENCE";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

const SECTOR_ROOM: number = 0.13;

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

  const { lines, circle: circleRef, stopBoard: stopRef, runway: runwayRef } =
    THROWING_CIRCLE_REFERENCE;
  const line: Measure = input.line ?? lines.line;
  const lineLength: Measure = input.lineLength ?? lines.lineLength;
  const tape: Measure = input.tape ?? lines.tape;
  const sectorLength: Measure = input.sectorLength ?? lines.sectorLength;
  const lineHeight: Measure = input.lineHeight ?? 0.005;
  const massKg: Measure = input.massKg ?? 5;
  const colors = { ...SPORT_COLORS.throwingCircle, ...input.colors };
  const dress = (piece: string) => dressOf(SPORT_DRESSES.throwingCircle, piece);

  const addSectorLines = (
    solids: Record<string, IStandingBodies.Solid>,
    centreZ: Measure,
    near: Measure,
    halfSector: Measure,
  ): void => {
    const halfLine: Measure = M.times(0.5, line);
    const halfTape: Measure = M.times(0.5, tape);
    const alongMid: Measure = M.plus(near, M.times(0.5, sectorLength));
    for (const [name, side] of [["left", 1], ["right", -1]] as const) {
      const ang: Measure = M.times(side, halfSector);
      const s: Measure = M.sine(ang);
      const c: Measure = M.cosine(ang);
      const xOffset: Measure = M.times(side, halfLine);
      solids[`${name}SectorLine`] = {
        material: "composite",
        color: colors.paint,
        weight: { type: "allocated" },
        shape: { type: "box", width: line, height: tape, depth: sectorLength },
        at: [
          M.plus(M.times(alongMid, s), M.times(xOffset, c)),
          halfTape,
          M.plus(centreZ, M.times(alongMid, c), M.times(-1, M.times(xOffset, s))),
        ],
        turn: turnedFrame("y", ang),
      };
    }
  };

  if (runway) {
    const length: Measure =
      input.length ?? bandMiddle(THROWING_CIRCLE_BANDS.javelin.length!);
    const width: Measure = input.width ?? runwayRef.width;
    const radius: Measure = input.radius ?? runwayRef.radius;
    const arcWidth: Measure = input.arcWidth ?? runwayRef.arcWidth;
    const halfW: Measure = M.times(0.5, width);
    const centreZ: Measure = M.times(-1, radius);
    const halfSector: Measure = M.arcsine(M.over(halfW, radius));
    const arcEnd: Measure = M.less(90, halfSector);
    const arcReach: Measure = M.times(radius, M.cosine(halfSector));
    const cornerZ: Measure = M.less(arcReach, radius);
    const backZ: Measure = M.times(-1, length);
    const edgeLen: Measure = M.less(cornerZ, backZ);

    const solids: Record<string, IStandingBodies.Solid> = {
      runway: {
        material: "composite",
        color: colors.runway,
        weight: { type: "allocated" },
        shape: {
          type: "extrusion",
          outer: [
            { x: M.times(-1, halfW), y: backZ },
            { x: halfW, y: backZ },
            {
              center: { x: 0, y: centreZ },
              radii: { x: radius, y: radius },
              from: arcEnd,
              to: M.less(180, arcEnd),
            },
          ],
          depth: lineHeight,
        },
        at: [0, M.times(0.5, lineHeight), 0],
        turn: PART_FRAMES.Y_TO_POS_Z,
      },
      arc: {
        material: "composite",
        color: colors.paint,
        weight: { type: "allocated" },
        shape: {
          type: "tube",
          arc: { from: arcEnd, to: M.less(180, arcEnd) },
          stations: [
            { y: 0, inner: radius, outer: M.plus(radius, arcWidth) },
            { y: lineHeight, inner: radius, outer: M.plus(radius, arcWidth) },
          ],
        },
        at: [0, 0, centreZ],
        drawing: APPARATUS_DRESSES.sheetY,
      },
    };

    for (const [name, side] of [["left", 1], ["right", -1]] as const) {
      solids[`${name}EdgeLine`] = {
        material: "composite",
        color: colors.paint,
        weight: { type: "allocated" },
        shape: { type: "box", width: line, height: lineHeight, depth: edgeLen },
        at: [
          M.times(side, M.plus(halfW, M.times(0.5, line))),
          M.times(0.5, lineHeight),
          M.less(cornerZ, M.times(0.5, edgeLen)),
        ],
      };
      solids[`${name}EndLine`] = {
        material: "composite",
        color: colors.paint,
        weight: { type: "allocated" },
        shape: { type: "box", width: lineLength, height: lineHeight, depth: arcWidth },
        at: [
          M.times(side, M.plus(halfW, M.times(0.5, lineLength))),
          M.times(0.5, lineHeight),
          M.plus(cornerZ, M.times(0.5, arcWidth)),
        ],
      };
    }

    addSectorLines(solids, centreZ, M.plus(radius, arcWidth), halfSector);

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
  const circleBand = THROWING_CIRCLE_BANDS[event === "javelin" ? "shot" : event].diameter!;
  const diameter: Measure = input.diameter ?? bandMiddle(circleBand);
  const sunk: Measure = input.sunk ?? circleRef.sunk;
  const rim: Measure = input.rim ?? circleRef.rim;
  const sector: Measure = input.sector ?? circleRef.sector;
  const stopSpan: Measure = input.stopSpan ?? stopRef.stopSpan;
  const stopWidth: Measure = input.stopWidth ?? stopRef.stopWidth;
  const stopHeight: Measure = input.stopHeight ?? stopRef.stopHeight;

  const radius: Measure = M.times(0.5, diameter);
  const edge: Measure = M.plus(lineHeight, sunk);
  const halfSector: Measure = M.times(0.5, sector);
  const sectorNear: Measure =
    input.sectorNear ?? M.plus(stopBoard ? M.plus(radius, stopWidth) : radius, SECTOR_ROOM);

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
          { y: 0, inner: radius, outer: M.plus(radius, rim) },
          { y: edge, inner: radius, outer: M.plus(radius, rim) },
        ],
      },
      drawing: dress("rim"),
    },
  };

  const sideLineW: Measure = M.plus(rim, lineLength);
  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    solids[`${name}Line`] = {
      material: "composite",
      color: colors.paint,
      weight: { type: "allocated" },
      shape: { type: "box", width: sideLineW, height: edge, depth: line },
      at: [M.times(side, M.plus(radius, M.times(0.5, sideLineW))), M.times(0.5, edge), M.times(0.5, line)],
    };
  }

  addSectorLines(solids, 0, sectorNear, halfSector);

  if (stopBoard) {
    const stopEnd: Measure = M.less(90, M.times(0.5, stopSpan));
    const stopChord: Measure = M.times(diameter, M.cosine(stopEnd));
    const rise: Measure = M.less(M.plus(lineHeight, stopHeight), edge);
    const footDepth: Measure = M.less(stopWidth, rim);
    solids["stopBoard"] = {
      material: "wood",
      color: colors.paint,
      weight: { type: "allocated" },
      shape: {
        type: "extrusion",
        outer: [
          { x: M.times(-0.5, stopChord), y: M.plus(radius, stopWidth) },
          {
            center: { x: 0, y: 0 },
            radii: { x: radius, y: radius },
            from: M.less(180, stopEnd),
            to: stopEnd,
          },
          { x: M.times(0.5, stopChord), y: M.plus(radius, stopWidth) },
        ],
        depth: rise,
      },
      at: [0, M.plus(edge, M.times(0.5, rise)), 0],
      turn: PART_FRAMES.Y_TO_POS_Z,
    };
    solids["stopFoot"] = {
      material: "wood",
      color: colors.paint,
      weight: { type: "allocated" },
      shape: { type: "box", width: stopChord, height: edge, depth: footDepth },
      at: [0, M.times(0.5, edge), M.less(M.plus(radius, stopWidth), M.times(0.5, footDepth))],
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
