import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeKendoKote } from "../../models/sport/equipment/AutoMovieArchetypeKendoKote";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { turnedFrame } from "../part-templates/turnedFrame";
import { KENDO_KOTE_REFERENCE } from "../sport-implements/KENDO_KOTE_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;

/**
 * The kote, the padded gauntlet of kendo armour, with a forearm cuff and a hinged mitten that
 * bends toward the palm about `+X`.
 */
export function declareKendoKotePart(
  input: AutoMovieArchetypeKendoKote.IPartParams = {},
): IAutoMoviePartAssembly {
  const width: Measure = input.width ?? 0.13;
  const height: Measure = input.height ?? 0.3;
  const depth: Measure = input.depth ?? 0.1;
  const pad: Measure = input.padThickness ?? 0.015;
  const cuffLength: Measure = input.cuffLength ?? MEASURE.times(0.5, height);
  const cuffDiameter: Measure = input.cuffDiameter ?? MEASURE.times(1.1, depth);
  const wristBend: Measure = input.wristBend ?? KENDO_KOTE_REFERENCE.wristBend;
  const wearReach: Measure = input.wearReach ?? MEASURE.times(1 / 6, height);
  const strikeReach: Measure = input.strikeReach ?? MEASURE.times(0.15, height);
  const thumbDiameter: Measure = input.thumbDiameter ?? MEASURE.times(0.55, depth);
  const thumbLength: Measure = input.thumbLength ?? MEASURE.times(0.25, height);
  const thumbGap: Measure = input.thumbGap ?? KENDO_KOTE_REFERENCE.thumbGap;
  const thumbSpread: Measure = input.thumbSpread ?? KENDO_KOTE_REFERENCE.thumbSpread;
  const massKg: Measure = input.massKg ?? 0.25;
  const side: 1 | -1 = input.hand === "left" ? -1 : 1;
  const colors = { ...SPORT_COLORS.kendoKote, ...input.colors };

  const cuff: Measure = MEASURE.times(0.5, cuffDiameter);
  const thumb: Measure = MEASURE.times(0.5, thumbDiameter);
  const outer = { x: MEASURE.times(0.5, width), y: MEASURE.times(0.5, depth) };
  const inner = { x: MEASURE.less(outer.x, pad), y: MEASURE.less(outer.y, pad) };
  const start: number = side > 0 ? 0 : 180;
  const gap: Measure = MEASURE.times(0.5, thumbGap);
  const from: Measure = MEASURE.plus(start, gap);
  const to: Measure = MEASURE.less(MEASURE.plus(start, 360), gap);
  const opening: Measure = thumbDiameter;
  const closed: Measure = MEASURE.less(MEASURE.less(height, pad), MEASURE.plus(cuffLength, opening));
  const thumbBaseY: Measure = MEASURE.plus(cuffLength, MEASURE.times(0.5, opening));
  const thumbBodyLen: Measure = MEASURE.less(thumbLength, pad);
  const thumbAngle: Measure = MEASURE.times(-side, thumbSpread);
  const thumbX: Measure = MEASURE.times(side, outer.x);

  return declareStandingBodies({
    base: "cuff",
    bodies: {
      cuff: {
        solids: {
          cuff: {
            material: "fabric",
            color: colors.cuff,
            weight: { type: "allocated" },
            shape: {
              type: "tube",
              stations: [
                { y: 0, outer: cuff, inner: MEASURE.less(cuff, pad) },
                { y: cuffLength, outer: cuff, inner: MEASURE.less(cuff, pad) },
              ],
            },
            drawing: dressOf(SPORT_DRESSES.kendoKote, "cuff"),
          },
        },
        sites: {
          kote: {
            at: [0, MEASURE.less(cuffLength, strikeReach), MEASURE.times(-1, cuff)],
            turn: PART_FRAMES.Y_TO_NEG_Z,
            surface: { type: "point" },
          },
        },
      },
      mitten: {
        solids: {
          palm: {
            material: "fabric",
            color: colors.pad,
            weight: { type: "allocated" },
            shape: {
              type: "extrusion",
              outer: [
                { center: { x: 0, y: 0 }, radii: outer, from, to },
                { center: { x: 0, y: 0 }, radii: inner, from: to, to: from },
              ],
              depth: opening,
            },
            at: [0, thumbBaseY, 0],
            turn: PART_FRAMES.Y_TO_POS_Z,
          },
          mitten: {
            material: "fabric",
            color: colors.pad,
            weight: { type: "allocated" },
            shape: {
              type: "extrusion",
              outer: [{ center: { x: 0, y: 0 }, radii: outer, from: 0, to: 360 }],
              holes: [[{ center: { x: 0, y: 0 }, radii: inner, from: 0, to: 360 }]],
              depth: closed,
            },
            at: [0, MEASURE.plus(MEASURE.plus(cuffLength, opening), MEASURE.times(0.5, closed)), 0],
            turn: PART_FRAMES.Y_TO_POS_Z,
          },
          tip: {
            material: "fabric",
            color: colors.pad,
            weight: { type: "allocated" },
            shape: {
              type: "extrusion",
              outer: [{ center: { x: 0, y: 0 }, radii: outer, from: 0, to: 360 }],
              depth: pad,
            },
            at: [0, MEASURE.less(height, MEASURE.times(0.5, pad)), 0],
            turn: PART_FRAMES.Y_TO_POS_Z,
          },
          thumb: {
            material: "fabric",
            color: colors.pad,
            weight: { type: "allocated" },
            shape: {
              type: "tube",
              stations: [
                { y: 0, outer: thumb, inner: MEASURE.less(thumb, pad) },
                { y: thumbBodyLen, outer: thumb, inner: MEASURE.less(thumb, pad) },
              ],
            },
            at: [thumbX, thumbBaseY, 0],
            turn: turnedFrame("z", thumbAngle),
          },
          thumbTip: {
            material: "fabric",
            color: colors.pad,
            weight: { type: "allocated" },
            shape: {
              type: "tube",
              stations: [
                { y: 0, outer: thumb },
                { y: pad, outer: thumb },
              ],
            },
            at: [thumbX, thumbBaseY, 0],
            origin: [0, MEASURE.times(-1, thumbBodyLen), 0],
            turn: turnedFrame("z", thumbAngle),
            drawing: dressOf(SPORT_DRESSES.kendoKote, "thumbTip"),
          },
        },
        sites: {
          wear: {
            at: [0, MEASURE.plus(cuffLength, wearReach), MEASURE.less(pad, MEASURE.times(0.5, depth))],
            turn: PART_FRAMES.Y_TO_POS_Z,
            surface: { type: "point" },
          },
        },
      },
    },
    joints: {
      wrist: {
        type: "hinge",
        parent: "cuff",
        child: "mitten",
        at: [0, cuffLength, MEASURE.times(0.5, depth)],
        turn: PART_FRAMES.Y_TO_POS_X,
        range: [0, wristBend],
      },
    },
    totalKg: massKg,
    ...(input.pressed !== undefined
      ? { rig: { materials: [{ id: "fabric", pressed: input.pressed }] } }
      : {}),
  });
}
