import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTableTennisTable } from "../../../templates/sport/AutoMovieArchetypeTableTennisTable";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Turn = readonly [number, number, number, number]
  | { readonly turns: readonly AutoMovieArchetypeLocalFrame.Turn[] }
  | { readonly out: P; readonly along?: P };
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Surface = NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>["surface"]>;

interface ISite { readonly at: P; readonly surface: Surface; }
interface ISolid {
  readonly shape: Shape;
  readonly at: P;
  readonly material: string;
  readonly color: string;
  readonly weight?: NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["weight"]>;
  readonly opacity?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}
function place(at: P, turn?: Turn): IAutoMoviePartPort["frame"] {
  if (turn === undefined) return AutoMovieArchetypeLocalFrame.turns(at, []);
  if ("turns" in turn) return AutoMovieArchetypeLocalFrame.turns(at, turn.turns);
  if ("out" in turn) return AutoMovieArchetypeLocalFrame.facing(at, turn.out, turn.along);
  return AutoMovieArchetypeLocalFrame.quaternion(at, turn as readonly [number, number, number, number]);
}
function standing(input: {
  readonly base: string; readonly family: string;
  readonly solids: Readonly<Record<string, ISolid>>;
  readonly sites: Readonly<Record<string, ISite>>;
  readonly totalKg: M;
}): IAutoMoviePartAssembly {
  const framePorts: Record<string, IAutoMoviePartPort> = { base: { frame: place([0, 0, 0]), accepts: "both" } };
  const frameSites: Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]> = {};
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref(input.base, "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  for (const [name, site] of Object.entries(input.sites)) {
    const frame = place(site.at);
    framePorts[name] = { frame, accepts: "support" };
    frameSites[name] = { frame, surface: site.surface };
    ports[name] = AutoMovieArchetypePart.ref(input.base, name);
    sites[name] = AutoMovieArchetypePart.ref(input.base, name);
  }
  for (const [name, solid] of Object.entries(input.solids)) {
    const useName = `${input.base}/${name}`;
    framePorts[`solid/${name}`] = { frame: place(solid.at), accepts: "support" };
    uses[useName] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: solid.shape, material: solid.material, color: solid.color, roughness: 0.8,
          ...(solid.opacity === undefined ? {} : { opacity: solid.opacity }),
          weight: solid.weight ?? { type: "allocated" },
        },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        ...(solid.drawing === undefined ? {} : { drawing: solid.drawing }),
      }),
    );
    joins[useName] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(input.base, `solid/${name}`),
      AutoMovieArchetypePart.ref(useName, "origin"),
    );
  }
  uses[input.base] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, frameSites));
  return AutoMovieArchetypePart.assemble({
    base: input.base,
    draw: { family: input.family, units: {} },
    uses, joins, ports, sites, totalKg: input.totalKg,
  });
}
function squareNet(corners: readonly { readonly x: M; readonly y: M }[], pitch: M, twine: M): Shape {
  const edge = (from: number, to: number) => [from, to].map((i) => ({ x: corners[i]!.x, y: corners[i]!.y, z: 0 }));
  return {
    type: "pattern",
    rule: {
      type: "strings", width: twine, depth: twine,
      panel: { sections: [edge(0, 1), edge(3, 2)] },
      families: [
        { along: { x: 0, y: 1 }, pitch },
        { along: { x: 1, y: 0 }, pitch },
      ],
    },
  };
}

const REF = {
  length: 2.74, width: 1.525, height: 0.76, net: 0.1525, overhang: 0.1525,
  netThickness: 0.004, netBand: 0.012, netMesh: 0.0115, twine: 0.0006,
  netDensity: 0.07, post: 0.008, clamp: 0.06, clampWidth: 0.04,
  clampThickness: 0.006, top: 0.025, leg: 0.05, inset: 0.1,
} as const;
const COLORS = { top: "#1d4f8f", net: "#24303c", band: "#f2f2f2", stand: "#2b2b2b" } as const;

