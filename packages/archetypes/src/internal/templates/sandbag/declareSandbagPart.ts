import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeSandbag } from "../../../templates/architecture/AutoMovieArchetypeSandbag";
import { SANDBAG_CONSTANTS } from "./SANDBAG_CONSTANTS";
const { SANDBAG_BANDS, SANDBAG_REFERENCE, SANDBAG_UNITS } = SANDBAG_CONSTANTS;

type Dimension = AutoMovieArchetypeSandbag.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Turn = { readonly out: P; readonly along?: P };
type Point = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>;

const BAG_COLOR = "#b8a47a";
const EDGE_SHARE = 0.3;
const STACK_BAGS = 3;
const STACK_HEIGHT = AutoMovieArchetypeUnits.FOOT;
const STACK_WIDTH = 2.5 * AutoMovieArchetypeUnits.FOOT;

function place(at: P, turn?: Turn): IAutoMoviePartPort["frame"] {
  return turn === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, turn.out, turn.along);
}

function chamferedXy(halfW: M, halfH: M, chamfer: M): readonly Point[] {
  const mul = AutoMovieArchetypeMeasure.product;
  const diff = AutoMovieArchetypeMeasure.difference;
  const innerW = diff(halfW, chamfer);
  const innerH = diff(halfH, chamfer);
  const neg = (v: M): M => mul([-1, v]);
  return [
    { x: neg(innerW), y: neg(halfH), z: 0 },
    { x: innerW, y: neg(halfH), z: 0 },
    { x: halfW, y: neg(innerH), z: 0 },
    { x: halfW, y: innerH, z: 0 },
    { x: innerW, y: halfH, z: 0 },
    { x: neg(innerW), y: halfH, z: 0 },
    { x: neg(halfW), y: innerH, z: 0 },
    { x: neg(halfW), y: neg(innerH), z: 0 },
  ];
}

