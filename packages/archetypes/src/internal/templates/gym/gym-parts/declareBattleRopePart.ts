import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";

import type { AutoMovieArchetypeBattleRope } from "../../../../templates/gym/AutoMovieArchetypeBattleRope";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { BATTLE_ROPE_DRAW } from "../strength-equipment/BATTLE_ROPE_DRAW";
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
  const draw = AutoMovieArchetypeDraw.draw({ ...BATTLE_ROPE_DRAW, unseeded: "midpoint" });
  const bindings: Record<string, IAutoMovieModelDeclaration.IExpression<string>> = {
    length, diameter, mass: massKg, height, post, spread, slack, hand, handleDiameter,
  };
  const size: Readonly<Record<AutoMovieArchetypeBattleRope.Dimension, Measure>> = {
    length: { dimension: "length" }, diameter: { dimension: "diameter" }, mass: { dimension: "mass" },
    height: { dimension: "height" }, post: { dimension: "post" }, spread: { dimension: "spread" },
    slack: { dimension: "slack" }, hand: { dimension: "hand" }, handleDiameter: { dimension: "handleDiameter" },
    half: { dimension: "half" }, reach: { dimension: "reach" }, aside: { dimension: "aside" },
    fall: { dimension: "fall" }, taut: { dimension: "taut" }, cord: { dimension: "cord" },
    transverse: { dimension: "transverse" }, extended: { dimension: "extended" },
    pay: { dimension: "pay" }, gather: { dimension: "gather" },
  };
  const built = ropeOnPost(size, { ...STRENGTH_COLORS.battleRope, ...input.colors });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(built, { draw, bindings }) },
    joins: {},
    ...forwarded("drawn", built),
  });
}

function ropeOnPost(
  { diameter, height, post, spread, hand, handleDiameter, reach, pay, gather, mass }:
    Readonly<Record<AutoMovieArchetypeBattleRope.Dimension, Measure>>,
  colors: Readonly<Record<keyof typeof STRENGTH_COLORS.battleRope, string>>,
): IAutoMoviePartAssembly {
  const dress = (piece: string) => dressOf(STRENGTH_DRESSES.battleRope, piece);
  const radius: Measure = MEASURE.times(0.5, diameter);
  const level: Measure = MEASURE.times(0.5, handleDiameter);
  const round: Measure = MEASURE.times(0.5, post);
  const apart: Measure = MEASURE.times(0.5, spread);
  const front: Measure = MEASURE.times(-1, reach);
  const bodies: Record<string, IStandingBodies.IBody> = {
    anchor: {
      solids: {
        bight: {
          material: "fabric",
          color: colors.rope,
          weight: { type: "allocated" },
          shape: roundRod(MEASURE.times(2, round), radius),
          at: [MEASURE.times(-1, round), height, 0],
          turn: PART_FRAMES.Y_TO_POS_X,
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
  const lines: Record<string, IStandingBodies.ILine> = {};

  for (const { name, side } of SIDES) {
    const anchorX: Measure = MEASURE.times(side, round);
    const handleX: Measure = MEASURE.times(side, apart);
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
          shape: roundRod(hand, level),
          at: [handleX, level, front],
          turn: PART_FRAMES.Y_TO_NEG_Z,
          drawing: dress(`handle-${name}`),
        },
      },
      sites: {
        [`${name}Grip`]: {
          at: [handleX, level, MEASURE.less(front, MEASURE.times(0.5, hand))],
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
      range: "endless",
    };
    joints[`${name}Aim`] = {
      type: "hinge",
      parent: `${name}Swung`,
      child: `${name}Aimed`,
      at: pivot,
      turn: PART_FRAMES.Y_TO_POS_X,
      range: "endless",
    };
    joints[`${name}Twist`] = {
      type: "hinge",
      parent: `${name}Aimed`,
      child: `${name}Twisted`,
      at: pivot,
      turn: PART_FRAMES.Y_TO_NEG_Z,
      range: "endless",
    };
    joints[`${name}Draw`] = {
      type: "slide",
      parent: `${name}Twisted`,
      child: `${name}Handle`,
      at: [handleX, level, front],
      turn: PART_FRAMES.Y_TO_POS_Z,
      range: [MEASURE.times(-1, pay), gather],
    };

    lines[`rope-${name}`] = {
      material: "fabric",
      color: colors.rope,
      density: 1,
      radius,
      from: { on: "anchor", at: [anchorX, height, 0] },
      to: { on: `${name}Handle`, at: [handleX, level, front] },
    };
  }

  return declareStandingBodies({
    base: "anchor",
    bodies,
    joints,
    lines,
    totalKg: mass,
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
