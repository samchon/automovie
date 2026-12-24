import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import type { AutoMovieArchetypeToilet } from "../../models/architecture/interior/AutoMovieArchetypeToilet";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { SANITARY_COLORS } from "./SANITARY_COLORS";
import { SANITARY_CONSTRUCTION_LIFT as LIFT } from "./SANITARY_CONSTRUCTION_LIFT";
import { drawSanitary } from "./drawSanitary";
import { sitting } from "../contact-surfaces/sitting";

/** A wall-backed toilet with a hollow bowl, a seat ring to lift and a lid to lower. */
export function createToiletArchetype(
  params: AutoMovieArchetypeToilet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeToilet.Affordance, Dimension> {
  const colors = { ...SANITARY_COLORS, ...params.colors };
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
    relations: [{ type: "apart", things: ["lid"], from: ["tank"] }],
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
        // Upright: its underside to the front, its front edge up.
        parent: {
          part: "ring",
          align: { y: "max", z: "min" },
          turn: { x: -90 },
        },
        child: { part: "lid", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "rear", align: { y: "max", z: "min" } },
        child: { part: "tank", align: { y: "min", z: "min" } },
      },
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
        travel: LIFT,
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
        travel: LIFT,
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
          range: { least: 0, most: LIFT },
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
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "stone",
    },
  };
}
type Dimension = AutoMovieArchetypeSanitary.Dimension;

type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Half of each of an oval's two diameters. */
function oval(width: Value, depth: Value) {
  return { x: scaled(0.5, width), z: scaled(0.5, depth) };
}

/** An oval section at one height. */
function section(y: Value, radius: ReturnType<typeof oval>) {
  return { y, radius, segments: 32 };
}
