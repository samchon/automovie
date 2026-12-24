import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { touching } from "../contact-surfaces/touching";
import { KERB_BANDS } from "./KERB_BANDS";
import { KERB_UNITS } from "./KERB_UNITS";

/** Declare a road kerb or a free-standing step. */
export function createKerb(
  params: AutoMovieArchetypeKerb.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeKerb.Affordance, Dimension> {
  const { kind } = params;
  const kerb = kind === "kerb";
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const length = quantity<Dimension>("length");
  const whole = kerb ? quantity<Dimension>("unitHeight") : height;
  const battered =
    params.batterWidth !== undefined || params.batterHeight !== undefined;
  // What the batter leaves of the top.
  const tread = battered
    ? difference(depth, quantity<Dimension>("batterWidth"))
    : depth;
  const front = { part: kind, align: { y: "max", z: "min" } } as const;
  const open = statedOrPublished<Dimension>(
    KERB_BANDS.kerb,
    KERB_UNITS,
    params,
  );
  const free = statedOrPublished<Dimension>(
    KERB_BANDS.step,
    KERB_UNITS,
    params,
  );
  const batter = battered
    ? {
        batterWidth: {
          ...authoredLimit<Dimension>("m", "The batter leaves a top to step on."),
          maximum: "depth",
          open: "both",
        } as const,
        batterHeight: {
          ...authoredLimit<Dimension>("m", "The batter ends above the block's foot."),
          maximum: kerb ? "unitHeight" : "height",
          open: "both",
        } as const,
      }
    : {};
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: kind,
    draw: {
      family: "kerb",
      units: KERB_UNITS,
      seed,
      fixed: params,
      choices: {
        kind: {
          value: kind,
          options: {
            kerb: { bands: open.bands, limits: { ...open.limits, ...batter } },
            step: {
              bands: free.bands,
              limits: {
                ...free.limits,
                ...batter,
                length: authoredLimit<Dimension>("m", "The tread has a width."),
                mass: authoredLimit<Dimension>("kg", "The step has a mass."),
              },
            },
          },
        },
      },
      constraints: kerb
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
        id: kind,
        color: kerb ? "#9a9a96" : "#b8b2a7",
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
        child: { part: kind, align: { y: "max", z: "min" } },
      },
    ],
    sites: touching([
      {
        id: "top",
        kind: "surface",
        at: { ...front, offset: { z: scaled(0.5, tread) } },
        width: length,
        depth: tread,
      },
      {
        id: "edge",
        kind: "ledge",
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
