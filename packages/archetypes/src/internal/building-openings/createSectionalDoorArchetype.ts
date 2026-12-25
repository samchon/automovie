import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSectionalDoor } from "../../models/architecture/building/AutoMovieArchetypeSectionalDoor";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SECTIONAL_DOOR_BUILD } from "./SECTIONAL_DOOR_BUILD";
import { SECTIONAL_DOOR_COLORS } from "./SECTIONAL_DOOR_COLORS";
import { SECTIONAL_DOOR_UNITS } from "./SECTIONAL_DOOR_UNITS";

type Dimension = AutoMovieArchetypeSectionalDoor.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/**
 * Level panels, each hinged to the next along their inner edges, which run up two
 * tracks, round a bend over the opening and back under the ceiling.
 *
 * Both edges of a panel lie on the track, so the panels fold in the bend and stay
 * straight before and after it.
 */
export function createSectionalDoorArchetype(
  params: AutoMovieArchetypeSectionalDoor.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSectionalDoor.Affordance, Dimension> {
  const { location, id, build: made, colors: chosen, ...fixed } = params;
  const build = { ...SECTIONAL_DOOR_BUILD, ...made };
  const colors = { ...SECTIONAL_DOOR_COLORS, ...chosen };
  const { panels, radius, track, side, handle } = build;
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const thickness = quantity<Dimension>("thickness");
  const panel: Value = scaled(1 / panels, height);
  const half: Value = scaled(0.5, panel);
  // The door is up when its handle reaches the opening's head.
  const lowest: number = handle.above + handle.height / 2;
  // Up the inner face of the shut door: `+Z` of the run goes up, `+X` inward.
  const run = {
    at: {
      part: null,
      offset: { y: half, z: scaled(-1, thickness) },
      facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
    },
    course: {
      type: "path",
      link: panel,
      pieces: [
        { length: difference(height, half) },
        { radius, turn: 90 },
        { length: height },
      ],
    },
    spacing: panel,
  } as const;
  const outward = {
    out: { x: -1, y: 0, z: 0 },
    along: { x: 0, y: -1, z: 0 },
  } as const;
  // The tracks' side view: `x` runs inward from the shut door's outer face.
  const near: Value = difference(thickness, track / 2);
  const far: Value = sum(thickness, track / 2);
  const middle: Value = sum(thickness, radius);
  const end: Value = sum(middle, height);
  const bend = (size: number, from: number, to: number) => ({
    center: { x: middle, y: height },
    radii: { x: size, y: size },
    from,
    to,
  });
  const tracks = [
    { name: "left", sign: 1 },
    { name: "right", sign: -1 },
  ] as const;
  return {
    type: "model",
    location,
    id: id ?? "sectionalDoor",
    name: "sectional door",
    draw: {
      family: "sectionalDoor",
      units: SECTIONAL_DOOR_UNITS,
      seed,
      fixed,
      limits: authoredLimits(SECTIONAL_DOOR_UNITS, {
        width: "The door closes an opening.",
        height: "The door closes an opening.",
        thickness: "A panel is solid.",
        mass: "Weigh the panels and their tracks.",
      }),
      constraints: [
        {
          terms: { height: 1 / panels },
          minimum: lowest,
          reason: "The handle stands on the lowest panel.",
        },
      ],
    },
    parts: [
      {
        id: "panel",
        color: colors.panel,
        shape: {
          type: "box",
          width: thickness,
          height: width,
          depth: difference(panel, build.joint),
        },
      },
      {
        id: "handle",
        color: colors.handle,
        shape: {
          type: "box",
          width: handle.depth,
          height: handle.width,
          depth: handle.height,
        },
      },
      ...tracks.map(({ name }) => ({
        id: `track-${name}`,
        color: colors.track,
        shape: {
          type: "extrusion" as const,
          outer: [
            { x: near, y: 0 },
            { x: far, y: 0 },
            bend(radius - track / 2, 180, 90),
            { x: end, y: sum(height, radius - track / 2) },
            { x: end, y: sum(height, radius + track / 2) },
            bend(radius + track / 2, 90, 180),
          ],
          depth: track,
        },
      })),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "panel", align: { x: "max" } },
      },
      {
        parent: {
          part: null,
          offset: {
            x: scaled(-1, thickness),
            z: difference(handle.above, half),
          },
        },
        child: { part: "handle", align: { x: "max" } },
      },
      ...tracks.map(({ name, sign }) => ({
        parent: {
          part: null,
          offset: {
            x: scaled(sign, sum(scaled(0.5, width), side + track / 2)),
          },
          turn: { y: 90 },
        },
        child: { part: `track-${name}` },
      })),
    ],
    repeats: [
      {
        ...run,
        parts: ["panel"],
        count: panels,
        travels: { id: "panel", by: { of: "lift" }, step: panel },
        sites: touching([
          {
            id: "panel",
            at: { part: "panel", align: { x: "min" }, facing: outward },
            width,
            depth: panel,
          },
        ]),
      },
      // The handle goes with the lowest panel.
      {
        ...run,
        parts: ["handle"],
        count: 1,
        travels: { id: "handle", by: { of: "lift" }, step: panel },
        sites: touching([
          {
            id: "handle",
            symmetry: "none",
            at: { part: "handle", facing: outward },
            aperture: handle.height,
            length: handle.width,
          },
        ]),
      },
    ],
    sites: touching([{ id: "passage", at: { part: null }, width, height }]),
    rig: {
      channels: [
        {
          id: "lift",
          unit: "m",
          range: { least: 0, most: difference(height, lowest) },
          rest: 0,
        },
      ],
    },
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
