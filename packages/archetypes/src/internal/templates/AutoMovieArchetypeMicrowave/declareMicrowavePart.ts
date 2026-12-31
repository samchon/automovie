import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeMicrowave } from "../../../templates/architecture/AutoMovieArchetypeMicrowave";
import { MICROWAVE_CONSTANTS } from "./MICROWAVE_CONSTANTS";
const { MICROWAVE_BANDS, MICROWAVE_BUILD, MICROWAVE_COLORS, MICROWAVE_UNITS } = MICROWAVE_CONSTANTS;

type Dimension = AutoMovieArchetypeMicrowave.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const CAB_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.04 });
const KEY_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.08 });

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function boxLeaf(w: M, h: M, d: M, material: string, color: string, share: number, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape: { type: "box", width: w, height: h, depth: d }, material, color, weight: { type: "allocated", share } },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/** Declare a countertop microwave with its back at `Z = 0`, cavity, hinged door and keypad. */
export function declareMicrowavePart(params: AutoMovieArchetypeMicrowave.IPartParams = {}): IAutoMoviePartAssembly {
  const b = MICROWAVE_BANDS;
  const mid = (band: { readonly minimum: number; readonly maximum: number }) => (band.minimum + band.maximum) / 2;
  const build = {
    ...MICROWAVE_BUILD,
    ...params.build,
    handle: { ...MICROWAVE_BUILD.handle, ...params.build?.handle },
    keys: { ...MICROWAVE_BUILD.keys, ...params.build?.keys },
  };
  const colors = { ...MICROWAVE_COLORS, ...params.colors };
  const specimen = params.sizes === "specimen";
  const { floor, side, door, gap, swing, handle, keys } = build;

  const width: M = params.width ?? (specimen ? { dimension: "width" } : mid(b.width));
  const height: M = params.height ?? (specimen ? { dimension: "height" } : mid(b.height));
  const depth: M = params.depth ?? (specimen ? { dimension: "depth" } : mid(b.depth));
  const cavityHeight: M = params.cavityHeight ?? (specimen ? { dimension: "cavityHeight" } : mid(b.cavityHeight));
  const cavityWidth: M = params.cavityWidth ?? (specimen ? { dimension: "cavityWidth" } : mid(b.cavityWidth));
  const cavityDepth: M = params.cavityDepth ?? (specimen ? { dimension: "cavityDepth" } : mid(b.cavityDepth));
  const mass: M = params.mass ?? (specimen ? { dimension: "mass" } : mid(b.mass));

  const west: M = mul([-0.5, width]);
  const east: M = mul([0.5, width]);
  const cavity: M = sum([west, side]);
  const panel: M = sum([cavity, cavityWidth]);
  const shell: M = diff(depth, door);
  const ceiling: M = sum([floor, cavityHeight]);
  const rear: M = diff(shell, cavityDepth);
  const doorW: M = diff(diff(panel, west), gap);
  const panelMidX: M = mul([0.5, sum([panel, east])]);
  const panelMidY: M = mul([0.5, height]);

  const insideSite = AutoMovieArchetypeContact.pad({
    width: cavityWidth,
    depth: cavityDepth,
    frame: place([sum([cavity, mul([0.5, cavityWidth])]), floor, diff(shell, mul([0.5, cavityDepth]))], [0, 1, 0], [1, 0, 0]),
  });
  const topSite = AutoMovieArchetypeContact.pad({
    width,
    depth,
    frame: place([0, height, mul([0.5, depth])], [0, 1, 0], [1, 0, 0]),
  });

  const handleZ: M = sum([door, handle.stand]);
  const doorGrip = AutoMovieArchetypeContact.grip({
    length: handle.length,
    radius: handle.radius,
    frame: place([diff(doorW, handle.inset), mul([0.5, height]), handleZ], [0, 0, 1], [0, 1, 0]),
  });
  const doorAssembly = AutoMovieArchetypePart.assemble({
    base: "mount",
    uses: {
      mount: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            hinge: { frame: place([0, 0, 0], [0, -1, 0], [1, 0, 0]), accepts: "base" },
            leaf: { frame: place([mul([0.5, doorW]), mul([0.5, height]), mul([0.5, door])]), accepts: "support" },
            handle: { frame: place([diff(doorW, handle.inset), mul([0.5, height]), handleZ]), accepts: "support" },
            doorGrip: { frame: doorGrip.frame, accepts: "support" },
          },
          { doorGrip },
        ),
      ),
      leaf: AutoMovieArchetypePart.use(boxLeaf(doorW, height, door, "glass", colors.door, 2, params.drawings?.["door-leaf"] ?? CAB_DRAWING)),
      handle: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { shape: { type: "cylinder", radius: handle.radius, height: handle.length }, material: "steel", color: colors.handle, weight: { type: "allocated", share: 0.2 } },
          ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        }),
      ),
    },
    joins: {
      leaf: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "leaf"), AutoMovieArchetypePart.ref("leaf", "origin")),
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "handle"), AutoMovieArchetypePart.ref("handle", "origin")),
    },
    ports: { hinge: AutoMovieArchetypePart.ref("mount", "hinge"), doorGrip: AutoMovieArchetypePart.ref("mount", "doorGrip") },
    sites: { doorGrip: AutoMovieArchetypePart.ref("mount", "doorGrip") },
  });

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    bottom: { frame: place([mul([0.5, sum([west, panel])]), mul([0.5, floor]), mul([0.5, shell])]), accepts: "support" },
    roof: { frame: place([mul([0.5, sum([west, panel])]), mul([0.5, sum([ceiling, height])]), mul([0.5, shell])]), accepts: "support" },
    side: { frame: place([mul([0.5, sum([west, cavity])]), mul([0.5, sum([floor, ceiling])]), mul([0.5, shell])]), accepts: "support" },
    back: { frame: place([mul([0.5, sum([cavity, panel])]), mul([0.5, sum([floor, ceiling])]), mul([0.5, rear])]), accepts: "support" },
    panel: { frame: place([panelMidX, panelMidY, mul([0.5, depth])]), accepts: "support" },
    door: { frame: place([west, 0, shell], [0, -1, 0], [1, 0, 0]), accepts: "support" },
    inside: { frame: insideSite.frame, accepts: "support" },
    top: { frame: topSite.frame, accepts: "support" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    bottom: AutoMovieArchetypePart.use(boxLeaf(diff(panel, west), floor, shell, "steel", colors.body, 2, CAB_DRAWING)),
    roof: AutoMovieArchetypePart.use(boxLeaf(diff(panel, west), diff(height, ceiling), shell, "steel", colors.body, 2, CAB_DRAWING)),
    side: AutoMovieArchetypePart.use(boxLeaf(side, cavityHeight, shell, "steel", colors.body, 1, CAB_DRAWING)),
    back: AutoMovieArchetypePart.use(boxLeaf(cavityWidth, cavityHeight, rear, "steel", colors.body, 1.5, CAB_DRAWING)),
    panel: AutoMovieArchetypePart.use(boxLeaf(diff(east, panel), height, depth, "steel", colors.body, 3, CAB_DRAWING)),
    door: AutoMovieArchetypePart.use(doorAssembly),
  };
  const joins: Record<string, IAutoMoviePartFixed | ReturnType<typeof AutoMovieArchetypePart.hinge> | ReturnType<typeof AutoMovieArchetypePart.slide>> = {
    bottom: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "bottom"), AutoMovieArchetypePart.ref("bottom", "origin")),
    roof: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "roof"), AutoMovieArchetypePart.ref("roof", "origin")),
    side: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "side"), AutoMovieArchetypePart.ref("side", "origin")),
    back: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "back"), AutoMovieArchetypePart.ref("back", "origin")),
    panel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "panel"), AutoMovieArchetypePart.ref("panel", "origin")),
    door: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "door"), AutoMovieArchetypePart.ref("door", "hinge"), [0, swing]),
  };
  const controls: Record<string, { readonly joint: string }> = { door: { joint: "door" } };
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("frame", "base"),
    inside: AutoMovieArchetypePart.ref("frame", "inside"),
    top: AutoMovieArchetypePart.ref("frame", "top"),
    doorGrip: AutoMovieArchetypePart.ref("door", "doorGrip"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    inside: AutoMovieArchetypePart.ref("frame", "inside"),
    top: AutoMovieArchetypePart.ref("frame", "top"),
    doorGrip: AutoMovieArchetypePart.ref("door", "doorGrip"),
  };

  for (let r = 0; r < keys.rows; r += 1) {
    for (let c = 0; c < keys.cols; c += 1) {
      const id = `key-${r + 1}-${c + 1}`;
      const kx: M = sum([panelMidX, (c - (keys.cols - 1) / 2) * keys.pitch]);
      const ky: M = sum([panelMidY, ((keys.rows - 1) / 2 - r) * keys.pitch]);
      const kz: M = sum([depth, keys.depth]);
      framePorts[id] = { frame: place([kx, ky, kz], [0, 0, -1], [1, 0, 0]), accepts: "support" };
      uses[id] = AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { shape: { type: "box", width: keys.size, height: keys.size, depth: keys.depth }, material: "abs", color: colors.key, weight: { type: "allocated", share: 0.01 } },
          ports: { press: { frame: place([0, 0, mul([0.5, keys.depth])], [0, 0, -1], [1, 0, 0]), accepts: "base" } },
          drawing: KEY_DRAWING,
        }),
      );
      joins[id] = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("frame", id), AutoMovieArchetypePart.ref(id, "press"), [0, keys.travel]);
      controls[id] = { joint: id };
    }
  }
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, { inside: insideSite, top: topSite }));

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ width, height, depth, cavityWidth, cavityHeight, cavityDepth, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "microwave",
      units: MICROWAVE_UNITS,
      ...(specimen ? {} : { bands: MICROWAVE_BANDS }),
      fixed: numeric,
      limits: {
        width: AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, null, "The specimen has a width.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
        height: AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, null, "The specimen has a height.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
        depth: AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, null, "The specimen has a depth.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
        cavityWidth: AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, "width", "The specimen has a cavityWidth.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
        cavityHeight: AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, "height", "The specimen has a cavityHeight.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
        cavityDepth: AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, "depth", "The specimen has a cavityDepth.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
        mass: AutoMovieArchetypeDraw.limitRange<Dimension>("kg", 0, null, "The specimen has a mass.", { open: "minimum", ...(specimen ? { required: true } : {}) }),
      },
    }),
    uses,
    joins,
    controls,
    ports,
    sites,
    totalKg: mass,
  });
}