/** A filled laid sandbag with top, edge and end sites. */
export function declareSandbagPart(
  input: AutoMovieArchetypeSandbag.IPartParams = {},
): IAutoMoviePartAssembly {
  const mul = AutoMovieArchetypeMeasure.product;
  const diff = AutoMovieArchetypeMeasure.difference;
  const length: M = input.length ?? AutoMovieArchetypeUnits.FOOT;
  const height: M = input.height ?? AutoMovieArchetypeMeasure.ratio(STACK_HEIGHT, STACK_BAGS);
  const width: M = input.width ?? AutoMovieArchetypeMeasure.ratio(STACK_WIDTH, STACK_BAGS);
  const edge: M = input.edge ?? mul([EDGE_SHARE, height]);
  const massKg: M = input.mass ?? SANDBAG_REFERENCE.mass;
  const statedSag = input.sag;
  const sag: M = statedSag ?? 0;
  const color = input.colors?.bag ?? BAG_COLOR;

  const halfWidth: M = mul([0.5, width]);
  const halfHeight: M = mul([0.5, height]);
  const halfLength: M = mul([0.5, length]);
  const flat: M = diff(width, mul([2, edge]));
  const across = chamferedXy(halfWidth, halfHeight, edge);
  const profile = (x: M, drop: M): readonly Point[] =>
    across.map(({ x: z, y }) => ({ x, y: diff(y, drop), z }));
  const left = profile(halfLength, 0);
  const right = profile(mul([-1, halfLength]), 0);

  const numeric: Record<string, number> = {};
  for (const [key, value] of Object.entries({
    length, height, width, edge, mass: massKg,
    ...(statedSag === undefined ? {} : { sag }),
  })) if (typeof value === "number") numeric[key] = value;

  const draw = AutoMovieArchetypeDraw.draw<Dimension>({
    family: "sandbag",
    units: SANDBAG_UNITS,
    bands: SANDBAG_BANDS,
    fixed: numeric,
    limits: {
      length: AutoMovieArchetypeDraw.limitPositive("m", "The sandbag has a length."),
      height: AutoMovieArchetypeDraw.limitPositive("m", "The sandbag has a height."),
      width: AutoMovieArchetypeDraw.limitPositive("m", "The sandbag has a width."),
      edge: AutoMovieArchetypeDraw.limitPositive("m", "The sandbag's long edges are cut back."),
      mass: AutoMovieArchetypeDraw.limitPositive("kg", "Weigh the filled sandbag in kilograms."),
      ...(statedSag === undefined
        ? {}
        : { sag: AutoMovieArchetypeDraw.limitPositive("m", "The sandbag's middle sags between two hands.") }),
    },
    laws: {
      height: AutoMovieArchetypeMeasure.ratio(STACK_HEIGHT, STACK_BAGS),
      width: AutoMovieArchetypeMeasure.ratio(STACK_WIDTH, STACK_BAGS),
      edge: mul([EDGE_SHARE, AutoMovieArchetypeMeasure.quantity<Dimension>("height")]),
    },
    constraints: [
      AutoMovieArchetypeDraw.constraint<Dimension>({
        terms: { height: 1, edge: -2 },
        minimum: 0,
        open: "minimum",
        reason: "The bag's ends stand upright between their two cut edges.",
      }),
      AutoMovieArchetypeDraw.constraint<Dimension>({
        terms: { width: 1, edge: -2 },
        minimum: 0,
        open: "minimum",
        reason: "The bag has a flat top between its two cut edges.",
      }),
    ],
  });

  const endTurn: Turn = { out: [0, 1, 0], along: [0, 0, 1] };
  const heldSites = {
    leftEnd: AutoMovieArchetypeContact.of({
      frame: place([halfLength, height, halfWidth], endTurn),
      shape: { type: "edge", length: width },
    }),
    rightEnd: AutoMovieArchetypeContact.of({
      frame: place([mul([-1, halfLength]), height, halfWidth], endTurn),
      shape: { type: "edge", length: width },
    }),
  };
  const symmetries = [
    AutoMovieArchetypeLocalFrame.mirrorSides({
      id: "sides",
      across: "x",
      pairs: [["leftEnd", "rightEnd"]],
    }),
  ];

  if (statedSag === undefined) {
    const sites = {
      top: AutoMovieArchetypeContact.of({
        frame: place([0, height, halfWidth], { out: [0, 1, 0] }),
        shape: { type: "pad", width: length, depth: flat },
      }),
      edge: AutoMovieArchetypeContact.of({
        frame: place([0, height, diff(width, edge)], { out: [0, 1, 0], along: [1, 0, 0] }),
        shape: { type: "edge", length },
      }),
      ...heldSites,
    };
    const framePorts: Record<string, IAutoMoviePartPort> = {
      base: { frame: place([0, 0, 0]), accepts: "both" },
      "solid/sandbag": { frame: place([0, halfHeight, halfWidth]), accepts: "support" },
    };
    const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
    const exportedSites: Record<string, IAutoMoviePartRef> = {};
    for (const [name, site] of Object.entries(sites)) {
      framePorts[name] = { frame: site.frame, accepts: "support" };
      ports[name] = AutoMovieArchetypePart.ref("body", name);
      exportedSites[name] = AutoMovieArchetypePart.ref("body", name);
    }
    return AutoMovieArchetypePart.assemble({
      base: "body",
      draw,
      uses: {
        body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, sites)),
        "body/sandbag": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
          element: {
            shape: { type: "loft", outer: [right, left] },
            material: "composite",
            color,
            roughness: 0.8,
            weight: { type: "allocated" },
          },
          ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
          drawing: AutoMovieArchetypeSketch.padded<string>({
            width: length, height, depth: width, along: "x", round: edge, corner: edge,
          }),
        })),
      },
      joins: {
        sandbag: AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("body", "solid/sandbag"),
          AutoMovieArchetypePart.ref("body/sandbag", "origin"),
        ),
      },
      ports,
      sites: exportedSites,
      totalKg: massKg,
      rig: { symmetries },
    });
  }

  const front: M = diff(halfWidth, edge);
  const restMiddle = { top: [0, halfHeight, 0] as P, edge: [0, halfHeight, front] as P };
  const loweredMiddle = { top: [0, diff(halfHeight, sag), 0] as P, edge: [0, diff(halfHeight, sag), front] as P };
  const topPort: IAutoMoviePartPort = { frame: place(restMiddle.top, { out: [0, 1, 0] }), accepts: "support" };
  const ledgePort: IAutoMoviePartPort = { frame: place(restMiddle.edge, { out: [0, 1, 0], along: [1, 0, 0] }), accepts: "support" };
  const surface: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "loft", outer: [right, profile(0, 0), left] },
      material: "composite",
      color,
      roughness: 0.8,
      weight: { type: "allocated" },
    },
    ports: {
      base: { frame: place([0, 0, 0]), accepts: "base" },
      top: topPort,
      edge: ledgePort,
    },
    sites: {
      top: AutoMovieArchetypeContact.of({ frame: topPort.frame, shape: { type: "pad", width: length, depth: flat } }),
      edge: AutoMovieArchetypeContact.of({ frame: ledgePort.frame, shape: { type: "edge", length } }),
    },
    form: {
      control: "bend",
      follows: { solid: true, ports: true, mass: "kept" },
      rows: [
        { at: 0 },
        {
          at: 1,
          shape: { type: "loft", outer: [right, profile(0, sag), left] },
          ports: loweredMiddle,
          sites: loweredMiddle,
        },
      ],
    },
  });
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    "mount/sandbag": { frame: place([0, halfHeight, halfWidth]), accepts: "support" },
    leftEnd: { frame: heldSites.leftEnd.frame, accepts: "support" },
    rightEnd: { frame: heldSites.rightEnd.frame, accepts: "support" },
  };
  const drawn = AutoMovieArchetypePart.assemble({
    base: "body",
    draw,
    uses: {
      body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, heldSites)),
      sandbag: AutoMovieArchetypePart.use(surface),
    },
    joins: {
      sandbag: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("body", "mount/sandbag"),
        AutoMovieArchetypePart.ref("sandbag", "base"),
      ),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      leftEnd: AutoMovieArchetypePart.ref("body", "leftEnd"),
      rightEnd: AutoMovieArchetypePart.ref("body", "rightEnd"),
      top: AutoMovieArchetypePart.ref("sandbag", "top"),
      edge: AutoMovieArchetypePart.ref("sandbag", "edge"),
    },
    sites: {
      leftEnd: AutoMovieArchetypePart.ref("body", "leftEnd"),
      rightEnd: AutoMovieArchetypePart.ref("body", "rightEnd"),
      top: AutoMovieArchetypePart.ref("sandbag", "top"),
      edge: AutoMovieArchetypePart.ref("sandbag", "edge"),
    },
    controls: {
      sandbagSag: { channel: "sandbagSag" },
      bend: AutoMovieArchetypePart.ref("sandbag", "bend"),
    },
    totalKg: massKg,
    rig: {
      symmetries,
      channels: [{ id: "sandbagSag", unit: "m", range: { least: 0, most: sag }, rest: 0 }],
      couplings: [{
        type: "table",
        id: "sagToBend",
        leader: { of: "sandbagSag" },
        follower: { of: "bend" },
        rows: [{ leader: 0, follower: 0 }, { leader: sag, follower: 1 }],
      }],
    },
  });
  const exportedPorts = {
    base: AutoMovieArchetypePart.ref("drawn", "base"),
    top: AutoMovieArchetypePart.ref("drawn", "top"),
    edge: AutoMovieArchetypePart.ref("drawn", "edge"),
    leftEnd: AutoMovieArchetypePart.ref("drawn", "leftEnd"),
    rightEnd: AutoMovieArchetypePart.ref("drawn", "rightEnd"),
  };
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(drawn) },
    joins: {},
    ports: exportedPorts,
    sites: {
      top: exportedPorts.top,
      edge: exportedPorts.edge,
      leftEnd: exportedPorts.leftEnd,
      rightEnd: exportedPorts.rightEnd,
    },
    controls: { sandbagSag: AutoMovieArchetypePart.ref("drawn", "sandbagSag") },
  });
}
