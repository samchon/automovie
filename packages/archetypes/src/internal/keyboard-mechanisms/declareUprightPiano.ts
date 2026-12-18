import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelLaw,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { AutoMovieArchetypeUprightPiano } from "../../models/music/AutoMovieArchetypeUprightPiano";
import { KEYBOARD_CONSTRUCTION_BLACK } from "./KEYBOARD_CONSTRUCTION_BLACK";
import { KEYBOARD_CONSTRUCTION_ESTIMATES } from "./KEYBOARD_CONSTRUCTION_ESTIMATES";
import { KEYBOARD_CONSTRUCTION_FALL } from "./KEYBOARD_CONSTRUCTION_FALL";
import { KEYBOARD_CONSTRUCTION_KEYS } from "./KEYBOARD_CONSTRUCTION_KEYS";
import { PIANO_PEDAL_DIMENSIONS } from "./PIANO_PEDAL_DIMENSIONS";

/**
 * An upright piano: the case behind the keys from the floor to its height, two
 * cheeks beside the keyboard with the key bed between them, the 88 keys each on
 * its own `key<n>` button, the fallboard open behind them on its `lid` hinge,
 * and the damper pedal at the foot of the case.
 *
 * The piano stands with its back on the origin's `Z` and the keyboard toward
 * `+Z`, centred on `X`; a player faces it along `-Z`, so the bass is at `-X`.
 * White keys lie side by side a seventh of an octave each. A black key sits on
 * the line between its white neighbours, raised above them and shorter.
 */
