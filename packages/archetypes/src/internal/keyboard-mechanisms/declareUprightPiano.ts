import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import type { AutoMovieArchetypeUprightPiano } from "../../models/music/AutoMovieArchetypeUprightPiano";
import { KEYBOARD_CONSTRUCTION_FALL } from "./KEYBOARD_CONSTRUCTION_FALL";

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
  params: AutoMovieArchetypeUprightPiano.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeInstrument.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeUprightPiano.Affordance,
  AutoMovieArchetypeInstrument.Dimension
> {
  const height = { dimension: "height" } as const;
  const keyLength = { dimension: "keyLength" } as const;
  const blackLength = { dimension: "blackLength" } as const;
  const dip = { dimension: "dip" } as const;
  const mass = { dimension: "mass" } as const;
  const keyHeight = { dimension: "keyHeight" } as const;
  const blackRise = { dimension: "blackRise" } as const;
  type Dimension = AutoMovieArchetypeInstrument.Dimension;
  const { white, blackWidth, gap, cheek, fallboard, pedal } = params;
  const step = { operator: "/", left: { dimension: "octave" }, right: 7 } as const;
  const cheekHeight = { operator: "+", left: keyHeight, right: blackRise } as const;
  const lid = { operator: "+", left: cheekHeight, right: fallboard } as const;
  const front = { part: "case", align: { y: "min", z: "max" } } as const;
  const foot = { x: pedal.right, y: pedal.restHeight } as const;
  // Physical key numbers from A0 through C8, with A0 numbered one.
  const whites: readonly number[] = [
    1, 3, 4, 6, 8, 9, 11, 13, 15, 16, 18, 20, 21, 23, 25, 27,
    28, 30, 32, 33, 35, 37, 39, 40, 42, 44, 45, 47, 49, 51,
    52, 54, 56, 57, 59, 61, 63, 64, 66, 68, 69, 71, 73, 75,
    76, 78, 80, 81, 83, 85, 87, 88,
  ];
  const blacks: readonly number[] = [
    2, 5, 7, 10, 12, 14, 17, 19, 22, 24, 26, 29, 31, 34, 36,
    38, 41, 43, 46, 48, 50, 53, 55, 58, 60, 62, 65, 67, 70, 72,
    74, 77, 79, 82, 84, 86,
  ];
  const keyboard = { operator: "*", left: step, right: whites.length } as const;
  function keyRow(
    id: "whiteKey" | "blackKey",
    keys: readonly number[],
    steps: number,
    pattern?: readonly number[],
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, Dimension> {
    return {
      parts: [id],
      joints: [{
        id: "key",
        kind: "button",
        at: { part: id, align: { y: "max" } },
        travel: dip,
        carries: [id],
        rides: null,
      }],
      separator: "",
      at: {
        part: "key-bed",
        align: { y: "max", z: "min" },
        offset: { x: { operator: "*", left: step, right: steps - whites.length / 2 } },
      },
      course: { type: "line", along: "x", align: "min" },
      count: keys.length,
      spacing: step,
      pattern,
      numbers: keys,
    };
  }
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "instrument",
    name: "upright piano",
    draw,
    parts: [
      {
        id: "case",
        shape: {
          type: "box",
          width: { dimension: "width" },
          height,
          depth: { operator: "-", left: { dimension: "depth" }, right: keyLength },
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
        (id): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
          id,
          shape: {
            type: "box",
            width: cheek,
            height: cheekHeight,
            depth: keyLength,
          },
          color: "#1d1b1a",
        }),
      ),
      {
        id: "key-bed",
        shape: {
          type: "box",
          width: { operator: "-", left: { dimension: "width" }, right: 2 * cheek },
          height: params.bedThickness,
          depth: keyLength,
        },
        color: "#1d1b1a",
      },
      {
        id: "whiteKey",
        shape: {
          type: "box",
          width: { operator: "-", left: step, right: gap },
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
          height: { operator: "+", left: blackRise, right: white },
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
            y: { operator: "-", left: keyHeight, right: white },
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
