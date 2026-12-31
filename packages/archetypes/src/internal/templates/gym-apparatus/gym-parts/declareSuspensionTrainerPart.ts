import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSuspensionTrainer } from "../../../../templates/gym/AutoMovieArchetypeSuspensionTrainer";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { strutBetween } from "../part-templates/strutBetween";
import { dressOf } from "../sport-parts/dressOf";
import { STRENGTH_COLORS } from "../strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../strength-equipment/STRENGTH_DRESSES";

type Measure = IStandingBodies.Measure;

const SIDES = [
  { name: "left", side: 1 },
  { name: "right", side: -1 },
] as const;

/**
 * Two straps from one hung anchor loop over the origin, each ending in a grooved handle with
 * a foot cradle below it.
 */
export function declareSuspensionTrainerPart(
  input: AutoMovieArchetypeSuspensionTrainer.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    height = 2.4,
    anchor = 0.25,
    length = 1.2,
    spread = 0.3,
    webbing = 0.03,
    thickness = 0.0025,
    yoke = 0.12,
    handleLength = 0.135,
    handleDiameter = 0.032,
    cradle = 0.16,
    massKg = 1,
  } = input;
  const colors = { ...STRENGTH_COLORS.suspensionTrainer, ...input.colors };
  const dress = (piece: string) => dressOf(STRENGTH_DRESSES.suspensionTrainer, piece);

  const halfSpread: Measure = MEASURE.times(0.5, spread);
  const halfHandle: Measure = MEASURE.times(0.5, handleLength);
  const handleRadius: Measure = MEASURE.times(0.5, handleDiameter);
  const thin: Measure = MEASURE.times(0.5, webbing);
  const halfThick: Measure = MEASURE.times(0.5, thickness);
  const pivot: Measure = MEASURE.less(height, anchor);
  const level: Measure = MEASURE.less(pivot, length);
  const tread: Measure = MEASURE.less(level, cradle);
  const drop: Measure = MEASURE.less(length, yoke);
  const gather: Measure = MEASURE.less(drop, handleDiameter);

  const bodies: Record<string, IStandingBodies.IBody> = {
    anchor: {
      solids: {
        loop: {
          material: "fabric",
          color: colors.straps,
          weight: { type: "allocated" },
          shape: roundRod(anchor, thin),
          at: [0, pivot, 0],
          drawing: dress("loop"),
        },
      },
      sites: {
        hang: {
          at: [0, height, 0],
          surface: { type: "point" },
        },
      },
    },
  };
  const joints: Record<string, IStandingBodies.IJoint> = {};
  const lines: Record<string, IStandingBodies.ILine> = {};

  for (const { name, side } of SIDES) {
    const cx: Measure = MEASURE.times(side, halfSpread);
    const minX: Measure = MEASURE.less(cx, halfHandle);
    const maxX: Measure = MEASURE.plus(cx, halfHandle);
    const yokeTopY: Measure = MEASURE.plus(level, yoke);

    bodies[`${name}Swung`] = {};
    bodies[`${name}Aimed`] = {};
    bodies[`${name}Twisted`] = {};
    bodies[`${name}End`] = {
      solids: {
        handle: {
          material: "rubber",
          color: colors.handles,
          weight: { type: "allocated" },
          shape: roundRod(handleLength, handleRadius),
          at: [minX, level, 0],
          turn: PART_FRAMES.Y_TO_POS_X,
          drawing: dress(`handle-${name}`),
        },
        cradle: {
          material: "fabric",
          color: colors.straps,
          weight: { type: "allocated" },
          ...strutBetween([minX, tread, 0], [maxX, tread, 0], thin),
        },
        yokeMin: {
          material: "fabric",
          color: colors.straps,
          weight: { type: "allocated" },
          ...strutBetween([cx, yokeTopY, 0], [minX, level, 0], halfThick),
        },
        yokeMax: {
          material: "fabric",
          color: colors.straps,
          weight: { type: "allocated" },
          ...strutBetween([cx, yokeTopY, 0], [maxX, level, 0], halfThick),
        },
        footMin: {
          material: "fabric",
          color: colors.straps,
          weight: { type: "allocated" },
          ...strutBetween([minX, level, 0], [minX, tread, 0], halfThick),
        },
        footMax: {
          material: "fabric",
          color: colors.straps,
          weight: { type: "allocated" },
          ...strutBetween([maxX, level, 0], [maxX, tread, 0], halfThick),
        },
      },
      sites: {
        [`${name}Grip`]: {
          at: [cx, level, 0],
          turn: PART_FRAMES.Y_TO_NEG_Z,
          surface: { type: "span", length: handleLength, radius: handleRadius },
          holds: { turnX: { type: "open" } },
        },
        [`${name}Cradle`]: {
          at: [cx, MEASURE.plus(tread, thin), 0],
          surface: { type: "rectangle", width: handleLength, depth: webbing },
        },
      },
    };

    joints[`${name}Swing`] = {
      type: "hinge",
      parent: "anchor",
      child: `${name}Swung`,
      at: [0, pivot, 0],
      turn: PART_FRAMES.IDENTITY,
      range: "endless",
    };
    joints[`${name}Aim`] = {
      type: "hinge",
      parent: `${name}Swung`,
      child: `${name}Aimed`,
      at: [0, pivot, 0],
      turn: PART_FRAMES.Y_TO_POS_X,
      range: "endless",
    };
    joints[`${name}Twist`] = {
      type: "hinge",
      parent: `${name}Aimed`,
      child: `${name}Twisted`,
      at: [0, pivot, 0],
      turn: PART_FRAMES.Y_TO_NEG_Y,
      range: "endless",
    };
    joints[`${name}Slack`] = {
      type: "slide",
      parent: `${name}Twisted`,
      child: `${name}End`,
      at: [cx, level, 0],
      turn: PART_FRAMES.IDENTITY,
      range: [0, gather],
    };

    lines[`strap-${name}`] = {
      material: "fabric",
      color: colors.straps,
      density: 1,
      section: { width: webbing, thickness, across: { x: 1, y: 0, z: 0 } },
      from: { on: `${name}End`, at: [cx, yokeTopY, 0] },
      to: { on: "anchor", at: [0, pivot, 0] },
    };
  }

  return declareStandingBodies({
    base: "anchor",
    bodies,
    joints,
    lines,
    totalKg: massKg,
    rig: {
      symmetries: [
        declareMirrorSymmetry(
          ["Grip", "Cradle", "Swing", "Aim", "Twist", "Slack"].map(
            (of) => [`left${of}`, `right${of}`] as const,
          ),
          SIDES.flatMap(({ name }) => [`${name}Swing`, `${name}Twist`]),
        ),
      ],
    },
  });
}