export function declareUprightPiano(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeUprightPiano.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeUprightPiano.Affordance,
  AutoMovieArchetypeUprightPiano.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeUprightPiano.Dimension, number>
  >;
  const { height, keyLength, blackLength, dip, mass } = values;
  const { white, blackWidth, gap, cheek, fallboard } =
    KEYBOARD_CONSTRUCTION_ESTIMATES;
  const pedal = PIANO_PEDAL_DIMENSIONS;
  /** A sum of drawn figures and constants, in metres. */
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeUprightPiano.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  // A white key and its gap: a seventh of the octave.
  const step: number = sum({ factor: 1 / 7, powers: { octave: 1 } });
  const lid: number = sum(
    { factor: 1, powers: { keyHeight: 1 } },
    { factor: 1, powers: { blackRise: 1 } },
    { factor: fallboard },
  );
  const front = { part: "case", align: { y: "min", z: "max" } } as const;
  const foot = { x: pedal.right, y: pedal.restHeight } as const;

  // The keys' numbers, from 1 at the lowest A: each white one stands a step
  // from the last, and each black one on the line between its neighbours.
  const numbers: readonly number[] = Array.from(
    { length: KEYBOARD_CONSTRUCTION_KEYS },
    (_: unknown, key: number): number => key + 1,
  );
  const blacks: readonly number[] = numbers.filter((key: number): boolean =>
    KEYBOARD_CONSTRUCTION_BLACK.has((key + 8) % 12),
  );
  const whites: readonly number[] = numbers.filter(
    (key: number): boolean => !blacks.includes(key),
  );
  const keyboard: number = sum({
    factor: whites.length / 7,
    powers: { octave: 1 },
  });
  const bed = {
    part: "key-bed",
    align: { y: "max", z: "min" },
  } as const;
  const keyRow = (
    id: "whiteKey" | "blackKey",
    keys: readonly number[],
    steps: number,
    pattern?: readonly number[],
  ): IAutoMovieModelRepeat => ({
    parts: [id],
    joints: [
      {
        id: "key",
        kind: "button",
        at: { part: id, align: { y: "max" } },
        travel: dip,
        carries: [id],
        rides: null,
      },
    ],
    separator: "",
    // The row starts `steps` white keys in from the keyboard's bass end.
    at: {
      ...bed,
      offset: {
        x: sum({
          factor: (steps - whites.length / 2) / 7,
          powers: { octave: 1 },
        }),
      },
    },
    course: { type: "line", along: "x", align: "min" },
    count: keys.length,
    spacing: step,
    ...(pattern === undefined ? {} : { pattern }),
    numbers: keys,
  });

  return {
    id,
    name: "upright piano",
    dimensions,
    parts: [
      {
        id: "case",
        shape: {
          type: "box",
          width: values.width,
          height,
          depth: sum(
            { factor: 1, powers: { depth: 1 } },
            { factor: -1, powers: { keyLength: 1 } },
          ),
        },
        color: "#1d1b1a",
      },
      {
        id: "damper-pedal-neck",
        shape: {
          type: "box",
          width: pedal.width / 2,
          height: pedal.thickness,
          depth: pedal.projection + pedal.thickness,
        },
        color: "#ad8a46",
      },
      {
        id: "damper-pedal-plate",
        shape: {
          type: "box",
          width: pedal.width,
          height: pedal.thickness,
          depth: pedal.depth,
        },
        color: "#ad8a46",
      },
      ...["cheek-left", "cheek-right"].map(
        (id): IAutoMovieModelElement => ({
          id,
          shape: {
            type: "box",
            width: cheek,
            height: sum(
              { factor: 1, powers: { keyHeight: 1 } },
              { factor: 1, powers: { blackRise: 1 } },
            ),
            depth: keyLength,
          },
          color: "#1d1b1a",
        }),
      ),
      {
        id: "key-bed",
        shape: {
          type: "box",
          width: sum(
            { factor: 1, powers: { width: 1 } },
            { factor: -2 * cheek },
          ),
          height: 0.04,
          depth: keyLength,
        },
        color: "#1d1b1a",
      },
      {
        id: "whiteKey",
        shape: {
          type: "box",
          width: sum({ factor: 1 / 7, powers: { octave: 1 } }, { factor: -gap }),
          height: white,
          depth: keyLength,
        },
        color: "#f3f1ea",
      },
      {
        id: "blackKey",
        shape: {
          type: "box",
          width: blackWidth,
          height: sum(
            { factor: 1, powers: { blackRise: 1 } },
            { factor: white },
          ),
          depth: blackLength,
        },
        color: "#121212",
      },
      {
        id: "fallboard",
        shape: {
          type: "box",
          width: keyboard,
          height: keyLength,
          depth: fallboard,
        },
        color: "#1d1b1a",
      },
    ],
    repeats: [
      keyRow("whiteKey", whites, 0.5),
      keyRow("blackKey", blacks, 1, [2, 1, 2, 1, 1]),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "case", align: { y: "min", z: "min" } },
      },
      {
        parent: { ...front, offset: { ...foot, z: pedal.projection } },
        child: { part: "damper-pedal-neck", align: { y: "max", z: "max" } },
      },
      {
        parent: { ...front, offset: { ...foot, z: pedal.projection } },
        child: { part: "damper-pedal-plate", align: { y: "max" } },
      },
      {
        parent: { part: "case", align: { x: "max", y: "min", z: "max" } },
        child: {
          part: "cheek-left",
          align: { x: "max", y: "min", z: "min" },
        },
      },
      {
        parent: { part: "case", align: { x: "min", y: "min", z: "max" } },
        child: {
          part: "cheek-right",
          align: { x: "min", y: "min", z: "min" },
        },
      },
      {
        parent: {
          ...front,
          offset: {
            y: sum(
              { factor: 1, powers: { keyHeight: 1 } },
              { factor: -white },
            ),
          },
        },
        child: { part: "key-bed", align: { y: "max", z: "min" } },
      },
      ...(["whiteKey", "blackKey"] as const).map(
        (id): IAutoMovieModelConnection => ({
          parent: { part: null },
          child: { part: id, align: { y: "min", z: "min" } },
        }),
      ),
      {
        parent: { ...front, offset: { y: lid } },
        child: { part: "fallboard", align: { y: "min", z: "min" } },
      },
    ],
    joints: [
      {
        id: "damperPedalHinge",
        kind: "hinge",
        at: {
          ...front,
          offset: foot,
          facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
        },
        travel: pedal.travel,
        carries: ["damper-pedal-neck", "damper-pedal-plate"],
      },
      {
        id: "damperPedal",
        kind: "pedal",
        at: { part: "damper-pedal-plate", align: { y: "max" } },
        width: pedal.width,
        depth: pedal.depth,
        carries: [],
      },
      {
        id: "lid",
        kind: "hinge",
        at: {
          ...front,
          offset: { y: lid },
          facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
        },
        travel: KEYBOARD_CONSTRUCTION_FALL,
        carries: ["fallboard"],
      },
    ],
    sites: [
      {
        id: "keybed",
        kind: "surface",
        at: { part: "key-bed", align: { y: "max" }, offset: { y: white } },
        width: keyboard,
        depth: keyLength,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
