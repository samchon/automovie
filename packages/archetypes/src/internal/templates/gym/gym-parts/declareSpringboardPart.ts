import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeSpringboard } from "../../../../templates/gym/AutoMovieArchetypeSpringboard";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { placedPort } from "../part-templates/placedPort";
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
 * The deck turns down at its run-up edge along `press`. Each spring runs from the base to
 * the underside of the arched deck and shortens as that point descends.
 */
export function declareSpringboardPart(
  input: AutoMovieArchetypeSpringboard.IPartParams = {},
): IAutoMoviePartAssembly {
  const rule = (dimension: "length" | "width" | "height" | "front" | "crest" | "arch"): Measure =>
    bandMiddle(SPRINGBOARD_BANDS[dimension]!);
  const {
    length = rule("length"),
    width = rule("width"),
    height = rule("height"),
    front = rule("front"),
    crest = rule("crest"),
    arch = rule("arch"),
    deck = MEASURE.times(SPRINGBOARD_SHARES.deck, front),
    base = SPRINGBOARD_SHARES.thickness,
    baseLength = MEASURE.less(length, MEASURE.times(SPRINGBOARD_SHARES.base, crest)),
    spring = SPRINGBOARD_SHARES.spring,
    springs: stated = SPRINGBOARD_SHARES.springs,
    rows = SPRINGBOARD_SHARES.rows,
    press = SPRINGBOARD_SHARES.press,
    massKg = 20,
    material = "composite",
  } = input;
  const springs = { dimension: "{spring.count}" };
  const colors = { ...TRAINING_COLORS.springboard, ...input.colors };
  const back: Measure = MEASURE.times(-0.5, length);
  const face = (drop: Measure) => [
    { x: 0, y: MEASURE.less(front, drop) },
    { bow: { x: 0, y: arch } },
    { x: crest, y: MEASURE.less(height, drop) },
    { x: length, y: MEASURE.less(height, drop) },
  ];
  const ports: Record<string, IAutoMoviePartLeaf.IPort> = {};
  const sites: Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]> = {};
  const lines: Record<string, NonNullable<IAutoMoviePartAssembly["lines"]>[string]> = {};
  const x = MEASURE.times(MEASURE.less(MEASURE.over(MEASURE.plus({ dimension: "{spring}" }, 0.5), springs), 0.5), width);
  for (const [row, share] of rows.entries()) {
    const run = MEASURE.times(share, crest);
    const name = `spring${row + 1}x{spring.next}`;
    // In the deck's own frame the run is +X and the gymnast's left is -Z.
    const { frame } = placedPort({ at: [run, base, MEASURE.times(-1, x)] });
    const project = { type: "enter", toward: [0, 1, 0] } as const;
    ports[name] = { frame, accepts: "support", project };
    sites[name] = { frame, project, surface: { type: "point" } };
    lines[name] = {
      material: "steel", color: colors.springs, radius: MEASURE.times(0.5, spring),
      from: { at: AutoMovieArchetypePart.ref("base", "base"), offset: [x, base, MEASURE.plus(back, run)] },
      to: { at: AutoMovieArchetypePart.ref("deck/deck", name) },
    };
  }
  const contacts = Object.fromEntries(Object.keys(ports).map((name) => [name, AutoMovieArchetypePart.ref("deck/deck", name)]));
  const board = declareStandingBodies({
    base: "base",
    bodies: {
      base: {
        solids: {
          base: {
            shape: { type: "box", width, height: base, depth: baseLength },
            at: [0, MEASURE.times(0.5, base), MEASURE.times(0.5, MEASURE.less(length, baseLength))],
            material,
            color: colors.base,
            weight: { type: "allocated" },
            drawing: dressOf(TRAINING_DRESSES.springboard, "base"),
          },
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
        },
        sites: {
          // The level run about the crest, where the board gives most.
          top: {
            at: [0, height, MEASURE.plus(back, crest)],
            surface: {
              type: "rectangle",
              width,
              depth: MEASURE.times(2, MEASURE.less(length, crest)),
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
  });
  return {
    ...board,
    groups: [{
      index: "spring",
      count: { name: "springs", value: stated, least: 1, reason: "A spring in each row gives the lift." },
      each: {
        childPorts: { "deck/deck": ports },
        childSites: { "deck/deck": sites },
        sites: contacts,
        ports: contacts,
        lines,
      },
    }],
  };
}
