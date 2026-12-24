import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { WORN_PROP_DRAW_UNITS } from "../wearable-geometry/WORN_PROP_DRAW_UNITS";
import { HAT_BUILD } from "./HAT_BUILD";
import { hatPinch } from "./hatPinch";
import { hatSeat } from "./hatSeat";
import { hatStyleChoice } from "./hatStyleChoice";

type Dimension = AutoMovieArchetypeHat.Dimension;

const SEGMENTS = 32;
const DOWN = { x: 0, y: -1, z: 0 } as const;

/**
 * A knitted beanie standing on its turned-up cuff. The cuff is two layers of
 * the knit, so it stands out from the single layer of the dome above it.
 */
export function createBeanie(
  params: AutoMovieArchetypeHat.IBeanie,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHat.Affordance, Dimension> {
  const build = { ...HAT_BUILD.beanie, ...params.build };
  const height = quantity("height");
  const thickness = quantity("thickness");
  const cuff = quantity("cuffHeight");
  const rim = scaled(0.5, quantity("depth"));
  const dome = difference(rim, thickness);
  const inside = difference(dome, thickness);
  const layers = scaled(2, thickness);
  const lip = scaled(build.lip, cuff);
  const look = { color: "#7a3b3b", surface: "fabric" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "wearable",
    name: "beanie",
    draw: {
      family: "hat",
      units: WORN_PROP_DRAW_UNITS,
      seed,
      fixed: params,
      choices: {
        style: hatStyleChoice(params.style, [
          "depth",
          "height",
          "thickness",
          "cuffHeight",
          "mass",
        ]),
      },
      limits: authoredLimits<Dimension>(WORN_PROP_DRAW_UNITS, {
        depth: "A cuff goes round a head.",
        height: "A beanie has a height.",
        thickness: "The knit has a thickness.",
        cuffHeight: "A turned-up cuff has a height.",
        mass: "A beanie has a weight.",
      }),
      constraints: [
        {
          terms: { depth: 1, thickness: -6 },
          minimum: 0,
          reason: "The cuff leaves room for a head.",
        },
        {
          terms: { height: 1, cuffHeight: -1, thickness: -2 },
          minimum: 0,
          reason: "The dome stands above the cuff.",
        },
      ],
    },
    parts: [
      {
        id: "cuff",
        shape: {
          type: "loft",
          closed: true,
          outer: [
            { y: 0, radius: rim, segments: SEGMENTS },
            { y: cuff, radius: rim, segments: SEGMENTS },
          ],
          inner: [
            { y: 0, radius: inside, segments: SEGMENTS },
            { y: cuff, radius: inside, segments: SEGMENTS },
          ],
        },
        ...look,
      },
      /**
       * @todo Waits for the engine to stretch a closed knitted tube over the body
       *   that wears it. Then cuff and crown are that knit, with its measured
       *   stretch, in place of two stiff shells of one size.
       */
      {
        id: "crown",
        shape: {
          type: "dome",
          radii: { x: dome, y: difference(height, cuff), z: dome },
          wall: thickness,
          latitude: { from: 0, to: 90 },
          latitudes: 6,
          longitudes: SEGMENTS,
        },
        ...look,
      },
    ],
    connections: [
      { parent: { part: null, offset: { y: cuff } }, child: { part: "crown" } },
    ],
    sites: touching([
      hatPinch(
        "hold",
        {
          part: null,
          offset: { x: scaled(-1, dome), y: lip },
          facing: { out: DOWN, along: { x: 0, y: 0, z: 1 } },
        },
        layers,
      ),
      hatPinch(
        "leftBrim",
        {
          part: null,
          offset: { x: dome, y: lip },
          facing: { out: DOWN, along: { x: 0, y: 0, z: 1 } },
        },
        layers,
      ),
      hatPinch(
        "frontBrim",
        {
          part: null,
          offset: { y: lip, z: dome },
          facing: { out: DOWN, along: { x: 1, y: 0, z: 0 } },
        },
        layers,
      ),
      ...hatSeat(inside),
    ]),
    physics: {
      mass: quantity("mass"),
      material: "fabric",
      acoustic: "soft",
    },
  };
}
