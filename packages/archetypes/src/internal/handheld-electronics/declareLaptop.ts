import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLaptop } from "../../models/props/instrument/AutoMovieArchetypeLaptop";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { paintedMark } from "../device-parts/paintedMark";
import { placeAt } from "../device-parts/placeAt";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import type { IKeyField } from "./IKeyField";
import { declareKeyboard } from "./declareKeyboard";

/**
 * A keyboard deck with a lid of the same plan, which lies shut on the deck and
 * turns up about the deck's rear top edge as far as the opening. The keys and
 * the power key are flush with the deck, so the lid lies on it. What the display
 * shows belongs to the renderer.
 *
 * @param field The keys, laid in pitches.
 * @param palmRest The strip in front of the keys; undefined without one, which
 *   leaves the key block at the margin.
 */
export function declareLaptop(
  header: Pick<
    IAutoMovieModelDeclaration<string, Dimension>,
    "type" | "id" | "location" | "draw"
  >,
  build: AutoMovieArchetypeLaptop.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeLaptop.Colored, string>>,
  field: IKeyField,
  palmRest: AutoMovieArchetypeLaptop.IPalmRest | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLaptop.Affordance, Dimension> {
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const height = quantity<Dimension>("height");
  const margin = quantity<Dimension>("margin");
  const lidThickness = quantity<Dimension>("lidThickness");

  const { display } = build;
  const screen = {
    width: scaled(display.width, width),
    height: scaled(display.height, depth),
  };
  const powerSide = scaled(build.power.side, margin);
  const power = {
    x: scaled(0.5, difference(width, margin)),
    y: height,
    z: difference<Dimension>(margin, scaled(0.5, depth)),
  };
  const deck = declareKeyboard(
    header,
    { name: "laptop", board: colors.case, key: colors.key },
    { ...build, proud: 0 },
    field,
    palmRest?.depth,
    [
      rectangleOutline(
        scaled(build.power.opening, powerSide),
        scaled(build.power.opening, powerSide),
        {
          x: power.x,
          y: power.z,
        },
      ),
    ],
  );
  const rear = { y: height, z: scaled(-0.5, depth) } as const;
  const strip =
    palmRest &&
      // A cap stands half a gap behind the strip, and the trackpad keeps to it.
      declarePalmRest(
        palmRest,
        field.keys.map(({ name }) => `${name}Cap`),
        scaled<never>(scaled<never>(0.5, build.gap), build.pitch),
        colors.trackpad,
      );
  const picture = paintedMark<Dimension>(
    "display",
    "lid",
    "front",
    rectangleOutline(screen.width, screen.height),
    colors.display,
  );
  return {
    ...deck,
    parts: [
      ...deck.parts,
      {
        id: "lid",
        shape: { type: "box", width, height: depth, depth: lidThickness },
        mass: quantity<Dimension>("lidMass"),
        color: colors.case,
      },
      {
        id: "powerKey",
        shape: {
          type: "box",
          width: powerSide,
          height: scaled(build.power.depth, height),
          depth: powerSide,
        },
        color: colors.key,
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
          turn: { x: 90 },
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
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity<Dimension>("opening"),
        carries: ["lid", "display"],
        rides: null,
      },
      {
        id: "powerButton",
        kind: "slider",
        axis: PRESSED,
        label: "button",
        at: { part: "powerKey", align: { y: "max" } },
        travel: scaled(build.power.travel, height),
        carries: ["powerKey"],
        rides: null,
      },
      ...deck.joints!,
    ],
    sites: touching([
      ...deck.sites!,
      {
        id: "face",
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
        symmetry: "none",
        at: {
          part: "lid",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: lidThickness,
        length: width,
      },
      {
        id: "lidGrip",
        symmetry: "none",
        at: {
          part: "lid",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: lidThickness,
        length: width,
      },
      ...(strip ? strip.sites : []),
    ]),
  };
}

type Dimension = AutoMovieArchetypeLaptop.Dimension;

/**
 * The left palm rest and the centred trackpad on the strip before the keys.
 *
 * @param caps Every cap that must clear the strip.
 */
function declarePalmRest(
  palmRest: AutoMovieArchetypeLaptop.IPalmRest,
  caps: readonly string[],
  clear: IAutoMovieModelDeclaration.IExpression<never>,
  color: string,
) {
  const { trackpadWidth, trackpadDepth } = palmRest;
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const margin = quantity<Dimension>("margin");
  const z = difference<Dimension>(
    scaled(0.5, quantity<Dimension>("depth")),
    sum(margin, scaled<never>(0.5, palmRest.depth)),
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
      color,
    ),
    relations: [
      { type: "on", things: ["trackpad"], of: "base" },
      { type: "apart", things: ["trackpad"], from: caps, distance: clear },
    ],
    sites: [
      {
        id: "palmRestSteady",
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
        at: { part: null, offset: { y: height, z } },
        width: trackpadWidth,
        depth: trackpadDepth,
      },
    ],
  } as const;
}
