import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";
import type { AutoMovieArchetypeLaptop } from "../../models/props/instrument/AutoMovieArchetypeLaptop";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { paintedMark } from "../device-parts/paintedMark";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { KEYBOARD_HARDWARE_PITCH } from "./KEYBOARD_HARDWARE_PITCH";
import { KEYBOARD_HARDWARE_ROWS } from "./KEYBOARD_HARDWARE_ROWS";
import { declareKeyboard } from "./declareKeyboard";

type Dimension = AutoMovieArchetypeKeyboard.Dimension;

const CASE = "#8a8d91";

/** Keys darker than the deck, so that they read. */
const KEYS = "#2b2d31";

/** The power key: its stroke and depth, of the deck's height. */
const POWER = { travel: 0.2, depth: 0.25 } as const;

/** The opening round the power key, of its own side. */
const OPENING = 1.2;

/** What the trackpad keeps from the keys, of the gap between two of them. */
const CLEAR = 0.4;

/** The caps of the row next to the palm rest. */
const FRONT_ROW = KEYBOARD_HARDWARE_ROWS.filter(({ row }) => row === 2).flatMap(
  ({ keys }) => keys.map(([name]) => `${name}Cap`),
);

/**
 * A keyboard deck with a lid of the same plan, whose bottom edge meets the
 * deck's rear top edge at the open angle and turns there. The keys and the power
 * key are flush with the deck, so the lid closes onto it. What the display shows
 * belongs to the renderer.
 *
 * @param palmRest The strip in front of the keys; undefined without one, which
 *   leaves the key block at the margin.
 */
export function declareLaptop(
  header: Pick<
    IAutoMovieModelDeclaration<string, Dimension>,
    "type" | "id" | "location" | "draw"
  >,
  build: AutoMovieArchetypeLaptop.IBuild,
  palmRest: AutoMovieArchetypeLaptop.IPalmRest | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLaptop.Affordance, Dimension> {
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const height = quantity<Dimension>("height");
  const margin = quantity<Dimension>("margin");
  const lidThickness = quantity<Dimension>("lidThickness");
  const opening = quantity<Dimension>("opening");
  const { display } = build;
  const screen = {
    width: scaled(display.width, width),
    height: scaled(display.height, depth),
  };
  const powerSide = scaled(0.5, margin);
  const power = {
    x: scaled(0.5, difference(width, margin)),
    y: height,
    z: difference<Dimension>(margin, scaled(0.5, depth)),
  };
  const deck = declareKeyboard(
    header,
    { name: "laptop", board: CASE, keys: KEYS },
    { ...build, proud: 0 },
    palmRest?.depth,
    [
      rectangleOutline(scaled(OPENING, powerSide), scaled(OPENING, powerSide), {
        x: power.x,
        y: power.z,
      }),
    ],
  );
  const rear = { y: height, z: scaled(-0.5, depth) } as const;
  const strip =
    palmRest && declarePalmRest(palmRest, CLEAR * build.gap * KEYBOARD_HARDWARE_PITCH);
  const picture = paintedMark<Dimension>(
    "display",
    "lid",
    "front",
    rectangleOutline(screen.width, screen.height),
    "#0b1526",
  );
  const third = scaled(1 / 3, width);
  return {
    ...deck,
    parts: [
      ...deck.parts,
      {
        id: "lid",
        shape: { type: "box", width, height: depth, depth: lidThickness },
        mass: quantity<Dimension>("lidMass"),
        color: CASE,
      },
      {
        id: "powerKey",
        shape: {
          type: "box",
          width: powerSide,
          height: scaled(POWER.depth, height),
          depth: powerSide,
        },
        color: KEYS,
      },
      picture.part,
      ...(strip ? [strip.pad.part] : []),
    ],
    connections: [
      ...deck.connections!,
      {
        parent: {
          part: null,
          offset: rear,
          turn: { x: difference<Dimension>(90, opening) },
        },
        child: { part: "lid", align: { y: "min", z: "max" } },
      },
      placeAt("powerKey", power, { y: "max" }),
      picture.connection,
      ...(strip ? [strip.pad.connection] : []),
    ],
    ...(strip && { relations: strip.relations }),
    joints: [
      {
        id: "hinge",
        kind: "hinge",
        at: {
          part: null,
          offset: rear,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: opening,
        carries: ["lid", "display"],
        rides: null,
      },
      {
        id: "powerButton",
        kind: "button",
        at: { part: "powerKey", align: { y: "max" } },
        travel: scaled(POWER.travel, height),
        carries: ["powerKey"],
        rides: null,
      },
      ...deck.joints!,
    ],
    sites: touching([
      ...deck.sites!,
      {
        id: "screen",
        kind: "surface",
        at: {
          part: "lid",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: screen.width,
        depth: screen.height,
      },
      {
        id: "lid",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "lid",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: lidThickness,
        length: third,
      },
      {
        id: "lidGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "lid",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: lidThickness,
        length: third,
      },
      ...(strip ? strip.sites : []),
    ]),
  };
}

/** The left palm rest and the centred trackpad on the strip before the keys. */
function declarePalmRest(
  palmRest: AutoMovieArchetypeLaptop.IPalmRest,
  clear: number,
) {
  const { trackpadWidth, trackpadDepth } = palmRest;
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const margin = quantity<Dimension>("margin");
  const z = difference<Dimension>(
    scaled(0.5, quantity<Dimension>("depth")),
    sum(margin, palmRest.depth / 2),
  );
  // Each palm has what the side margin and the trackpad leave of a half.
  const palm = difference<Dimension>(
    scaled(0.5, difference(width, trackpadWidth)),
    margin,
  );
  return {
    // The level frame's outline looks down, so its upper face is its back.
    pad: paintedMark<Dimension>(
      "trackpad",
      "base",
      "back",
      rectangleOutline<Dimension>(trackpadWidth, trackpadDepth, { x: 0, y: z }),
      "#7b7e83",
    ),
    relations: [
      { type: "on", things: ["trackpad"], of: "base" },
      { type: "apart", things: ["trackpad"], from: FRONT_ROW, distance: clear },
    ],
    sites: [
      {
        id: "palmRestSteady",
        kind: "surface",
        at: {
          part: null,
          offset: {
            x: scaled(-0.5, sum(palm, trackpadWidth)),
            y: height,
            z,
          },
        },
        width: palm,
        depth: palmRest.depth,
      },
      {
        id: "trackpad",
        kind: "surface",
        at: { part: null, offset: { y: height, z } },
        width: trackpadWidth,
        depth: trackpadDepth,
      },
    ],
  } as const;
}
