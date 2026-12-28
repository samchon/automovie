import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBattleRope } from "../../models/gym/AutoMovieArchetypeBattleRope";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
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
 * One battle rope round an anchor on the origin line, its two halves lying on the floor toward
 * `-Z` with grooved handles at the ends.
 */
export function declareBattleRopePart(
  input: AutoMovieArchetypeBattleRope.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    length = 15.24,
    diameter = 0.0381,
    massKg = 11.34,
    height = 0.1,
    post = 0.12,
    spread = 0.5,
    slack = 0.8,
    hand = 0.19,
    handleDiameter = 0.042,
  } = input;
  const colors = { ...STRENGTH_COLORS.battleRope, ...input.colors };
  const dress = (piece: string) => dressOf(STRENGTH_DRESSES.battleRope, piece);

  const half: Measure = M.times(0.5, length);
  const ropeLen: Measure = M.less(half, hand);
  const reach: Measure = M.less(ropeLen, slack);
  const radius: Measure = M.times(0.5, diameter);
  const level: Measure = M.times(0.5, handleDiameter);
  const round: Measure = M.times(0.5, post);
  const apart: Measure = M.times(0.5, spread);
  const front: Measure = M.times(-1, reach);
  const aside: Measure = M.less(apart, round);
  const fall: Measure = M.less(height, level);
  const taut: Measure = M.root(
    M.plus(M.times(aside, aside), M.times(fall, fall), M.times(reach, reach)),
  );
  const pay: Measure = M.less(ropeLen, taut);
  const gather: Measure = M.less(reach, hand);

  const bodies: Record<string, IStandingBodies.IBody> = {
    anchor: {
      solids: {
        bight: {
          material: "fabric",
          color: colors.rope,
          weight: { type: "allocated" },
          ...strutBetween([M.times(-1, round), height, 0], [round, height, 0], radius),
          drawing: dress("bight"),
        },
      },
      sites: {
        anchor: {
          at: [0, height, 0],
          turn: PART_FRAMES.Y_TO_POS_Z,
          surface: { type: "point" },
        },
      },
    },
  };
  const joints: Record<string, IStandingBodies.IJoint> = {};
  const webs: Record<string, IStandingBodies.IWeb> = {};

  for (const { name, side } of SIDES) {
    const anchorX: Measure = M.times(side, round);
    const handleX: Measure = M.times(side, apart);
    const pivot: IStandingBodies.Point = [anchorX, height, 0];

    bodies[`${name}Swung`] = {};
    bodies[`${name}Aimed`] = {};
    bodies[`${name}Twisted`] = {};
    bodies[`${name}Handle`] = {
      solids: {
        handle: {
          material: "rubber",
          color: colors.handles,
          weight: { type: "allocated" },
          ...strutBetween(
            [handleX, level, front],
            [handleX, level, M.less(front, hand)],
            level,
          ),
          drawing: dress(`handle-${name}`),
        },
      },
      sites: {
        [`${name}Grip`]: {
          at: [handleX, level, M.less(front, M.times(0.5, hand))],
          turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
          surface: { type: "span", length: hand, radius: level },
          holds: { turnX: { type: "open" } },
        },
      },
    };

    joints[`${name}Swing`] = {
      type: "hinge",
      parent: "anchor",
      child: `${name}Swung`,
      at: pivot,
      turn: PART_FRAMES.IDENTITY,
      range: [-180, 180],
    };
    joints[`${name}Aim`] = {
      type: "hinge",
      parent: `${name}Swung`,
      child: `${name}Aimed`,
      at: pivot,
      turn: PART_FRAMES.Y_TO_POS_X,
      range: [-180, 180],
    };
    joints[`${name}Twist`] = {
      type: "hinge",
      parent: `${name}Aimed`,
      child: `${name}Twisted`,
      at: pivot,
      turn: PART_FRAMES.Y_TO_NEG_Z,
      range: [-180, 180],
    };
    joints[`${name}Draw`] = {
      type: "slide",
      parent: `${name}Twisted`,
      child: `${name}Handle`,
      at: [handleX, level, front],
      turn: PART_FRAMES.Y_TO_POS_Z,
      range: [M.times(-1, pay), gather],
    };

    webs[`rope-${name}`] = {
      material: "fabric",
      color: colors.rope,
      lines: [
        [
          { on: "anchor", at: [M.less(anchorX, radius), height, 0] },
          { on: `${name}Handle`, at: [M.less(handleX, radius), level, front] },
        ],
        [
          { on: "anchor", at: [M.plus(anchorX, radius), height, 0] },
          { on: `${name}Handle`, at: [M.plus(handleX, radius), level, front] },
        ],
      ],
    };
  }

  return declareStandingBodies({
    base: "anchor",
    bodies,
    joints,
    webs,
    totalKg: massKg,
    rig: {
      symmetries: [
        declareMirrorSymmetry(
          ["Grip", "Swing", "Aim", "Twist", "Draw"].map(
            (of) => [`left${of}`, `right${of}`] as const,
          ),
          SIDES.flatMap(({ name }) => [`${name}Swing`, `${name}Twist`]),
        ),
      ],
    },
  });
}
