import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeToilet } from "../../models/architecture/interior/AutoMovieArchetypeToilet";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { SANITARY_COLORS } from "./SANITARY_COLORS";
import type { SanitaryDimension } from "./SanitaryDimension";
import { TOILET_FLUSH } from "./TOILET_FLUSH";
import { drawSanitary } from "./drawSanitary";

/**
 * A wall-backed toilet with a hollow bowl, a seat ring to lift, a lid to lower and a
 * lever on the tank's front that a hand presses down.
 */
export function createToiletArchetype(
  { open = 90, flush: own, ...params }: AutoMovieArchetypeToilet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeToilet.Affordance, Dimension> {
  const colors = { ...SANITARY_COLORS, ...params.colors };
  const flush: AutoMovieArchetypeToilet.IFlush = { ...TOILET_FLUSH, ...own };
  // On the tank's front, so far along the lever from its pivot and out from the tank.
  const lever = (along: number, out: number) => ({
    part: "tank",
    align: { x: "min", y: "max", z: "max" },
    offset: { x: sum<Dimension>(flush.aside, along), y: scaled<Dimension>(-1, flush.below), z: out },
  }) as const;
  const width = quantity<Dimension>("width");
  const length = quantity<Dimension>("length");
  const seatDepth = quantity<Dimension>("seatDepth");
  const openingDepth = quantity<Dimension>("openingDepth");
  const ring = quantity<Dimension>("ring");
  const lid = quantity<Dimension>("lid");
  const well = quantity<Dimension>("wellDepth");
  const gap = quantity<Dimension>("wallGap");
  const top = difference(quantity<Dimension>("seat"), ring);
  const under = difference(top, well);
  const middle = difference(length, scaled(0.5, seatDepth));
  const seat = oval(width, seatDepth);
  const opening = oval(quantity<Dimension>("openingWidth"), openingDepth);
  return {
    type: "model",
    id: params.id ?? "toilet",
    location: params.location,
    name: "toilet",
    draw: drawSanitary("toilet", params, seed),
    relations: [{ type: "apart", things: ["lid"], from: ["tank", "flush-stem", "flush-lever"] }],
    parts: [
      {
        id: "bowl",
        shape: {
          type: "loft",
          closed: true,
          outer: [section(0, seat), section(well, seat)],
          inner: [
            section(
              0,
              oval(
                quantity<Dimension>("floorWidth"),
                quantity<Dimension>("floorDepth"),
              ),
            ),
            section(well, opening),
          ],
        },
        color: colors.body,
      },
      {
        // Closes the bowl from below and carries it.
        id: "foot",
        shape: {
          type: "loft",
          outer: [
            section(
              0,
              oval(
                quantity<Dimension>("footWidth"),
                quantity<Dimension>("footDepth"),
              ),
            ),
            section(under, seat),
          ],
        },
        color: colors.body,
      },
      {
        // From the wall to the opening's back, so it runs into the bowl's wall.
        id: "rear",
        shape: {
          type: "box",
          width: quantity<Dimension>("footWidth"),
          height: top,
          depth: difference(
            difference(middle, scaled(0.5, openingDepth)),
            gap,
          ),
        },
        color: colors.body,
      },
      {
        id: "ring",
        shape: {
          type: "loft",
          closed: true,
          outer: [section(0, seat), section(ring, seat)],
          inner: [section(0, opening), section(ring, opening)],
        },
        color: colors.ring,
      },
      {
        id: "lid",
        shape: {
          type: "loft",
          outer: [section(0, seat), section(lid, seat)],
        },
        color: colors.lid,
      },
      {
        id: "tank",
        shape: {
          type: "box",
          width: quantity<Dimension>("tankWidth"),
          height: difference(quantity<Dimension>("tankTop"), top),
          depth: quantity<Dimension>("tankDepth"),
        },
        color: colors.body,
      },
      {
        id: "flush-stem",
        shape: { type: "strut", radius: scaled<Dimension>(0.5, flush.thick), from: lever(0, 0), to: lever(0, flush.stand) },
        color: colors.flush,
        surface: "steel",
      },
      {
        id: "flush-lever",
        shape: {
          type: "strut",
          radius: scaled<Dimension>(0.5, flush.thick),
          from: lever(0, flush.stand),
          to: lever(flush.length, flush.stand),
        },
        color: colors.flush,
        surface: "steel",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: under, z: middle } },
        child: { part: "bowl", align: { y: "min" } },
      },
      {
        parent: { part: "bowl", align: { y: "min" } },
        child: { part: "foot", align: { y: "max" } },
      },
      {
        parent: { part: null, offset: { z: gap } },
        child: { part: "rear", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "bowl", align: { y: "max" } },
        child: { part: "ring", align: { y: "min" } },
      },
      {
        // Upright at 90 degrees: its underside to the front, its front edge up.
        parent: {
          part: "ring",
          align: { y: "max", z: "min" },
          turn: { x: scaled<Dimension>(-1, open) },
        },
        child: { part: "lid", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "rear", align: { y: "max", z: "min" } },
        child: { part: "tank", align: { y: "min", z: "min" } },
      },
    ],
    fits: [
      // The rear block runs into the bowl's wall and foot to close the gap.
      {
        parts: ["rear", "bowl", "foot"],
        depth: scaled(0.5, difference(seatDepth, openingDepth)),
      },
      // The flush stem ends in the flush lever's axis.
      { parts: ["flush-stem", "flush-lever"], depth: scaled<Dimension>(0.5, flush.thick) },
    ],
    joints: [
      {
        id: "lid",
        kind: "hinge",
        at: {
          part: "ring",
          align: { y: "max", z: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: ["lid"],
        rides: null,
        travel: open,
      },
      {
        id: "ring",
        kind: "hinge",
        at: {
          part: "ring",
          align: { y: "max", z: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        carries: ["ring"],
        travel: open,
        rides: null,
      },
      {
        // The free end goes down.
        id: "flush",
        kind: "hinge",
        at: {
          ...lever(0, flush.stand),
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        carries: ["flush-stem", "flush-lever"],
        travel: flush.turn,
        rides: null,
      },
    ],
    rig: {
      couplings: [
        {
          // The lid lies on the ring at most, and a raised ring holds it up.
          type: "sum",
          id: "lidOverRing",
          terms: [
            { coordinate: { of: "lid" }, factor: 1 },
            { coordinate: { of: "ring" }, factor: 1 },
          ],
          range: { least: 0, most: open },
        },
      ],
    },
    sites: touching([
      sitting({
        id: "seat",
        at: { part: "ring", align: { y: "max", z: "max" } },
        width,
        depth: seatDepth,
      }),
      {
        id: "flushGrip",
        symmetry: "round",
        at: {
          part: "flush-lever",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: flush.thick,
        length: flush.length,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "stone",
    },
  };
}
type Dimension = SanitaryDimension;

type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Half of each of an oval's two diameters. */
function oval(width: Value, depth: Value) {
  return { x: scaled(0.5, width), z: scaled(0.5, depth) };
}

/** An oval section at one height. */
function section(y: Value, radius: ReturnType<typeof oval>) {
  return { y, radius, segments: 32 };
}
