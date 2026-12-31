import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTrampoline } from "../../../../templates/gym/AutoMovieArchetypeTrampoline";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { placedPort } from "../part-templates/placedPort";
import { roundRod } from "../part-templates/roundRod";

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
  const dip: Measure = input.dip ?? MEASURE.less(height, bedThickness);
  const massKg: Measure = input.massKg ?? 125;
  const springRadius: Measure = input.springs?.radius ?? TRAMPOLINE_SPRINGS.radius;
  const side: number = input.springs?.side ?? TRAMPOLINE_SPRINGS.side;
  const end: number = input.springs?.end ?? TRAMPOLINE_SPRINGS.end;
  const colors = { ...TRAINING_COLORS.trampoline, ...input.colors };
  const dress = (piece: string) => dressOf(TRAINING_DRESSES.trampoline, piece);

  const halfW: Measure = MEASURE.times(0.5, width);
  const halfL: Measure = MEASURE.times(0.5, length);
  const inset: Measure = MEASURE.less(margin, railRadius);
  const frameX: Measure = MEASURE.plus(halfW, inset);
  const frameZ: Measure = MEASURE.plus(halfL, inset);
  const negFrameX: Measure = MEASURE.times(-1, frameX);
  const negFrameZ: Measure = MEASURE.times(-1, frameZ);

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
      shape: roundRod(MEASURE.times(2, frameZ), railRadius),
      at: [frameX, height, negFrameZ],
      turn: PART_FRAMES.Y_TO_POS_Z,
      drawing: dress("rail-left"),
    },
    railRight: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.times(2, frameZ), railRadius),
      at: [negFrameX, height, negFrameZ],
      turn: PART_FRAMES.Y_TO_POS_Z,
      drawing: dress("rail-right"),
    },
    railFront: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.times(2, frameX), railRadius),
      at: [negFrameX, height, frameZ],
      turn: PART_FRAMES.Y_TO_POS_X,
      drawing: dress("rail-front"),
    },
    railBack: {
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
      shape: roundRod(MEASURE.times(2, frameX), railRadius),
      at: [negFrameX, height, negFrameZ],
      turn: PART_FRAMES.Y_TO_POS_X,
      drawing: dress("rail-back"),
    },
  };

  const bedSites: Record<string, IStandingBodies.ISite> = {
    top: {
      at: [0, height, 0],
      surface: { type: "rectangle", width, depth: length },
    },
  };
  const { cloth } = input;
  if (input.hemEdges === true || cloth !== undefined) {
    const hemDepth: Measure = MEASURE.times(4, springRadius);
    bedSites["leftHemEdge"] = {
      at: [halfW, height, 0],
      turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
      surface: { type: "rectangle", width: length, depth: hemDepth },
    };
    bedSites["rightHemEdge"] = {
      at: [MEASURE.times(-1, halfW), height, 0],
      turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
      surface: { type: "rectangle", width: length, depth: hemDepth },
    };
    bedSites["frontHemEdge"] = {
      at: [0, height, halfL],
      surface: { type: "rectangle", width, depth: hemDepth },
    };
    bedSites["backHemEdge"] = {
      at: [0, height, MEASURE.times(-1, halfL)],
      surface: { type: "rectangle", width, depth: hemDepth },
    };
  }

  // Opposite hems share each station. Only the hooks on the bed descend with dip.
  const i = { dimension: "{spring}" };
  const bed = AutoMovieArchetypePart.ref(cloth === undefined ? "bed" : "frame", "top");
  const rail = AutoMovieArchetypePart.ref("frame", "base");
  const coil = { material: "steel", color: colors.springs, radius: springRadius };
  const left = MEASURE.less(halfW, springRadius);
  const right = MEASURE.times(-1, left);
  const front = MEASURE.less(halfL, springRadius);
  const back = MEASURE.times(-1, front);
  const z = MEASURE.times(MEASURE.less(MEASURE.over(MEASURE.times(2, i), MEASURE.less(side, 1)), 1), halfL);
  const x = MEASURE.times(MEASURE.less(MEASURE.over(MEASURE.times(2, i), MEASURE.less(end, 1)), 1), halfW);
  const groups: IAutoMoviePartAssembly.IGroup[] = [
    {
      index: "spring",
      count: {
        name: "sideSprings", value: side, least: 2, reason: CORNERS,
        budget: { total: HALF, peer: { value: end, least: 2 } },
      },
      each: {
        lines: {
          "spring-left-{spring.next}": {
            ...coil, from: { at: bed, offset: [left, 0, z] }, to: { at: rail, offset: [frameX, height, z] },
          },
          "spring-right-{spring.next}": {
            ...coil, from: { at: bed, offset: [right, 0, z] }, to: { at: rail, offset: [negFrameX, height, z] },
          },
        },
      },
    },
    {
      index: "spring",
      count: {
        name: "endSprings", value: end, least: 2, reason: CORNERS,
        budget: { total: HALF, peer: { value: side, least: 2 } },
      },
      each: {
        lines: {
          "spring-front-{spring.next}": {
            ...coil, from: { at: bed, offset: [x, 0, front] }, to: { at: rail, offset: [x, height, frameZ] },
          },
          "spring-back-{spring.next}": {
            ...coil, from: { at: bed, offset: [x, 0, back] }, to: { at: rail, offset: [x, height, negFrameZ] },
          },
        },
      },
    },
  ];

  if (cloth !== undefined) {
    const frame = declareStandingBodies({
      base: "frame",
      bodies: { frame: { solids: frameSolids, sites: bedSites } },
      totalKg: massKg,
    });
    // Each fixed join holds one edge. A centre join would pin the bed where it should yield.
    const hems = ["leftHemEdge", "rightHemEdge", "frontHemEdge", "backHemEdge"];
    const ports = Object.fromEntries(hems.map((name) => {
      const { at, turn } = bedSites[name]!;
      return [name, placedPort({
        at: [at![0], MEASURE.times(0.5, bedThickness), at![2]], turn, accepts: "base",
      })];
    }));
    const sheet = AutoMovieArchetypePart.leaf({
      element: {
        material: "fabric", color: colors.bed, weight: { type: "allocated" },
        shape: { type: "box", width, height: bedThickness, depth: length },
      },
      ports,
      yields: { type: "sheet", along: "z", fabric: cloth.fabric, source: cloth.source },
      drawing: dress("bed"),
    });
    return suspended({
      ...frame,
      uses: { ...frame.uses, bed: AutoMovieArchetypePart.use(sheet) },
      joins: {
        ...frame.joins,
        ...Object.fromEntries(hems.map((name) => [name, AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", name), AutoMovieArchetypePart.ref("bed", name))])),
      },
    });
  }

  return suspended(declareStandingBodies({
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
            at: [0, MEASURE.less(height, MEASURE.times(0.5, bedThickness)), 0],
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
  }));

  function suspended(assembly: IAutoMoviePartAssembly): IAutoMoviePartAssembly {
    return { ...assembly, groups };
  }
}

const CORNERS: string = "Each hem has a spring at both of its corners.";

/** Half the springs of an assembly, which two hems alike share with the other two. */
const HALF: number = 0x7fffffff;
