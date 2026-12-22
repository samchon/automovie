import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";
import { declareKeyboard } from "./declareKeyboard";

const COLOR: string = "#8a8d91";

/** Colour of the power key, darker than the deck so that it reads. */
const KEY_COLOR: string = "#2b2d31";

/** Share of the base thickness the power button travels; authored, not measured. */
const POWER_BUTTON_TRAVEL = 0.2;

/** Share of the base thickness the power key stands proud of the deck; authored. */
const POWER_KEY_RISE = 0.01;

/**
 * A keyboard deck with a lid of the same plan, whose bottom edge meets the
 * deck's rear top edge at the open angle. The lid's face is all screen, and a
 * power key stands in the deck's top right corner beside the key field.
 *
 * @param palmRestDepth Depth of a palm rest strip in front of the keys, metres;
 *   undefined without one, which leaves the key field where it is.
 */
export function declareLaptop(
  header: Pick<IAutoMovieModelDeclaration<string, AutoMovieArchetypeKeyboard.Dimension>, "type" | "id" | "location" | "draw">,
  palmRestDepth: number | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKeyboard.Affordance,
  AutoMovieArchetypeKeyboard.Dimension
> {
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const lidThickness = { dimension: "lidThickness" } as const;
  const lidMass = { dimension: "lidMass" } as const;
  const opening = { dimension: "opening" } as const;
  const height = { dimension: "height" } as const;
  const margin = { dimension: "margin" } as const;
  const keySide = { operator: "*", left: 0.5, right: margin } as const;
  const keyInset = { operator: "*", left: -0.5, right: margin } as const;
  const keyRise = { operator: "*", left: POWER_KEY_RISE, right: height } as const;
  const deck = declareKeyboard(header, "laptop", COLOR, palmRestDepth);
  return {
    ...deck,
    parts: [
      ...deck.parts,
      {
        id: "lid",
        shape: {
          type: "box",
          width,
          height: depth,
          depth: lidThickness,
        },
        mass: lidMass,
        color: COLOR,
      },
      {
        id: "powerKey",
        shape: {
          type: "box",
          width: keySide,
          height: { operator: "*", left: 0.25, right: height },
          depth: keySide,
        },
        color: KEY_COLOR,
      },
    ],
    connections: [
      ...deck.connections!,
      {
        parent: {
          part: "base",
          align: { y: "max", z: "min" },
          turn: { x: { operator: "-", left: 90, right: opening } },
        },
        child: { part: "lid", align: { y: "min", z: "max" } },
      },
      {
        parent: {
          part: "base",
          align: { x: "max", y: "max", z: "min" },
          offset: { x: keyInset, y: keyRise, z: margin },
        },
        child: { part: "powerKey", align: { y: "max" } },
      },
    ],
    joints: [
      {
        id: "powerButton",
        kind: "button",
        at: {
          part: "base",
          align: { x: "max", y: "max", z: "min" },
          offset: { x: keyInset, y: keyRise, z: margin },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: { operator: "*", left: POWER_BUTTON_TRAVEL, right: height },
        carries: ["powerKey"],
        rides: null,
      },
    ],
    sites: [
      ...deck.sites!,
      {
        id: "screen",
        kind: "surface",
        at: {
          part: "lid",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth,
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
        length: { operator: "/", left: width, right: 3 },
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
        length: { operator: "/", left: width, right: 3 },
      },
    ],
  };
}
