import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { countLimit } from "../authored-measures/countLimit";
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
import { TRAMPOLINE_SPRINGS } from "../training-apparatus/TRAMPOLINE_SPRINGS";

type Measure = IStandingBodies.Measure;

/**
 * A trampoline standing on four legs with a spring at each hook of the moving bed.
 *
 * The compiler reports a count of springs that no pair of hems can hang on. That pair then has
 * none, and the frame, the bed and the other pair stand.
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
  const springRadius: Measure = input.springs?.radius ?? TRAMPOLINE_SPRINGS.radius;
  const side: number = input.springs?.side ?? TRAMPOLINE_SPRINGS.side;
  const end: number = input.springs?.end ?? TRAMPOLINE_SPRINGS.end;
  const mostSide: number = hemRoom(end);
  const mostEnd: number = hemRoom(side);
  const colors = { ...TRAINING_COLORS.trampoline, ...input.colors };
  const dress = (piece: string) => dressOf(TRAINING_DRESSES.trampoline, piece);

  const halfW: Measure = M.times(0.5, width);
  const halfL: Measure = M.times(0.5, length);
  const inset: Measure = M.less(margin, railRadius);
  const frameX: Measure = M.plus(halfW, inset);
  const frameZ: Measure = M.plus(halfL, inset);
  const negFrameX: Measure = M.times(-1, frameX);
  const negFrameZ: Measure = M.times(-1, frameZ);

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
      at: [M.times(-1, halfW), height, 0],
      turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
      surface: { type: "rectangle", width: length, depth: hemDepth },
    };
    bedSites["frontHemEdge"] = {
      at: [0, height, halfL],
      surface: { type: "rectangle", width, depth: hemDepth },
    };
    bedSites["backHemEdge"] = {
      at: [0, height, M.times(-1, halfL)],
      surface: { type: "rectangle", width, depth: hemDepth },
    };
  }

  // Opposite hems share each station. Only the hooks on the bed descend with dip.
  const lines: Record<string, NonNullable<IAutoMoviePartAssembly["lines"]>[string]> = {};
  const bed = A.ref("bed", "top");
  const rail = A.ref("frame", "base");
  const coil = { material: "steel", color: colors.springs, radius: springRadius };
  const left = M.less(halfW, springRadius);
  const right = M.times(-1, left);
  const front = M.less(halfL, springRadius);
  const back = M.times(-1, front);
  for (let i = 0; i < (hangs(side, mostSide) ? side : 0); ++i) {
    const z = M.times(2 * i / (side - 1) - 1, halfL);
    lines[`spring-left-${i + 1}`] = {
      ...coil,
      from: { at: bed, offset: [left, 0, z] },
      to: { at: rail, offset: [frameX, height, z] },
    };
    lines[`spring-right-${i + 1}`] = {
      ...coil,
      from: { at: bed, offset: [right, 0, z] },
      to: { at: rail, offset: [negFrameX, height, z] },
    };
  }
  for (let i = 0; i < (hangs(end, mostEnd) ? end : 0); ++i) {
    const x = M.times(2 * i / (end - 1) - 1, halfW);
    lines[`spring-front-${i + 1}`] = {
      ...coil,
      from: { at: bed, offset: [x, 0, front] },
      to: { at: rail, offset: [x, height, frameZ] },
    };
    lines[`spring-back-${i + 1}`] = {
      ...coil,
      from: { at: bed, offset: [x, 0, back] },
      to: { at: rail, offset: [x, height, negFrameZ] },
    };
  }

  const assembly = declareStandingBodies({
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
    totalKg: massKg,
  });
  // The springs hang on the bed, so its use states their counts for the compiler to check.
  return {
    ...assembly,
    uses: {
      ...assembly.uses,
      bed: {
        ...assembly.uses["bed"]!,
        draw: {
          family: "trampoline",
          units: { sideSprings: "", endSprings: "" },
          fixed: { sideSprings: side, endSprings: end },
          limits: {
            sideSprings: { ...countLimit(2, CORNERS), maximum: mostSide },
            endSprings: { ...countLimit(2, CORNERS), maximum: mostEnd },
          },
        },
      },
    },
    lines,
  };
}

const CORNERS: string = "Each hem has a spring at both of its corners.";

/** Half the springs of an assembly, which two hems alike share with the other two. */
const HALF: number = 0x7fffffff;

/** The most springs of a hem beside `other` on the next one, or beside its corners alone. */
function hemRoom(other: number): number {
  return HALF - (hangs(other, HALF - 2) ? other : 2);
}

/** Whether a hem can hang on so many springs. */
function hangs(count: number, most: number): boolean {
  return Number.isSafeInteger(count) && count >= 2 && count <= most;
}
