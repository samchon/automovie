import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { roundRod } from "../part-templates/roundRod";
import { HIGH_JUMP_BANDS } from "../track-apparatus/HIGH_JUMP_BANDS";
import { HIGH_JUMP_PARTS } from "../track-apparatus/HIGH_JUMP_PARTS";
import { TRACK_COLORS } from "../track-apparatus/TRACK_COLORS";
import { TRACK_DRESSES } from "../track-apparatus/TRACK_DRESSES";
import { CROSSBAR_KG } from "./CROSSBAR_KG";
import { dressOf } from "./dressOf";
import { vaultBox } from "./vaultBox";

type Measure = IStandingBodies.Measure;

/** What each event has where its author says nothing, metres and kilograms. */
const STOCK = {
  highJump: { holds: "supports", box: false, height: 1, span: 4.04, setback: 0, massKg: 18 },
  poleVault: {
    holds: "pegs", box: true, height: 2,
    span: publishedSize(HIGH_JUMP_BANDS.poleVault.span!),
    setback: publishedSize(HIGH_JUMP_BANDS.poleVault.setback!),
    massKg: 58,
  },
} as const;

/**
 * Two uprights on feet that hold a crossbar at its ends, and a box in the runway before them
 * where a pole is planted.
 *
 * Either the uprights bear a flat support under each end, or they stand clear of them and
 * reach in with arms to pegs, whose backings stand behind the bar.
 *
 * @reference [World Athletics Competition and Technical Rules (2020)](https://athletics.lv/file/download/61151):
 *   Technical Rules 26.7, 27.6, 27.8 and 28.10 with their figures.
 */
export function declareHighJumpPart(
  bar: typeof AutoMovieArchetypeHighJump.crossbarPart,
  input: AutoMovieArchetypeHighJump.IPartParams = {},
): IAutoMoviePartAssembly {
  const { kind = "highJump" } = input;
  const stock = STOCK[kind];
  const {
    holds = stock.holds,
    box = stock.box,
    height = stock.height,
    span = stock.span,
    setback = stock.setback,
    massKg = stock.massKg,
    diameter = publishedSize(HIGH_JUMP_BANDS[kind].diameter!),
    endWidth = publishedSize(HIGH_JUMP_BANDS[kind].endWidth!),
    above, baseLength, baseWidth, baseHeight,
    uprightDiameter = 0.05,
    supportLength, supportWidth, supportThickness,
    uprightSpan, armDiameter, pegDiameter, pegLength, pegBacking,
  } = {
    ...HIGH_JUMP_PARTS.standard, ...HIGH_JUMP_PARTS.supports, ...HIGH_JUMP_PARTS.pegs, ...input,
  };
  const colors = { ...TRACK_COLORS.highJump, ...input.colors };
  const pegs: boolean = holds === "pegs";
  const matter = {
    material: "aluminium", color: colors.upright, weight: { type: "allocated" },
  } as const;
  const dress = (piece: string) => dressOf(TRACK_DRESSES.highJump, piece);
  const upright: Measure = MEASURE.times(0.5, uprightDiameter);
  const peg: Measure = MEASURE.times(0.5, pegDiameter);
  const arm: Measure = MEASURE.times(0.5, armDiameter);
  const inside: Measure = MEASURE.times(0.5, span);
  // An end piece lies on its flat face at the height of the bar's middle.
  const flat: Measure = MEASURE.less(height, MEASURE.times(0.5, diameter));
  const front: Measure = MEASURE.less(setback, MEASURE.times(0.5, endWidth));
  // The backing stands behind the bar with its face against the end piece.
  const behind: Measure = MEASURE.less(front, peg);
  const z: Measure = pegs ? behind : setback;
  const standing: Measure = MEASURE.plus(pegs ? MEASURE.times(0.5, uprightSpan) : inside, upright);
  const solids: Record<string, IStandingBodies.Solid> = {};
  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    const x: Measure = MEASURE.times(side, standing);
    solids[`${name}Base`] = {
      ...matter,
      shape: { type: "box", width: baseWidth, height: baseHeight, depth: baseLength },
      at: [x, MEASURE.times(0.5, baseHeight), z],
      drawing: dress(`base-${name}`),
    };
    solids[`${name}Upright`] = {
      ...matter,
      shape: roundRod(MEASURE.less(MEASURE.plus(height, above), baseHeight), upright),
      at: [x, baseHeight, z],
      drawing: dress(`upright-${name}`),
    };
    if (!pegs) {
      solids[`${name}Support`] = {
        ...matter,
        shape: { type: "box", width: supportLength, height: supportThickness, depth: supportWidth },
        at: [
          MEASURE.times(side, MEASURE.less(inside, MEASURE.times(0.5, supportLength))),
          MEASURE.less(flat, MEASURE.times(0.5, supportThickness)),
          z,
        ],
        drawing: dress(`support-${name}`),
      };
      continue;
    }
    const out: Measure = MEASURE.times(side, MEASURE.plus(inside, peg));
    solids[`${name}Arm`] = {
      ...matter,
      shape: roundRod(MEASURE.less(standing, inside), arm),
      at: [MEASURE.times(side, inside), MEASURE.less(flat, arm), z],
      turn: side > 0 ? PART_FRAMES.Y_TO_POS_X_ROLL : PART_FRAMES.Y_TO_NEG_X_ROLL,
      drawing: dress(`arm-${name}`),
    };
    solids[`${name}Peg`] = {
      ...matter,
      // The rule measures it from the backing toward the landing area.
      shape: roundRod(MEASURE.plus(peg, pegLength), peg),
      at: [out, MEASURE.less(flat, peg), z],
      turn: PART_FRAMES.Y_TO_POS_Z,
      drawing: dress(`peg-${name}`),
    };
    solids[`${name}Backing`] = {
      ...matter,
      shape: roundRod(pegBacking, peg),
      at: [out, flat, z],
      drawing: dress(`backing-${name}`),
    };
  }
  const sunk = box ? vaultBox(input, { ...matter, color: colors.box }) : undefined;
  const { crossbar = true, barKg = CROSSBAR_KG[kind] } = input;
  const place: IStandingBodies.IPlace = { at: [0, flat, setback] };
  const apparatus = declareStandingBodies({
    base: "apparatus",
    bodies: {
      apparatus: {
        solids: { ...solids, ...sunk?.solids },
        sites: { ...sunk?.sites },
        ...(crossbar ? {} : { ports: { bar: place } }),
      },
    },
    totalKg: crossbar ? MEASURE.plus(massKg, barKg) : massKg,
    ...(crossbar
      ? {
          mounts: {
            crossbar: { ...place, body: "apparatus", part: bar(input) },
          },
          exports: {
            ports: { bar: { use: "crossbar", name: "bar" } },
            sites: { bar: { use: "crossbar", name: "bar" } },
          },
        }
      : {}),
  });
  return sunk ? passedOn(apparatus, sunk.sizing) : apparatus;
}
