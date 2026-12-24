import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { WORN_PROP_DRAW_UNITS } from "../wearable-geometry/WORN_PROP_DRAW_UNITS";
import { HAT_BUILD } from "./HAT_BUILD";
import { HAT_COLORS } from "./HAT_COLORS";
import { hatPinch } from "./hatPinch";
import { hatSeat } from "./hatSeat";
import { hatStyleChoice } from "./hatStyleChoice";
import { sheetOf } from "../yielding-parts/sheetOf";

type Dimension = AutoMovieArchetypeHat.Dimension;

const DOWN = { x: 0, y: -1, z: 0 } as const;

/**
 * A knitted beanie standing on its turned-up cuff. The cuff is two layers of
 * the knit, so it stands out from the single layer of the dome above it.
 *
 * With its `knit` measured the whole hat is limp: one sheet from the rim to the top, which
 * carries the layer that is turned up round it.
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
  const limp: boolean = params.knit !== undefined;
  /** The turned-up layer alone goes round a limp hat. */
  const lining = limp ? dome : inside;
  /** Where the dome begins. */
  const root = limp ? 0 : cuff;
  const { hat: color } = { ...HAT_COLORS.beanie, ...params.colors };
  const look = { color, surface: "fabric" } as const;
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
          terms: { depth: 1, thickness: -4 },
          minimum: 0,
          reason: "The cuff leaves room for a head.",
        },
        {
          terms: { height: 1, cuffHeight: -1, thickness: -1 },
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
            { y: 0, radius: rim },
            { y: cuff, radius: rim },
          ],
          inner: [
            { y: 0, radius: lining },
            { y: cuff, radius: lining },
          ],
        },
        ...look,
      },
      {
        id: "crown",
        shape: {
          type: "dome",
          radii: { x: dome, y: difference(height, root), z: dome },
          wall: thickness,
          latitude: { from: 0, to: 90 },
        },
        ...look,
        ...sheetOf(params.knit, "y", ["wear"], { carries: ["cuff"] }),
      },
    ],
    connections: [
      { parent: { part: null, offset: { y: root } }, child: { part: "crown" } },
    ],
    sites: touching([
      hatPinch(
        "grip",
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
      ...hatSeat(inside, build.palm),
    ]),
    physics: {
      mass: quantity("mass"),
      material: "fabric",
      acoustic: "soft",
    },
  };
}