/** A regulation table tennis table with clamped posts and taped net. */
export function declareTableTennisTablePart(
  input: AutoMovieArchetypeTableTennisTable.IPartParams = {},
): IAutoMoviePartAssembly {
  const length: M = input.length ?? REF.length;
  const width: M = input.width ?? REF.width;
  const height: M = input.height ?? REF.height;
  const net: M = input.net ?? REF.net;
  const overhang: M = input.overhang ?? REF.overhang;
  const netThickness: M = input.netThickness ?? REF.netThickness;
  const netMesh: M = input.netMesh ?? REF.netMesh;
  const twine: M = input.twine ?? REF.twine;
  const netDensity: M = input.netDensity ?? REF.netDensity;
  const netBand: M = input.netBand ?? REF.netBand;
  const post: M = input.post ?? REF.post;
  const clamp: M = input.clamp ?? REF.clamp;
  const clampWidth: M = input.clampWidth ?? REF.clampWidth;
  const clampThickness: M = input.clampThickness ?? REF.clampThickness;
  const top: M = input.top ?? REF.top;
  const leg: M = input.leg ?? REF.leg;
  const inset: M = input.inset ?? REF.inset;
  const massKg: M = input.massKg ?? 130;
  const colors = { ...COLORS, ...input.colors };
  const boxDrawing = AutoMovieArchetypeFinish.eased({ edge: 0.06 });
  const rodDrawing = AutoMovieArchetypeFinish.turned({
    meridian: [[0.86, 0], [0.96, 0.03], [1, 0.08], [1, 0.92], [0.96, 0.97], [0.86, 1]],
  });

  const halfW: M = AutoMovieArchetypeMeasure.product([0.5, width]);
  const halfL: M = AutoMovieArchetypeMeasure.product([0.5, length]);
  const outer: M = AutoMovieArchetypeMeasure.sum([halfW, overhang]);
  const reach: M = AutoMovieArchetypeMeasure.difference(outer, AutoMovieArchetypeMeasure.product([2, post]));
  const hem: M = AutoMovieArchetypeMeasure.difference(net, netBand);
  const underside: M = AutoMovieArchetypeMeasure.difference(height, top);
  const clampLen: M = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([clamp, overhang]), AutoMovieArchetypeMeasure.product([2, post]));
  const postBottomY: M = AutoMovieArchetypeMeasure.difference(underside, clampThickness);
  const postLen: M = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([height, net]), postBottomY);
  const halfTop: M = AutoMovieArchetypeMeasure.product([0.5, top]);
  const fiveTop: M = AutoMovieArchetypeMeasure.product([0.5, hem]);
  const clampInnerX: M = AutoMovieArchetypeMeasure.difference(halfW, clamp);
  const halfClamp: M = AutoMovieArchetypeMeasure.product([0.5, clampLen]);
  const halfClampThick: M = AutoMovieArchetypeMeasure.product([0.5, clampThickness]);

  const solids: Record<string, ISolid> = {
    top: {
      material: "wood", color: colors.top,
      shape: { type: "box", width, height: top, depth: length },
      at: [0, AutoMovieArchetypeMeasure.difference(height, halfTop), 0], drawing: boxDrawing,
    },
    net: {
      material: "fabric", color: colors.net, opacity: 0,
      weight: { type: "allocated", density: netDensity },
      shape: { type: "box", width: AutoMovieArchetypeMeasure.product([2, reach]), height: hem, depth: netThickness },
      at: [0, AutoMovieArchetypeMeasure.sum([height, fiveTop]), 0],
    },
    netMesh: {
      material: "fabric", color: colors.net, weight: { type: "drawing" },
      shape: squareNet([
        { x: AutoMovieArchetypeMeasure.product([-1, reach]), y: 0 },
        { x: reach, y: 0 },
        { x: reach, y: hem },
        { x: AutoMovieArchetypeMeasure.product([-1, reach]), y: hem },
      ], netMesh, twine),
      at: [0, height, 0],
    },
    netBand: {
      material: "fabric", color: colors.band,
      weight: { type: "allocated", density: netDensity },
      shape: { type: "box", width: AutoMovieArchetypeMeasure.product([2, reach]), height: netBand, depth: netThickness },
      at: [0, AutoMovieArchetypeMeasure.sum([height, hem, AutoMovieArchetypeMeasure.product([0.5, netBand])]), 0],
    },
  };

  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    const px: M = AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.difference(outer, post)]);
    solids[`post-${name}`] = {
      material: "steel", color: colors.stand,
      shape: { type: "tube", stations: [{ y: 0, outer: post }, { y: postLen, outer: post }] },
      at: [px, postBottomY, 0], drawing: rodDrawing,
    };
    solids[`clamp-${name}`] = {
      material: "steel", color: colors.stand,
      shape: { type: "box", width: clampLen, height: clampThickness, depth: clampWidth },
      at: [
        AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.sum([clampInnerX, halfClamp])]),
        AutoMovieArchetypeMeasure.difference(underside, halfClampThick), 0,
      ],
      drawing: boxDrawing,
    };
  }
  for (const [name, sx, sz] of [
    ["leg-left-near", 1, -1], ["leg-left-far", 1, 1], ["leg-right-near", -1, -1], ["leg-right-far", -1, 1],
  ] as const) {
    solids[name] = {
      material: "steel", color: colors.stand,
      shape: { type: "box", width: leg, height: underside, depth: leg },
      at: [
        AutoMovieArchetypeMeasure.product([sx, AutoMovieArchetypeMeasure.difference(halfW, inset)]),
        AutoMovieArchetypeMeasure.product([0.5, underside]),
        AutoMovieArchetypeMeasure.product([sz, AutoMovieArchetypeMeasure.difference(halfL, inset)]),
      ],
      drawing: boxDrawing,
    };
  }
  return standing({
    base: "table", family: "tableTennisTable", totalKg: massKg,
    solids,
    sites: {
      top: { at: [0, height, 0], surface: { type: "rectangle", width, depth: length } },
      net: { at: [0, AutoMovieArchetypeMeasure.sum([height, net]), 0], surface: { type: "point" } },
      end: { at: [0, height, AutoMovieArchetypeMeasure.product([-1, halfL])], surface: { type: "point" } },
      far: { at: [0, height, halfL], surface: { type: "point" } },
    },
  });
}
