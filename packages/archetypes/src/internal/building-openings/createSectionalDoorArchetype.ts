import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSectionalDoor } from "../../models/architecture/building/AutoMovieArchetypeSectionalDoor";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SECTIONAL_DOOR_BUILD } from "./SECTIONAL_DOOR_BUILD";
import { SECTIONAL_DOOR_COLORS } from "./SECTIONAL_DOOR_COLORS";
import { sectionalDoorDraw } from "./sectionalDoorDraw";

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
  const count = quantity<Dimension>("panels");
  const enabled = { operator: ">", left: count, right: 0 } as const;
  const panel = { operator: "/", left: height, right: count } as const;
  const half: Value = scaled(0.5, panel);
  // The door is up when its handle reaches the opening's head.
  const { draw, handleTop } = sectionalDoorDraw(handle);
  // Up the inner face of the shut door: `+Z` of the run goes up, `+X` inward.
  const run = {
    enabled,
    at: {
      part: null,
      offset: { y: half, z: scaled(-1, thickness) },
      facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
    },
    course: {
      type: "path",
      link: panel,
      sharedEnds: true,
      pieces: [
        { length: difference(height, half) },
        { radius, turn: 90 },
        { length: height },
      ],
    },
  } as const;
  const outward = {
    out: { x: -1, y: 0, z: 0 },
    along: { x: 0, y: -1, z: 0 },
  } as const;
  // The tracks' side view: `x` runs inward from the shut door's outer face.
  const halfTrack = scaled<Dimension>(0.5, track);
  const inner = difference<Dimension>(radius, halfTrack);
  const outer = sum<Dimension>(radius, halfTrack);
  const near: Value = difference(thickness, halfTrack);
  const far: Value = sum(thickness, halfTrack);
  const middle: Value = sum(thickness, radius);
  const end: Value = sum(middle, height);
  const bend = (size: Value, from: number, to: number) => ({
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
      ...draw,
      seed,
      fixed: { ...fixed, panels },
    },
    parts: [
      {
        id: "panel",
        enabled,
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
        enabled,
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
            bend(inner, 180, 90),
            { x: end, y: sum(height, inner) },
            { x: end, y: sum(height, outer) },
            bend(outer, 90, 180),
          ],
          depth: track,
        },
      })),
    ],
    connections: [
      {
        enabled,
        parent: { part: null },
        child: { part: "panel", align: { x: "max" } },
      },
      {
        enabled,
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
            x: scaled(sign, sum(scaled(0.5, width), sum<Dimension>(side, halfTrack))),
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
        count,
        travels: { id: "panel", by: { of: "lift" }, step: "distance" },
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
        travels: { id: "handle", by: { of: "lift" }, step: "distance" },
        sites: touching([
          {
            id: "grip",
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
      enabled,
      channels: [
        {
          id: "lift",
          unit: "m",
          range: { least: 0, most: difference(height, handleTop) },
          rest: 0,
        },
      ],
    },
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
type Dimension = AutoMovieArchetypeSectionalDoor.DrawDimension;

type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
