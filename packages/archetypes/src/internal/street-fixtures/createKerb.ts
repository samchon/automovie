import type {
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";
import { pickSizes } from "../authored-measures/pickSizes";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { KERB_BANDS } from "./KERB_BANDS";
import { KERB_COLOR } from "./KERB_COLOR";
import { KERB_FORMS } from "./KERB_FORMS";
import { KERB_UNITS } from "./KERB_UNITS";

/** Declare a block that a foot goes up on, bedded in the ground or standing on it. */
export function createKerb(
  params: AutoMovieArchetypeKerb.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeKerb.Affordance, Dimension> {
  const form: AutoMovieArchetypeKerb.IForm = params.form ??
    KERB_FORMS[params.kind];
  const published: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    params.form === undefined ? KERB_BANDS[params.kind] : {};
  const { name, bedded } = form;
  const color: string = params.color ?? form.color ?? KERB_COLOR;
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const length = quantity<Dimension>("length");
  const whole = bedded ? quantity<Dimension>("unitHeight") : height;
  const battered =
    params.batterWidth !== undefined || params.batterHeight !== undefined;
  // What the batter leaves of the top.
  const tread = battered
    ? difference(depth, quantity<Dimension>("batterWidth"))
    : depth;
  const front = { part: name, align: { y: "max", z: "min" } } as const;
  const own: readonly Dimension[] = [
    "height",
    "depth",
    "length",
    "mass",
    "batterWidth",
    "batterHeight",
    ...(bedded ? (["unitHeight"] as const) : []),
  ];
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {};
  for (const key of own)
    if (!key.startsWith("batter") && published[key] === undefined)
      limits[key] = authoredLimit(KERB_UNITS[key], `The block has a ${key}.`);
  if (battered) {
    limits.batterWidth = {
      ...authoredLimit("m", "The batter leaves a top to step on."),
      maximum: "depth",
      open: "both",
    };
    limits.batterHeight = {
      ...authoredLimit("m", "The batter ends above the block's foot."),
      maximum: bedded ? "unitHeight" : "height",
      open: "both",
    };
  }
  return {
    type: "model",
    location: params.location,
    id: params.id ?? name,
    name,
    draw: {
      family: "kerb",
      units: KERB_UNITS,
      seed,
      fixed: pickSizes<Dimension, number>(params, Object.keys(KERB_UNITS) as Dimension[]),
      bands: published,
      limits,
      choices: { parts: foreignSizes(KERB_UNITS, own) },
      constraints: bedded
        ? [
            {
              terms: { unitHeight: 1, height: -1 },
              minimum: 0,
              reason: "The kerb reaches down to the road.",
            },
          ]
        : [],
    },
    parts: [
      {
        id: name,
        color,
        shape: battered
          ? {
              type: "loft",
              outer: [
                section(0, length, depth),
                section(
                  difference(whole, quantity<Dimension>("batterHeight")),
                  length,
                  depth,
                ),
                section(whole, length, tread),
              ],
            }
          : { type: "box", width: length, height: whole, depth },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: name, align: { y: "max", z: "min" } },
      },
    ],
    sites: touching([
      {
        id: "top",
        at: { ...front, offset: { z: scaled(0.5, tread) } },
        width: length,
        depth: tread,
      },
      {
        id: "edge",
        at: { ...front, offset: { z: tread } },
        length,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "concrete" },
  };
}
type Dimension = AutoMovieArchetypeKerb.Dimension;

type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** A level rectangle of the block, its back edge on the block's back. */
function section(y: Value, length: Value, depth: Value) {
  const half = scaled(0.5, length);
  const other = scaled(-0.5, length);
  return [
    { x: other, y, z: 0 },
    { x: half, y, z: 0 },
    { x: half, y, z: depth },
    { x: other, y, z: depth },
  ];
}
