import "@automovie/engine";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";
import { KeyboardConstructionData } from "./KeyboardConstructionData";
import { PianoPedalConstruction } from "./PianoPedalConstruction";

import { KEYBOARD_CONSTRUCTION_ESTIMATES } from "./KEYBOARD_CONSTRUCTION_ESTIMATES";
import { KEYBOARD_CONSTRUCTION_KEYS } from "./KEYBOARD_CONSTRUCTION_KEYS";
import { blackKeyboardConstruction as black } from "./blackKeyboardConstruction";
import { KEYBOARD_CONSTRUCTION_FALL } from "./KEYBOARD_CONSTRUCTION_FALL";

/**
 * An upright piano: the case behind the keys from the floor to its height,
 * two cheeks either side of the keyboard carrying the key bed, the 88 keys on
 * it, each a part on its own `key<n>` button, and the fallboard standing open
 * behind the keys on its `lid` hinge.
 *
 * White keys are laid side by side at a seventh of the drawn octave each; a
 * black key sits on the line between its two white neighbours, raised the
 * drawn rise above them and shorter. Each key's site is its middle, and each
 * presses down by the drawn dip.
 * Parameter builder: The builder to fill.
 * Parameter d: The drawn dimensions.
 */
export function uprightPianoKeyboardConstruction(builder: Builder, d: Drawn): void {
  const height: number = d.height!;
  const width: number = d.width!;
  const depth: number = d.depth!;
  const top: number = d.keyHeight!;
  const length: number = d.keyLength!;
  const back: number = depth - length;
  const white: number = d.octave! / 7;

  // The 88 keys (`KEYS`) are 52 white and 36 black.
  const whites: number = 52;
  const left: number = (-whites * white) / 2;
  const bed: number = top - KEYBOARD_CONSTRUCTION_ESTIMATES.white;
  const rise: number = d.blackRise!;
  builder.box(
    "case",
    KeyboardConstructionData.v(width, height, back),
    KeyboardConstructionData.v(0, height / 2, back / 2),
    {
      color: "#1d1b1a",
    },
  );
  PianoPedalConstruction(builder, back);
  for (const [id, sign] of [
    ["cheek-left", 1],
    ["cheek-right", -1],
  ] as const)
    builder.box(
      id,
      KeyboardConstructionData.v(KEYBOARD_CONSTRUCTION_ESTIMATES.cheek, top + rise, length),
      KeyboardConstructionData.v(
        (sign * (width - KEYBOARD_CONSTRUCTION_ESTIMATES.cheek)) / 2,
        (top + rise) / 2,
        back + length / 2,
      ),
      { color: "#1d1b1a" },
    );
  builder.box(
    "key-bed",
    KeyboardConstructionData.v(width - 2 * KEYBOARD_CONSTRUCTION_ESTIMATES.cheek, 0.04, length),
    KeyboardConstructionData.v(0, bed - 0.02, back + length / 2),
    { color: "#1d1b1a" },
  );

  // The keys: a white key's X from the whites below it, a black key on the line after the white below it.
  let below: number = 0;
  for (let key: number = 1; key <= KEYBOARD_CONSTRUCTION_KEYS; key++) {
    const id: `key${number}` = `key${key}`;
    if (black(key)) {
      const x: number = left + below * white;
      const run: number = d.blackLength!;
      builder.box(
        `${id}-part`,
        KeyboardConstructionData.v(
          KEYBOARD_CONSTRUCTION_ESTIMATES.blackWidth,
          KEYBOARD_CONSTRUCTION_ESTIMATES.white + rise,
          run,
        ),
        KeyboardConstructionData.v(
          x,
          bed + (KEYBOARD_CONSTRUCTION_ESTIMATES.white + rise) / 2,
          back + run / 2,
        ),
        { color: "#121212" },
      );
      builder.affordance({
        id,
        kind: "button",
        frame: AutoMovieArchetypeFrame.upright(
          KeyboardConstructionData.v(x, top + rise, back + run / 2),
        ),
        extent: null,
        travel: d.dip!,
        parts: [`${id}-part`],
      });
      continue;
    }
    const x: number = left + (below + 0.5) * white;
    below++;
    builder.box(
      `${id}-part`,
      KeyboardConstructionData.v(
        white - KEYBOARD_CONSTRUCTION_ESTIMATES.gap,
        KEYBOARD_CONSTRUCTION_ESTIMATES.white,
        length,
      ),
      KeyboardConstructionData.v(
        x,
        bed + KEYBOARD_CONSTRUCTION_ESTIMATES.white / 2,
        back + length / 2,
      ),
      { color: "#f3f1ea" },
    );
    builder.affordance({
      id,
      kind: "button",
      frame: AutoMovieArchetypeFrame.upright(
        KeyboardConstructionData.v(x, top, back + length / 2),
      ),
      extent: null,
      travel: d.dip!,
      parts: [`${id}-part`],
    });
  }

  // The fallboard stands open against the case over the keys' back ends; its travel lays it forward over them.
  builder.box(
    "fallboard",
    KeyboardConstructionData.v(whites * white, length, KEYBOARD_CONSTRUCTION_ESTIMATES.fallboard),
    KeyboardConstructionData.v(
      0,
      top + rise + KEYBOARD_CONSTRUCTION_ESTIMATES.fallboard + length / 2,
      back + KEYBOARD_CONSTRUCTION_ESTIMATES.fallboard / 2,
    ),
    { color: "#1d1b1a" },
  );
  builder.affordance({
    id: "lid",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      KeyboardConstructionData.v(0, top + rise + KEYBOARD_CONSTRUCTION_ESTIMATES.fallboard, back),
      KeyboardConstructionData.v(1, 0, 0),
      KeyboardConstructionData.v(0, 1, 0),
    ),
    extent: null,
    travel: KEYBOARD_CONSTRUCTION_FALL,
    parts: ["fallboard"],
  });
  builder.affordance({
    id: "keybed",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      KeyboardConstructionData.v(0, top, back + length / 2),
    ),
    extent: null,
    width: whites * white,
    depth: length,
  });
}

/**
 * The builder the construction fills.
 */
type Builder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeInstrument.Affordance,
  AutoMovieArchetypeInstrument.Dimension
>;

/**
 * The drawn dimensions.
 */
type Drawn = Partial<Record<AutoMovieArchetypeInstrument.Dimension, number>>;
