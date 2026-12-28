import type { AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSandbag as Sandbag } from "../../models/architecture/structure/AutoMovieArchetypeSandbag";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import { OBSTACLE_BANDS } from "../outdoor-structures/OBSTACLE_BANDS";
import { SANDBAG_STACK } from "../outdoor-structures/SANDBAG_STACK";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { edgeSite } from "./edgeSite";
import { padSite } from "./padSite";

type Dimension = Sandbag.Dimension;
type Measure = IStandingBodies.Measure;

const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  edge: "m",
  height: "m",
  length: "m",
  mass: "kg",
  sag: "m",
  width: "m",
};

/** Default chamfer share of bag height when omitted. */
const EDGE_SHARE: number = 0.3;

/** Declare a filled laid sandbag as a reusable part. */
export function declareSandbagPart(
  params: Sandbag.IPartParams = {},
): IAutoMoviePartAssembly {
  const { colors: chosen, sag: statedSag, ...stated } = params;
  const color: string = chosen?.bag ?? FIXTURE_COLORS.sandbag.bag;
  return declareDrawnPart<Dimension>(
    {
      family: "sandbag",
      units: UNITS,
      bands: OBSTACLE_BANDS.sandbag,
      limits: {
        length: authoredLimit("m", "The sandbag has a length."),
        height: authoredLimit("m", "The sandbag has a height."),
        width: authoredLimit("m", "The sandbag has a width."),
        edge: authoredLimit("m", "The sandbag's long edges are cut back."),
        mass: authoredLimit("kg", "Weigh the filled sandbag in kilograms."),
        ...(statedSag === undefined
          ? {}
          : { sag: authoredLimit("m", "The sandbag's middle sags between two hands.") }),
      },
      laws: {
        height: {
          operator: "/",
          left: SANDBAG_STACK.height,
          right: SANDBAG_STACK.bags,
        },
        width: {
          operator: "/",
          left: SANDBAG_STACK.width,
          right: SANDBAG_STACK.bags,
        },
        edge: scaled(EDGE_SHARE, quantity<Dimension>("height")),
      },
      constraints: [
        {
          terms: { height: 1, edge: -2 },
          minimum: 0,
          open: "minimum",
          reason: "The bag's ends stand upright between their two cut edges.",
        },
        {
          terms: { width: 1, edge: -2 },
          minimum: 0,
          open: "minimum",
          reason: "The bag has a flat top between its two cut edges.",
        },
      ],
    },
    sized<Dimension>(Sandbag.REFERENCE, {
      ...stated,
      ...(statedSag === undefined ? {} : { sag: statedSag }),
    }),
    ({ length, height, width, edge, sag, mass }) => {
      const halfWidth: Measure = M.times(0.5, width);
      const halfHeight: Measure = M.times(0.5, height);
      const halfLength: Measure = M.times(0.5, length);
      const across = chamferedSection<string>("xy", 0, halfWidth, halfHeight, edge);
      return declareStandingBodies({
        base: "body",
        bodies: {
          body: {
            solids: {
              sandbag: {
                shape: {
                  type: "loft",
                  outer: [-0.5, 0.5].map((end) =>
                    across.map(({ x, y }) => ({ x: M.times(end, length), y, z: x })),
                  ),
                },
                at: [0, halfHeight, halfWidth],
                material: "composite",
                color,
                weight: { type: "allocated" },
                drawing: Sketch.padded<string>({
                  width: length,
                  height,
                  depth: width,
                  along: "x",
                  round: edge,
                  corner: edge,
                }),
              },
            },
            sites: {
              top: padSite(
                [length, M.less(width, M.times(2, edge))],
                [0, height, halfWidth],
                facing("+y"),
              ),
              edge: edgeSite(length, [0, height, M.less(width, edge)], facing("+y", "+x")),
              leftEnd: edgeSite(width, [halfLength, height, halfWidth], facing("+y", "+z")),
              rightEnd: edgeSite(
                width,
                [M.times(-1, halfLength), height, halfWidth],
                facing("+y", "+z"),
              ),
            },
          },
        },
        ...(statedSag === undefined
          ? {}
          : {
              rig: {
                channels: [
                  {
                    id: "sandbagSag",
                    unit: "m",
                    range: { least: 0, most: sag },
                    rest: 0,
                  },
                ],
              },
              exports: { controls: { sandbagSag: { channel: "sandbagSag" } } },
            }),
        totalKg: mass,
      });
    },
  );
}
