import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { TRAINING_COLORS } from "../training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../training-apparatus/TRAINING_DRESSES";
import { TRAMPOLINE_BANDS } from "../training-apparatus/TRAMPOLINE_BANDS";

type Measure = IStandingBodies.Measure;

/**
 * A trampoline standing on four legs with four frame rails and a bed suspended on spring
 * webs that dips vertically by `dip`.
 */
export function declareTrampolinePart(
  input: AutoMovieArchetypeTrampoline.IPartParams = {},
): IAutoMoviePartAssembly {
  const height: Measure = input.height ?? TRAMPOLINE_BANDS.height!.value;
  const width: Measure = input.width ?? TRAMPOLINE_BANDS.width!.value;
  const length: Measure = input.length ?? TRAMPOLINE_BANDS.length!.value;
  const margin: Measure = input.margin ?? TRAMPOLINE_BANDS.margin!.value;
  const railRadius: Measure = input.railRadius ?? 0.035;
  const bedThickness: Measure = input.bedThickness ?? 0.01;
  const dip: Measure = input.dip ?? M.less(height, bedThickness);
  const massKg: Measure = input.massKg ?? 125;
  const springRadius: Measure = input.springs?.radius ?? 0.006;
  const colors = { ...TRAINING_COLORS.trampoline, ...input.colors };
  const dress = (piece: string) => dressOf(TRAINING_DRESSES.trampoline, piece);

  const halfW: Measure = M.times(0.5, width);
  const halfL: Measure = M.times(0.5, length);
  const inset: Measure = M.less(margin, railRadius);
  const frameX: Measure = M.plus(halfW, inset);
  const frameZ: Measure = M.plus(halfL, inset);
  const negFrameX: Measure = M.times(-1, frameX);
  const negFrameZ: Measure = M.times(-1, frameZ);
  const negHalfW: Measure = M.times(-1, halfW);
  const negHalfL: Measure = M.times(-1, halfL);

  const frameSolids: Record<string, IStandingBodies.Solid> = {
    leg1: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(height, railRadius),
      at: [frameX, 0, frameZ],
      drawing: dress("leg-1"),
    },
    leg2: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(height, railRadius),
      at: [negFrameX, 0, frameZ],
      drawing: dress("leg-2"),
    },
    leg3: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(height, railRadius),
      at: [frameX, 0, negFrameZ],
      drawing: dress("leg-3"),
    },
    leg4: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(height, railRadius),
      at: [negFrameX, 0, negFrameZ],
      drawing: dress("leg-4"),
    },
    railLeft: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([frameX, height, negFrameZ], [frameX, height, frameZ], railRadius),
      drawing: dress("rail-left"),
    },
    railRight: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([negFrameX, height, negFrameZ], [negFrameX, height, frameZ], railRadius),
      drawing: dress("rail-right"),
    },
    railFront: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([negFrameX, height, frameZ], [frameX, height, frameZ], railRadius),
      drawing: dress("rail-front"),
    },
    railBack: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      ...strutBetween([negFrameX, height, negFrameZ], [frameX, height, negFrameZ], railRadius),
      drawing: dress("rail-back"),
    },
  };

  const bedSites: Record<string, IStandingBodies.ISite> = {
    top: {
      at: [0, height, 0],
      surface: { type: "rectangle", width, depth: length },
    },
  };
  if (input.hemEdges === true) {
    const hemDepth: Measure = M.times(4, springRadius);
    bedSites["leftHemEdge"] = {
      at: [halfW, height, 0],
      turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
      surface: { type: "rectangle", width: length, depth: hemDepth },
    };
    bedSites["rightHemEdge"] = {
      at: [negHalfW, height, 0],
      turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
      surface: { type: "rectangle", width: length, depth: hemDepth },
    };
    bedSites["frontHemEdge"] = {
      at: [0, height, halfL],
      surface: { type: "rectangle", width, depth: hemDepth },
    };
    bedSites["backHemEdge"] = {
      at: [0, height, negHalfL],
      surface: { type: "rectangle", width, depth: hemDepth },
    };
  }

  const webs: Record<string, IStandingBodies.IWeb> = {
    springsLeft: {
      material: "steel",
      color: colors.springs,
      lines: [
        [
          { on: "bed", at: [halfW, height, negHalfL] },
          { on: "bed", at: [halfW, height, halfL] },
        ],
        [
          { on: "frame", at: [frameX, height, negHalfL] },
          { on: "frame", at: [frameX, height, halfL] },
        ],
      ],
    },
    springsRight: {
      material: "steel",
      color: colors.springs,
      lines: [
        [
          { on: "bed", at: [negHalfW, height, negHalfL] },
          { on: "bed", at: [negHalfW, height, halfL] },
        ],
        [
          { on: "frame", at: [negFrameX, height, negHalfL] },
          { on: "frame", at: [negFrameX, height, halfL] },
        ],
      ],
    },
    springsFront: {
      material: "steel",
      color: colors.springs,
      lines: [
        [
          { on: "bed", at: [negHalfW, height, halfL] },
          { on: "bed", at: [halfW, height, halfL] },
        ],
        [
          { on: "frame", at: [negHalfW, height, frameZ] },
          { on: "frame", at: [halfW, height, frameZ] },
        ],
      ],
    },
    springsBack: {
      material: "steel",
      color: colors.springs,
      lines: [
        [
          { on: "bed", at: [negHalfW, height, negHalfL] },
          { on: "bed", at: [halfW, height, negHalfL] },
        ],
        [
          { on: "frame", at: [negHalfW, height, negFrameZ] },
          { on: "frame", at: [halfW, height, negFrameZ] },
        ],
      ],
    },
  };

  return declareStandingBodies({
    base: "frame",
    bodies: {
      frame: { solids: frameSolids },
      bed: {
        solids: {
          bed: {
            material: "fabric",
            color: colors.bed,
            weight: { type: "allocated" },
            shape: { type: "box", width, height: bedThickness, depth: length },
            at: [0, M.less(height, M.times(0.5, bedThickness)), 0],
            drawing: dress("bed"),
          },
        },
        sites: bedSites,
      },
    },
    joints: {
      dip: {
        type: "slide",
        parent: "frame",
        child: "bed",
        at: [0, height, 0],
        turn: PART_FRAMES.Y_TO_NEG_Y,
        range: [0, dip],
      },
    },
    webs,
    totalKg: massKg,
  });
}
