import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSpringboard } from "../../models/gym/AutoMovieArchetypeSpringboard";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { builtCount } from "../authored-measures/builtCount";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { SPRINGBOARD_BANDS } from "../training-apparatus/SPRINGBOARD_BANDS";
import { SPRINGBOARD_SHARES } from "../training-apparatus/SPRINGBOARD_SHARES";
import { TRAINING_COLORS } from "../training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../training-apparatus/TRAINING_DRESSES";

type Measure = IStandingBodies.Measure;

/** The outline of the deck is drawn from `+X` ahead and `+Y` up; `+X` turns to `+Z`. */
const ALONG_RUN: IStandingBodies.Turn = [0, -Math.SQRT1_2, 0, Math.SQRT1_2];

/**
 * An arched deck over a flat base, centred on the origin, the run-up along `+Z`.
 *
 * The deck turns down at its run-up edge along `press`. A spring is drawn as two tubes, one on
 * the base and one under the deck, which run into each other as the deck goes down.
 */
export function declareSpringboardPart(
  input: AutoMovieArchetypeSpringboard.IPartParams = {},
): IAutoMoviePartAssembly {
  const rule = (dimension: "length" | "width" | "height" | "front" | "crest" | "arch"): number =>
    bandMiddle(SPRINGBOARD_BANDS[dimension]!);
  const {
    length = rule("length"),
    width = rule("width"),
    height = rule("height"),
    front = rule("front"),
    crest = rule("crest"),
    arch = rule("arch"),
    deck = M.times(SPRINGBOARD_SHARES.deck, front),
    base = SPRINGBOARD_SHARES.thickness,
    baseLength = M.less(length, M.times(SPRINGBOARD_SHARES.base, crest)),
    spring = SPRINGBOARD_SHARES.spring,
    springs: stated = SPRINGBOARD_SHARES.springs,
    rows = SPRINGBOARD_SHARES.rows,
    press = SPRINGBOARD_SHARES.press,
    massKg = 20,
    material = "composite",
  } = input;
  const springs: number = builtCount(stated, 1);
  const colors = { ...TRAINING_COLORS.springboard, ...input.colors };
  const back: Measure = M.times(-0.5, length);
  const face = (drop: Measure) => [
    { x: 0, y: M.less(front, drop) },
    { bow: { x: 0, y: arch } },
    { x: crest, y: M.less(height, drop) },
    { x: length, y: M.less(height, drop) },
  ];
  const lower: Record<string, IStandingBodies.Solid> = {};
  const upper: Record<string, IStandingBodies.Solid> = {};
  for (const [row, share] of rows.entries())
    for (let k: number = 0; k < springs; ++k) {
      const x: Measure = M.times((k + 0.5) / springs - 0.5, width);
      const z: Measure = M.plus(back, M.times(share, crest));
      // The underside of a shallow arch lies over the straight way by a parabola.
      const under: Measure = M.less(
        M.plus(
          M.times(1 - share, front),
          M.times(share, height),
          M.times(4 * share * (1 - share), arch),
        ),
        deck,
      );
      // Three quarters of the way from either end, so that they overlap by half of it.
      const reach: Measure = M.times(0.75, M.less(under, base));
      const coil = {
        material: "steel",
        color: colors.springs,
        weight: { type: "drawing" },
      } as const;
      const name: string = `spring${row + 1}x${k + 1}`;
      lower[name] = { ...coil, shape: roundRod(reach, M.times(0.45, spring)), at: [x, base, z] };
      upper[name] = {
        ...coil,
        shape: roundRod(reach, M.times(0.5, spring)),
        at: [x, under, z],
        turn: PART_FRAMES.Y_TO_NEG_Y,
      };
    }
  return declareStandingBodies({
    base: "base",
    bodies: {
      base: {
        solids: {
          base: {
            shape: { type: "box", width, height: base, depth: baseLength },
            at: [0, M.times(0.5, base), M.times(0.5, M.less(length, baseLength))],
            material,
            color: colors.base,
            weight: { type: "allocated" },
            drawing: dressOf(TRAINING_DRESSES.springboard, "base"),
          },
          ...lower,
        },
      },
      deck: {
        solids: {
          // Arched deck keeps its bowed extrusion without finish-edge.
          deck: {
            shape: {
              type: "extrusion",
              outer: [...face(deck).reverse(), ...face(0)],
              depth: width,
            },
            at: [0, 0, back],
            turn: ALONG_RUN,
            material,
            color: colors.board,
            weight: { type: "allocated" },
          },
          ...upper,
        },
        sites: {
          // The level run about the crest, where the board gives most.
          top: {
            at: [0, height, M.plus(back, crest)],
            surface: {
              type: "rectangle",
              width,
              depth: M.times(2, M.less(length, crest)),
            },
          },
        },
      },
    },
    joints: {
      press: {
        type: "hinge",
        parent: "base",
        child: "deck",
        at: [0, front, back],
        turn: PART_FRAMES.Y_TO_POS_X_ROLL,
        range: [0, press],
      },
    },
    totalKg: massKg,
    counts: { springs: { count: stated, least: 1, reason: "A spring in each row gives the lift." } },
  });
}
