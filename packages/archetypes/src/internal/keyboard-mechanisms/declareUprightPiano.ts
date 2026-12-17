import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeUprightPiano } from "../../music/AutoMovieArchetypeUprightPiano";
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
  const {
    height,
    width,
    depth,
    keyHeight,
    octave,
    keyLength,
    blackLength,
    dip,
    blackRise,
    mass,
  } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeUprightPiano.Dimension, number>
  >;
  const { white, blackWidth, gap, cheek, fallboard } =
    KEYBOARD_CONSTRUCTION_ESTIMATES;
  const pedal = PIANO_PEDAL_DIMENSIONS;
  const step: number = octave / 7;
  const keyboard: number = 52 * step;
  const lid: number = keyHeight + blackRise + fallboard;
  const front = { part: "case", align: { y: "min", z: "max" } } as const;
  const foot = { x: pedal.right, y: pedal.restHeight } as const;

  const keys: IAutoMovieModelElement[] = [];
  const seats: IAutoMovieModelConnection[] = [];
  const presses: IAutoMovieModelJoint<`key${number}`>[] = [];
  let whites: number = 0;
  for (let key: number = 1; key <= KEYBOARD_CONSTRUCTION_KEYS; key++) {
    const part: string = `key${key}-part`;
    const black: boolean = KEYBOARD_CONSTRUCTION_BLACK.has((key + 8) % 12);
    const x: number = (whites + (black ? 0 : 0.5)) * step - keyboard / 2;
    if (!black) whites++;
    keys.push({
      id: part,
      shape: {
        type: "box",
        width: black ? blackWidth : step - gap,
        height: black ? white + blackRise : white,
        depth: black ? blackLength : keyLength,
      },
      color: black ? "#121212" : "#f3f1ea",
    });
    seats.push({
      parent: {
        part: "key-bed",
        align: { y: "max", z: "min" },
        offset: { x },
      },
      child: { part, align: { y: "min", z: "min" } },
    });
    presses.push({
      id: `key${key}`,
      kind: "button",
      at: { part, align: { y: "max" } },
      travel: dip,
      carries: [part],
      rides: null,
    });
  }

  return {
    id,
    name: "upright piano",
    dimensions,
    parts: [
      {
        id: "case",
        shape: { type: "box", width, height, depth: depth - keyLength },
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
            height: keyHeight + blackRise,
            depth: keyLength,
          },
          color: "#1d1b1a",
        }),
      ),
      {
        id: "key-bed",
        shape: {
          type: "box",
          width: width - 2 * cheek,
          height: 0.04,
          depth: keyLength,
        },
        color: "#1d1b1a",
      },
      ...keys,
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
        parent: { ...front, offset: { y: keyHeight - white } },
        child: { part: "key-bed", align: { y: "max", z: "min" } },
      },
      ...seats,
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
      ...presses,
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
