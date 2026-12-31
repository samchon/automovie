import type { AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { AutoMovieArchetypeSandbag } from "../../models/architecture/structure/AutoMovieArchetypeSandbag";
import { AutoMovieArchetypeContact } from "../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { MEASURE } from "../authored-measures/MEASURE";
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
import { partPort } from "../part-templates/partPort";
import { edgeSite } from "./edgeSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeSandbag.Dimension;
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
  params: AutoMovieArchetypeSandbag.IPartParams = {},
): IAutoMoviePartAssembly {
  const { colors: chosen, sag: statedSag, ...stated } = params;
  const color: string = chosen?.bag ?? FIXTURE_COLORS.sandbag.bag;
  const bag = declareDrawnPart<Dimension>(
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
    sized<Dimension>(AutoMovieArchetypeSandbag.REFERENCE, {
      ...stated,
      ...(statedSag === undefined ? {} : { sag: statedSag }),
    }),
    ({ length, height, width, edge, sag, mass }) => {
      const halfWidth: Measure = MEASURE.times(0.5, width);
      const halfHeight: Measure = MEASURE.times(0.5, height);
      const halfLength: Measure = MEASURE.times(0.5, length);
      const across = chamferedSection<string>("xy", 0, halfWidth, halfHeight, edge);
      const profile = (x: Measure, drop: Measure) =>
        across.map(({ x: z, y }) => ({ x, y: MEASURE.less(y, drop), z }));
      const left = profile(halfLength, 0);
      const right = profile(MEASURE.times(-1, halfLength), 0);
      const flat = MEASURE.less(width, MEASURE.times(2, edge));
      const held = {
        leftEnd: edgeSite(width, [halfLength, height, halfWidth], facing("+y", "+z")),
        rightEnd: edgeSite(width, [MEASURE.times(-1, halfLength), height, halfWidth], facing("+y", "+z")),
      };
      if (statedSag === undefined)
        return declareStandingBodies({
          base: "body",
          rig: { symmetries: sidesAlike([["leftEnd", "rightEnd"]]) },
          bodies: {
            body: {
              solids: {
                sandbag: {
                  shape: { type: "loft", outer: [right, left] },
                  at: [0, halfHeight, halfWidth],
                  material: "composite",
                  color,
                  weight: { type: "allocated" },
                  drawing: AutoMovieArchetypeSketch.padded<string>({
                    width: length, height, depth: width, along: "x", round: edge, corner: edge,
                  }),
                },
              },
              sites: {
                top: padSite([length, flat], [0, height, halfWidth], facing("+y")),
                edge: edgeSite(length, [0, height, MEASURE.less(width, edge)], facing("+y", "+x")),
                ...held,
              },
            },
          },
          totalKg: mass,
        });

      // Both handholds stay on the support frame. The centre section carries the crossing sites.
      const front = MEASURE.less(halfWidth, edge);
      const middle = (y: Measure) => ({
        top: [0, y, 0] as const,
        edge: [0, y, front] as const,
      });
      const rest = middle(halfHeight);
      const lowered = middle(MEASURE.less(halfHeight, sag));
      const top = partPort(rest.top, "support", facing("+y"));
      const ledge = partPort(rest.edge, "support", facing("+y", "+x"));
      const surface = AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "loft", outer: [right, profile(0, 0), left] },
          material: "composite",
          color,
          weight: { type: "allocated" },
        },
        ports: { base: partPort([0, 0, 0], "base"), top, edge: ledge },
        sites: {
          top: AutoMovieArchetypeContact.of({ frame: top.frame, shape: { type: "pad", width: length, depth: flat } }),
          edge: AutoMovieArchetypeContact.of({ frame: ledge.frame, shape: { type: "edge", length } }),
        },
        form: {
          control: "bend",
          follows: { solid: true, ports: true, mass: "kept" },
          rows: [
            { at: 0 },
            {
              at: 1,
              shape: { type: "loft", outer: [right, profile(0, sag), left] },
              ports: lowered,
              sites: lowered,
            },
          ],
        },
      });
      const contacts = { top: AutoMovieArchetypePart.ref("sandbag", "top"), edge: AutoMovieArchetypePart.ref("sandbag", "edge") };
      return declareStandingBodies({
        base: "body",
        bodies: { body: { sites: held } },
        mounts: { sandbag: { body: "body", part: surface, at: [0, halfHeight, halfWidth] } },
        rig: {
          symmetries: sidesAlike([["leftEnd", "rightEnd"]]),
          channels: [{ id: "sandbagSag", unit: "m", range: { least: 0, most: sag }, rest: 0 }],
          couplings: [{
            type: "table",
            id: "sagToBend",
            leader: { of: "sandbagSag" },
            follower: { of: "bend" },
            rows: [{ leader: 0, follower: 0 }, { leader: sag, follower: 1 }],
          }],
        },
        exports: {
          ports: contacts,
          sites: contacts,
          controls: { sandbagSag: { channel: "sandbagSag" }, bend: AutoMovieArchetypePart.ref("sandbag", "bend") },
        },
        totalKg: mass,
      });
    },
  );
  // The caller sets metres. Only the coupling addresses the normalized form.
  return statedSag === undefined
    ? bag
    : { ...bag, controls: { sandbagSag: AutoMovieArchetypePart.ref("drawn", "sandbagSag") } };
}
