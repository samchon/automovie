import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import type { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { extrudedPart } from "../device-parts/extrudedPart";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { KEYBOARD_HARDWARE_PITCH } from "./KEYBOARD_HARDWARE_PITCH";
import { KEYBOARD_HARDWARE_ROWS } from "./KEYBOARD_HARDWARE_ROWS";

type Dimension = AutoMovieArchetypeKeyboard.Dimension;

/** The key block, in pitches: five rows from the space bar to the digits. */
const BLOCK = { width: 15, depth: 5 } as const;

/** Keys a typist's fingers rest on and reach along the home row. */
const HOME_KEYS = 10;

/**
 * The middle of `a` to `;`: 1.75 + 5 pitches from the block's left edge, three
 * quarters left of its middle.
 */
const HOME = -0.75;

/** Room for a key's stroke under its cap, in strokes. */
const STROKE = 1.5;

/** Every key with its middle, in pitches from the block's middle. */
const KEYS = KEYBOARD_HARDWARE_ROWS.flatMap(({ row, keys }) => {
  let left = -BLOCK.width / 2;
  return keys.map((key) => {
    const [name, width] = key;
    const x = left + width / 2;
    left += width;
    return { name, width, row, x, site: key.length === 3 ? key[2] : key[0] };
  });
});

/**
 * A level board with its typing edge toward `+Z`: a frame on a bottom plate, and
 * the caps of the main key block pressing down in the frame's opening. The block
 * starts a margin behind the typing edge.
 *
 * @param look The model's readable name and the colours of board and caps.
 * @param build Its floor, how proud the caps stand, their stroke and the gaps.
 * @param palmRest Depth of a palm rest strip in front of the keys, metres.
 * @param openings Further openings of the frame, seen from above with `+Y`
 *   toward the typist.
 */
export function declareKeyboard(
  header: Pick<
    IAutoMovieModelDeclaration<string, Dimension>,
    "type" | "id" | "location" | "draw"
  >,
  look: Readonly<Record<"name" | "board" | "keys", string>>,
  build: AutoMovieArchetypeDesktopKeyboard.IBuild,
  palmRest: number = 0,
  openings: readonly (readonly IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelOutlinePoint,
    Dimension
  >[])[] = [],
): IAutoMovieModelDeclaration<AutoMovieArchetypeDesktopKeyboard.Affordance, Dimension> {
  const pitch = KEYBOARD_HARDWARE_PITCH;
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const height = quantity<Dimension>("height");
  const margin = quantity<Dimension>("margin");
  const middle = difference<Dimension>(
    scaled(0.5, depth),
    sum(margin, palmRest + (BLOCK.depth * pitch) / 2),
  );
  const travel = scaled(build.press, height);
  const cap = scaled(1 - build.floor - STROKE * build.press, height);
  const keys = KEYS.map((key) => ({
    ...key,
    place: {
      x: key.x * pitch,
      y: height,
      z: sum<Dimension>(middle, key.row * pitch),
    },
  }));
  return {
    ...header,
    name: look.name,
    parts: [
      extrudedPart(
        "base",
        rectangleOutline(width, depth),
        scaled(1 - build.floor - build.proud, height),
        look.board,
        [
          rectangleOutline<Dimension>(BLOCK.width * pitch, BLOCK.depth * pitch, {
            x: 0,
            y: middle,
          }),
          ...openings,
        ],
      ),
      {
        id: "bottom",
        shape: { type: "box", width, height: scaled(build.floor, height), depth },
        color: look.board,
      },
      ...keys.map((key) => ({
        id: `${key.name}Cap`,
        shape: {
          type: "box" as const,
          width: (key.width - build.gap) * pitch,
          height: cap,
          depth: (1 - build.gap) * pitch,
        },
        color: look.keys,
      })),
    ],
    connections: [
      // Laid level, the outline's `+Y` is the typist's side.
      placeAt(
        "base",
        { y: scaled((1 + build.floor - build.proud) / 2, height) },
        undefined,
        { x: 90 },
      ),
      placeAt("bottom", {}, { y: "min" }),
      ...keys.map(({ name, place }) =>
        placeAt<Dimension>(`${name}Cap`, place, { y: "max" }),
      ),
    ],
    joints: keys.map(({ name }) => ({
      id: `${name}Press` as const,
      kind: "button" as const,
      at: { part: `${name}Cap`, align: { y: "max" as const } },
      travel,
      carries: [`${name}Cap`],
      rides: null,
    })),
    sites: touching([
      {
        id: "keys",
        kind: "surface",
        at: { part: null, offset: { y: height, z: middle } },
        width: difference(width, scaled(2, margin)),
        depth: BLOCK.depth * pitch,
      },
      {
        id: "homeRow",
        kind: "surface",
        at: { part: null, offset: { x: HOME * pitch, y: height, z: middle } },
        width: HOME_KEYS * pitch,
        depth: pitch,
      },
      ...keys.map((key) => ({
        id: key.site,
        kind: "surface" as const,
        at: { part: null, offset: key.place },
        rides: `${key.name}Press` as const,
        // A finger aims at one pitch of a character's key and at the whole of
        // any other.
        width: (key.site === key.name && key.width > 1 ? key.width : 1) * pitch,
        depth: pitch,
      })),
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
