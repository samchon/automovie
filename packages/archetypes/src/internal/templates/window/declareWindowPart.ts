import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeWindow } from "../../../templates/architecture/AutoMovieArchetypeWindow";
import { WINDOW_CONSTANTS } from "./WINDOW_CONSTANTS";

const { WINDOW_BANDS, WINDOW_BUILD, WINDOW_COLORS, WINDOW_SASHES, WINDOW_UNITS } = WINDOW_CONSTANTS;

type Dimension = AutoMovieArchetypeWindow.DrawDimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const SHARDS = "shards";
const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const FRAME_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.08 });
const HANDLE_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[0.86, 0], [0.96, 0.03], [1, 0.08], [1, 0.92], [0.96, 0.97], [0.86, 1]],
});

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

/** Pure two-layer declaration of a casement, hung or sliding window. */
export function declareWindowPart(
  params: AutoMovieArchetypeWindow.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeWindow.Kind = params.kind ?? "casement";
  const build: AutoMovieArchetypeWindow.IBuild = {
    ...WINDOW_BUILD,
    ...params.build,
    handle: { ...WINDOW_BUILD.handle, ...params.build?.handle },
  };
  const colors = { ...WINDOW_COLORS, ...params.colors };
  const { rail, depth, pane, wall, frame, handle } = build;
  const shared = WINDOW_SASHES[kind];
  const paired = shared !== null;
  const rises = shared === "height";
  const walled = params.sillHeight !== undefined;
  const breaks = params.fractureEnergy !== undefined;

  const stated: Readonly<Partial<Record<Dimension, M>>> = {
    width: params.width ?? 0.9,
    height: params.height ?? 1.05,
    mass: params.mass ?? 40,
    sillHeight: params.sillHeight,
    handleHeight: params.handleHeight,
    travel: params.travel ?? (paired ? (rises ? 0.4 : 0.25) : undefined),
    swing: params.swing ?? (paired ? undefined : 90),
  };
  const bindings: Record<string, M> = {};
  for (const [k, v] of Object.entries(stated)) {
    if (v !== undefined) bindings[k] = v;
  }

  const width: M = { dimension: "width" };
  const height: M = { dimension: "height" };
  const mass: M = { dimension: "mass" };
  const sillY: M = walled ? { dimension: "sillHeight" } : 0;
  const halfW: M = mul([0.5, width]);
  const headY: M = sum([sillY, height]);
  const jambH: M = sum([height, frame]);
  const sashW: M = shared === "width" ? sum([halfW, mul([0.5, rail])]) : width;
  const sashH: M = shared === "height" ? sum([mul([0.5, height]), mul([0.5, rail])]) : height;
  const trackZ: M = paired ? mul([0.5, depth]) : 0;

  interface ISolidSpec {
    readonly shape: Shape;
    readonly at: P;
    readonly turn?: readonly [P, P];
    readonly material: string;
    readonly color: string;
    readonly roughness: number;
    readonly opacity?: number;
    readonly share: number;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  const makeSash = (prefix: string, glassId: string, minX: M, minY: M, z: M): Record<string, ISolidSpec> => {
    const clearW: M = diff(sashW, mul([2, rail]));
    const clearH: M = diff(sashH, mul([2, rail]));
    const cx: M = sum([minX, mul([0.5, sashW])]);
    const cy: M = sum([minY, mul([0.5, sashH])]);
    return {
      [`${prefix}-left`]: { shape: { type: "box", width: rail, height: sashH, depth }, at: [sum([minX, mul([0.5, rail])]), cy, z], material: "wood", color: colors.frame, roughness: 0.7, share: 0.4, drawing: FRAME_DRAWING },
      [`${prefix}-right`]: { shape: { type: "box", width: rail, height: sashH, depth }, at: [diff(sum([minX, sashW]), mul([0.5, rail])), cy, z], material: "wood", color: colors.frame, roughness: 0.7, share: 0.4, drawing: FRAME_DRAWING },
      [`${prefix}-bottom`]: { shape: { type: "box", width: clearW, height: rail, depth }, at: [cx, sum([minY, mul([0.5, rail])]), z], material: "wood", color: colors.frame, roughness: 0.7, share: 0.4, drawing: FRAME_DRAWING },
      [`${prefix}-top`]: { shape: { type: "box", width: clearW, height: rail, depth }, at: [cx, diff(sum([minY, sashH]), mul([0.5, rail])), z], material: "wood", color: colors.frame, roughness: 0.7, share: 0.4, drawing: FRAME_DRAWING },
      [glassId]: { shape: { type: "box", width: clearW, height: clearH, depth: pane }, at: [cx, cy, z], material: "glass", color: colors.glass, roughness: 0.05, opacity: 0.3, share: 0.8 },
    };
  };

  const frameSolids: Record<string, ISolidSpec> = {
    ...(walled
      ? {
          wall: { shape: { type: "box", width: sum([width, mul([2, frame])]), height: sillY, depth: wall }, at: [0, mul([0.5, sillY]), 0], material: "wood", color: colors.frame, roughness: 0.7, share: 2, drawing: FRAME_DRAWING },
        }
      : {}),
    "jamb-left": { shape: { type: "box", width: frame, height: jambH, depth: wall }, at: [sum([halfW, mul([0.5, frame])]), sum([sillY, mul([0.5, jambH])]), 0], material: "wood", color: colors.frame, roughness: 0.7, share: 0.8, drawing: FRAME_DRAWING },
    "jamb-right": { shape: { type: "box", width: frame, height: jambH, depth: wall }, at: [mul([-1, sum([halfW, mul([0.5, frame])])]), sum([sillY, mul([0.5, jambH])]), 0], material: "wood", color: colors.frame, roughness: 0.7, share: 0.8, drawing: FRAME_DRAWING },
    head: { shape: { type: "box", width, height: frame, depth: wall }, at: [0, sum([headY, mul([0.5, frame])]), 0], material: "wood", color: colors.frame, roughness: 0.7, share: 0.8, drawing: FRAME_DRAWING },
    ...(paired ? makeSash("fixed-sash", "fixed-pane", mul([-1, halfW]), diff(headY, sashH), mul([-1, trackZ])) : {}),
  };

  const movingMinX: M = diff(halfW, sashW);
  const handleX: M = rises ? 0 : paired ? diff(halfW, handle.inset) : sum([mul([-1, halfW]), handle.inset]);
  const handleY: M = rises ? sum([sillY, handle.rise]) : { dimension: "handleHeight" };
  const handleZ: M = sum([trackZ, mul([0.5, depth]), handle.stand]);
  const mountZ: M = sum([trackZ, mul([0.5, depth]), mul([0.5, handle.stand])]);

  const sashSolids: Record<string, ISolidSpec> = {
    ...makeSash("sash", "pane", movingMinX, sillY, trackZ),
    handle: { shape: { type: "cylinder", radius: handle.radius, height: handle.length }, at: [handleX, handleY, handleZ], turn: [[1, 0, 0], [0, 1, 0]], material: "steel", color: colors.handle, roughness: 0.45, share: 0.1, drawing: HANDLE_DRAWING },
    "handle-mount-right": { shape: { type: "cylinder", radius: handle.mount, height: handle.stand }, at: [sum([handleX, diff(handle.radius, mul([0.5, handle.length]))]), handleY, mountZ], turn: [[0, 0, 1], [1, 0, 0]], material: "steel", color: colors.handle, roughness: 0.45, share: 0.05, drawing: HANDLE_DRAWING },
    "handle-mount-left": { shape: { type: "cylinder", radius: handle.mount, height: handle.stand }, at: [sum([handleX, diff(mul([0.5, handle.length]), handle.radius)]), handleY, mountZ], turn: [[0, 0, 1], [1, 0, 0]], material: "steel", color: colors.handle, roughness: 0.45, share: 0.05, drawing: HANDLE_DRAWING },
  };

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const sillSite = AutoMovieArchetypeContact.edge({ length: width, frame: place([0, sillY, mul([0.5, wall])], [0, 1, 0], [1, 0, 0]) });
  const apertureSite = AutoMovieArchetypeContact.opening({ width, height, depth: wall, frame: place([0, sillY, 0], [0, 1, 0], [-1, 0, 0]) });
  const gripSite = AutoMovieArchetypeContact.grip({ length: handle.length, radius: handle.radius, frame: place([handleX, handleY, handleZ], [0, 0, 1], [1, 0, 0]) });

  const jointAt = !paired
    ? place([halfW, sum([sillY, mul([0.5, sashH])]), trackZ], [0, -1, 0], [-1, 0, 0])
    : place([handleX, handleY, handleZ], rises ? [0, 1, 0] : [-1, 0, 0], [0, 0, 1]);

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    mount: { frame: place([0, 0, 0]), accepts: "base" },
    sillEdge: { frame: sillSite.frame, accepts: "support" },
    aperture: { frame: apertureSite.frame, accepts: "support" },
    sashMount: { frame: jointAt, accepts: "support" },
  };
  const sashPorts: Record<string, IAutoMoviePartPort> = {
    root: { frame: jointAt, accepts: "base" },
    grip: { frame: gripSite.frame, accepts: "support" },
  };

  const mountSolids = (owner: string, ports: Record<string, IAutoMoviePartPort>, specs: Record<string, ISolidSpec>): void => {
    for (const [k, spec] of Object.entries(specs)) {
      const id = `${owner}/${k}`;
      ports[`solid/${k}`] = { frame: spec.turn ? place(spec.at, spec.turn[0], spec.turn[1]) : place(spec.at), accepts: "support" };
      uses[id] = AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: {
            shape: spec.shape,
            material: spec.material,
            color: spec.color,
            roughness: spec.roughness,
            ...(spec.opacity === undefined ? {} : { opacity: spec.opacity }),
            weight: { type: "allocated", share: spec.share },
          },
          ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
          ...(spec.drawing === undefined ? {} : { drawing: spec.drawing }),
        }),
      );
      joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `solid/${k}`), AutoMovieArchetypePart.ref(id, "origin"));
    }
  };
  mountSolids("frame", framePorts, frameSolids);
  mountSolids("sash", sashPorts, sashSolids);
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, { sillEdge: sillSite, aperture: apertureSite }));
  uses.sash = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(sashPorts, { grip: gripSite }));
  joins.sash = !paired
    ? AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "sashMount"), AutoMovieArchetypePart.ref("sash", "root"), [0, { dimension: "swing" }])
    : AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("frame", "sashMount"), AutoMovieArchetypePart.ref("sash", "root"), [0, { dimension: "travel" }]);

  const inner = AutoMovieArchetypePart.assemble({
    base: "frame",
    totalKg: mass,
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      mount: AutoMovieArchetypePart.ref("frame", "mount"),
      sillEdge: AutoMovieArchetypePart.ref("frame", "sillEdge"),
      aperture: AutoMovieArchetypePart.ref("frame", "aperture"),
      grip: AutoMovieArchetypePart.ref("sash", "grip"),
    },
    sites: {
      sillEdge: AutoMovieArchetypePart.ref("frame", "sillEdge"),
      aperture: AutoMovieArchetypePart.ref("frame", "aperture"),
      grip: AutoMovieArchetypePart.ref("sash", "grip"),
    },
    controls: { sash: { joint: "sash" } },
    ...(breaks ? { fragments: [{ id: SHARDS, uses: ["sash/pane"] }] } : {}),
  });

  const constraints: readonly IAutoMovieModelConstraint<Dimension>[] = rises
    ? []
    : [
        { terms: { handleHeight: 1, ...(walled ? { sillHeight: -1 } : {}) }, minimum: handle.radius, reason: "The handle stands above the sill." },
        { terms: { handleHeight: -1, height: 1, ...(walled ? { sillHeight: 1 } : {}) }, minimum: handle.radius, reason: "The handle stands below the sash's top." },
      ];

  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(inner, {
        draw: {
          family: "window",
          units: { ...WINDOW_UNITS, stilesWidth: "m", railsHeight: "m" },
          ...(walled ? { bands: WINDOW_BANDS[kind] } : {}),
          constraints,
          limits: {
            width: { minimum: "stilesWidth", maximum: null, open: "minimum", unit: "m", source: "Opening width must exceed the sashes' stiles." },
            height: { minimum: "railsHeight", maximum: null, open: "minimum", unit: "m", source: "Opening height must exceed the sashes' rails." },
            mass: { minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "A positive window mass." },
            ...(walled ? { sillHeight: { minimum: 0, maximum: null, open: "minimum", unit: "m", source: "A positive sill height above the floor." } } : {}),
            ...(paired
              ? { travel: { minimum: 0, maximum: rises ? "height" : "width", open: "minimum", unit: "m", source: "Positive sash travel within the opening." } }
              : { swing: { minimum: 0, maximum: 180, open: "minimum", unit: "degrees", source: "Positive outward casement swing angle." } }),
          },
          laws: {
            stilesWidth: mul([shared === "width" ? 3 : 2, rail]),
            railsHeight: mul([shared === "height" ? 3 : 2, rail]),
            ...(walled || rises ? {} : { handleHeight: { operator: "*", left: 0.5, right: { dimension: "height" } } }),
          },
          unseeded: "midpoint",
        },
        bindings,
      }),
    },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("drawn", "base"),
      mount: AutoMovieArchetypePart.ref("drawn", "mount"),
      sillEdge: AutoMovieArchetypePart.ref("drawn", "sillEdge"),
      aperture: AutoMovieArchetypePart.ref("drawn", "aperture"),
      grip: AutoMovieArchetypePart.ref("drawn", "grip"),
    },
    sites: {
      sillEdge: AutoMovieArchetypePart.ref("drawn", "sillEdge"),
      aperture: AutoMovieArchetypePart.ref("drawn", "aperture"),
      grip: AutoMovieArchetypePart.ref("drawn", "grip"),
    },
    controls: { sash: AutoMovieArchetypePart.ref("drawn", "sash") },
    ...(breaks
      ? {
          flight: { outcome: { fracture: params.fractureEnergy! } },
          fragments: [{ id: SHARDS, uses: [{ use: "drawn", fragment: SHARDS }] }],
        }
      : {}),
  });
}
