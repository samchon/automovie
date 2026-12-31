import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeSectionalDoor } from "../../../templates/architecture/AutoMovieArchetypeSectionalDoor";
import { SECTIONAL_DOOR_CONSTANTS } from "./SECTIONAL_DOOR_CONSTANTS";

const {
  SECTIONAL_DOOR_BUILD,
  SECTIONAL_DOOR_COLORS,
  SECTIONAL_DOOR_REFERENCE,
  SECTIONAL_DOOR_UNITS,
} = SECTIONAL_DOOR_CONSTANTS;

type Dimension = AutoMovieArchetypeSectionalDoor.DrawDimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const MOST_COPIES = 0xffff_ffff;
const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const PANEL_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.06 });
const HANDLE_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.08 });

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

/** Pure two-layer declaration of a multi-panel sectional door on curved overhead tracks. */
export function declareSectionalDoorPart(
  params: AutoMovieArchetypeSectionalDoor.IPartParams = {},
): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypeSectionalDoor.IBuild = {
    ...SECTIONAL_DOOR_BUILD,
    ...params.build,
    handle: { ...SECTIONAL_DOOR_BUILD.handle, ...params.build?.handle },
  };
  const colors = { ...SECTIONAL_DOOR_COLORS, ...params.colors };
  const { radius, track, side, handle } = build;
  const handleTop = sum<never>([handle.above, mul<never>([0.5, handle.height])]);

  const stated: Readonly<Partial<Record<Dimension, M>>> = {
    panels: build.panels,
    width: params.width ?? SECTIONAL_DOOR_REFERENCE.width,
    height: params.height ?? SECTIONAL_DOOR_REFERENCE.height,
    thickness: params.thickness ?? SECTIONAL_DOOR_REFERENCE.thickness,
    mass: params.mass ?? SECTIONAL_DOOR_REFERENCE.mass,
  };
  const bindings: Record<string, M> = {};
  for (const [k, v] of Object.entries(stated)) {
    if (v !== undefined) bindings[k] = v;
  }

  const width: M = { dimension: "width" };
  const height: M = { dimension: "height" };
  const thickness: M = { dimension: "thickness" };
  const mass: M = { dimension: "mass" };
  const panels: M = { dimension: "panels" };

  const panelH: M = AutoMovieArchetypeMeasure.ratio(height, panels);
  const halfW: M = mul([0.5, width]);
  const halfT: M = mul([0.5, thickness]);
  const halfTrack: M = mul([0.5, track]);
  const innerR: M = diff(radius, halfTrack);
  const outerR: M = sum([radius, halfTrack]);
  const near: M = diff(thickness, halfTrack);
  const far: M = sum([thickness, halfTrack]);
  const middle: M = sum([thickness, radius]);
  const end: M = sum([middle, height]);
  const bend = (size: M, from: number, to: number) => ({
    center: { x: middle, y: height },
    radii: { x: size, y: size },
    from,
    to,
  });
  const trackShape: Shape = {
    type: "extrusion",
    outer: [
      { x: near, y: 0 },
      { x: far, y: 0 },
      bend(innerR, 180, 90),
      { x: end, y: sum([height, innerR]) },
      { x: end, y: sum([height, outerR]) },
      bend(outerR, 90, 180),
    ],
    depth: track,
  };
  const trackX: M = sum([halfW, side, halfTrack]);
  const halfPanel: M = mul([0.5, panelH]);
  const outer: M = mul([-1, thickness]);

  const course = {
    shape: {
      type: "path",
      link: panelH,
      sharedEnds: true,
      pieces: [
        { length: diff(height, halfPanel) },
        { radius, turn: 90 },
        { length: height },
      ],
    },
    travels: { by: "lift", step: "distance" },
  } as const;

  const panelSite = AutoMovieArchetypeContact.pad({
    width,
    depth: panelH,
    frame: place([outer, 0, 0], [-1, 0, 0], [0, -1, 0]),
  });
  const panelPart = AutoMovieArchetypePart.assemble({
    base: "sheet",
    uses: {
      sheet: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: place([0, 0, 0]), accepts: "both" },
            "solid/face": { frame: place([mul([-1, halfT]), 0, 0]), accepts: "support" },
            panel: { frame: panelSite.frame, accepts: "support" },
          },
          { panel: panelSite },
        ),
      ),
      "sheet/face": AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: {
            shape: { type: "box", width: thickness, height: width, depth: diff(panelH, build.joint) },
            material: "steel",
            color: colors.panel,
            roughness: 0.45,
            weight: { type: "allocated", share: 1 },
          },
          ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
          drawing: PANEL_DRAWING,
        }),
      ),
    },
    joins: {
      "sheet/face": AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("sheet", "solid/face"),
        AutoMovieArchetypePart.ref("sheet/face", "origin"),
      ),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("sheet", "base"),
      panel: AutoMovieArchetypePart.ref("sheet", "panel"),
    },
    sites: { panel: AutoMovieArchetypePart.ref("sheet", "panel") },
  });

  const gripAt: P = [diff(outer, mul([0.5, handle.depth])), 0, diff(handle.above, halfPanel)];
  const gripSite = AutoMovieArchetypeContact.grip({
    length: handle.width,
    radius: mul([0.5, handle.height]),
    frame: place(gripAt, [-1, 0, 0], [0, -1, 0]),
  });
  const pullPart = AutoMovieArchetypePart.assemble({
    base: "pull",
    uses: {
      pull: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: place([0, 0, 0]), accepts: "both" },
            "solid/handle": { frame: place(gripAt, [0, 0, 1], [0, -1, 0]), accepts: "support" },
            grip: { frame: gripSite.frame, accepts: "support" },
          },
          { grip: gripSite },
        ),
      ),
      "pull/handle": AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: {
            shape: { type: "box", width: handle.width, height: handle.height, depth: handle.depth },
            material: "steel",
            color: colors.handle,
            roughness: 0.45,
            weight: { type: "allocated", share: 0.1 },
          },
          ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
          drawing: HANDLE_DRAWING,
        }),
      ),
    },
    joins: {
      "pull/handle": AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("pull", "solid/handle"),
        AutoMovieArchetypePart.ref("pull/handle", "origin"),
      ),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("pull", "base"),
      grip: AutoMovieArchetypePart.ref("pull", "grip"),
    },
    sites: { grip: AutoMovieArchetypePart.ref("pull", "grip") },
  });

  const copies = {
    panel: { use: "panels", name: "panel", each: "copy" },
    grip: { use: "handle", name: "grip", each: "copy" },
  } as const;
  const door = AutoMovieArchetypePart.assemble({
    base: "origin",
    uses: {
      origin: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ base: { frame: place([0, 0, mul([-1, halfPanel])]), accepts: "base" } })),
      panels: AutoMovieArchetypePart.use(panelPart, { course: { ...course, count: panels, least: 0 } }),
      handle: AutoMovieArchetypePart.use(pullPart, { course: { ...course, count: 1 } }),
    },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("origin", "base"), ...copies },
    sites: copies,
    controls: { lift: { channel: "lift" } },
    rig: {
      channels: [{ id: "lift", unit: "m", range: { least: 0, most: diff(height, handleTop) }, rest: 0 }],
    },
  });

  const enabled = { operator: ">", left: panels, right: 0 } as const;
  const contacts = {
    panel: { use: "door", name: "panel", each: "copy", enabled },
    grip: { use: "door", name: "grip", each: "copy", enabled },
  } as const;
  const passageSite = AutoMovieArchetypeContact.opening({
    width,
    height,
    depth: thickness,
    frame: place([0, 0, 0]),
  });

  const trackLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: trackShape,
      material: "steel",
      color: colors.track,
      roughness: 0.45,
      weight: { type: "allocated", share: 0.4 },
    },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
  });

  const inner = AutoMovieArchetypePart.assemble({
    base: "tracks",
    totalKg: mass,
    uses: {
      tracks: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: place([0, 0, 0]), accepts: "both" },
            mount: { frame: place([0, 0, 0]), accepts: "base" },
            "solid/track-left": { frame: place([trackX, 0, 0], [0, 1, 0], [0, 0, -1]), accepts: "support" },
            "solid/track-right": { frame: place([mul([-1, trackX]), 0, 0], [0, 1, 0], [0, 0, -1]), accepts: "support" },
            "mount/door": { frame: place([0, 0, outer], [-1, 0, 0], [0, 0, -1]), accepts: "support" },
            passage: { frame: passageSite.frame, accepts: "support" },
          },
          { passage: passageSite },
        ),
      ),
      "tracks/track-left": AutoMovieArchetypePart.use(trackLeaf),
      "tracks/track-right": AutoMovieArchetypePart.use(trackLeaf),
      door: AutoMovieArchetypePart.use(door, { enabled }),
    },
    joins: {
      "tracks/track-left": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("tracks", "solid/track-left"), AutoMovieArchetypePart.ref("tracks/track-left", "origin")),
      "tracks/track-right": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("tracks", "solid/track-right"), AutoMovieArchetypePart.ref("tracks/track-right", "origin")),
      door: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("tracks", "mount/door"), AutoMovieArchetypePart.ref("door", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("tracks", "base"),
      mount: AutoMovieArchetypePart.ref("tracks", "mount"),
      passage: AutoMovieArchetypePart.ref("tracks", "passage"),
      ...contacts,
    },
    sites: {
      passage: AutoMovieArchetypePart.ref("tracks", "passage"),
      ...contacts,
    },
    controls: { lift: { ...AutoMovieArchetypePart.ref("door", "lift"), enabled } },
  });

  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(inner, {
        draw: {
          family: "sectionalDoor",
          units: { ...SECTIONAL_DOOR_UNITS, panels: "" },
          limits: {
            width: AutoMovieArchetypeDraw.limitPositive("m", "The door closes an opening."),
            height: AutoMovieArchetypeDraw.limitPositive("m", "The door closes an opening."),
            thickness: AutoMovieArchetypeDraw.limitPositive("m", "A panel is solid."),
            mass: AutoMovieArchetypeDraw.limitPositive("kg", "Weigh the panels and their tracks."),
            panels: AutoMovieArchetypeDraw.limitCount<Dimension>(1, "Panels close the opening.", MOST_COPIES),
          },
          constraints: [
            {
              terms: { height: 1, panels: mul<never>([-1, handleTop]) },
              minimum: 0,
              reason: "The handle stands on the lowest panel.",
            },
          ],
          unseeded: "midpoint",
        },
        bindings,
      }),
    },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("drawn", "base"),
      mount: AutoMovieArchetypePart.ref("drawn", "mount"),
      passage: AutoMovieArchetypePart.ref("drawn", "passage"),
      panel: { use: "drawn", name: "panel", each: "copy" },
      grip: { use: "drawn", name: "grip", each: "copy" },
    },
    sites: {
      passage: AutoMovieArchetypePart.ref("drawn", "passage"),
      panel: { use: "drawn", name: "panel", each: "copy" },
      grip: { use: "drawn", name: "grip", each: "copy" },
    },
    controls: { lift: AutoMovieArchetypePart.ref("drawn", "lift") },
  });
}
