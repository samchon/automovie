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
import type { AutoMovieArchetypePadelCourt } from "../../../templates/sport/AutoMovieArchetypePadelCourt";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Turn = readonly [number, number, number, number]
  | { readonly turns: readonly AutoMovieArchetypeLocalFrame.Turn[] }
  | { readonly out: P; readonly along?: P };
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Surface = NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>["surface"]>;

interface ISite {
  readonly at: P;
  readonly surface: Surface;
}
interface ISolid {
  readonly shape: Shape;
  readonly at: P;
  readonly turn?: Turn;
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
  readonly base: string;
  readonly family: string;
  readonly solids: Readonly<Record<string, ISolid>>;
  readonly sites: Readonly<Record<string, ISite>>;
  readonly totalKg: M;
}): IAutoMoviePartAssembly {
  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
  };
  const frameSites: Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]> = {};
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref(input.base, "base"),
  };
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
    framePorts[`solid/${name}`] = { frame: place(solid.at, solid.turn), accepts: "support" };
    uses[useName] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: solid.shape,
          material: solid.material,
          color: solid.color,
          roughness: 0.8,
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
    uses,
    joins,
    ports,
    sites,
    totalKg: input.totalKg,
  });
}

function squareNet(
  corners: readonly { readonly x: M; readonly y: M }[],
  pitch: M,
  twine: M,
  lap?: M,
): Shape {
  const edge = (from: number, to: number) =>
    [from, to].map((i) => ({ x: corners[i]!.x, y: corners[i]!.y, z: 0 }));
  const offset = (share: number) =>
    lap === undefined ? {} : { offset: AutoMovieArchetypeMeasure.product([share, lap]) };
  return {
    type: "pattern",
    rule: {
      type: "strings",
      width: twine,
      depth: twine,
      panel: { sections: [edge(0, 1), edge(3, 2)] },
      families: [
        { along: { x: 0, y: 1 }, pitch, ...offset(0.5) },
        { along: { x: 1, y: 0 }, pitch, ...offset(-0.5) },
      ],
    },
  };
}

const REF = {
  length: 20, width: 10, net: 0.88, netEnd: 0.92, netBand: 0.05,
  netBandThickness: 0.006, netMesh: 0.045, twine: 0.003, post: 0.06,
  postHeight: 1, wall: 3, step: 2, panel: 2, sheet: 0.012, fence: 3,
  endFence: 4, openingWidth: 2, openingHeight: 2.2, mesh: 0.05, wire: 0.0025,
  frame: 0.08, netDensity: 0.05, fenceDensity: 0.25,
} as const;
const COLORS = { net: "#202020", band: "#f7f7f7", glass: "#cfe3ea", steel: "#20262b" } as const;

/** A padel court enclosure with glass walls, mesh fences and central net. */
export function declarePadelCourtPart(
  input: AutoMovieArchetypePadelCourt.IPartParams = {},
): IAutoMoviePartAssembly {
  const length: M = input.length ?? REF.length;
  const width: M = input.width ?? REF.width;
  const net: M = input.net ?? REF.net;
  const netEnd: M = input.netEnd ?? REF.netEnd;
  const netMesh: M = input.netMesh ?? REF.netMesh;
  const mesh: M = input.mesh ?? REF.mesh;
  const netDensity: M = input.netDensity ?? REF.netDensity;
  const fenceDensity: M = input.fenceDensity ?? REF.fenceDensity;
  const netBand: M = input.netBand ?? REF.netBand;
  const netBandThickness: M = input.netBandThickness ?? REF.netBandThickness;
  const twine: M = input.twine ?? REF.twine;
  const post: M = input.post ?? REF.post;
  const postHeight: M = input.postHeight ?? REF.postHeight;
  const wall: M = input.wall ?? REF.wall;
  const step: M = input.step ?? REF.step;
  const panel: M = input.panel ?? REF.panel;
  const sheet: M = input.sheet ?? REF.sheet;
  const fence: M = input.fence ?? REF.fence;
  const endFence: M = input.endFence ?? REF.endFence;
  const openingWidth: M = input.openingWidth ?? REF.openingWidth;
  const openingHeight: M = input.openingHeight ?? REF.openingHeight;
  const wire: M = input.wire ?? REF.wire;
  const frame: M = input.frame ?? REF.frame;
  const massKg: M = input.massKg ?? 8000;
  const colors = { ...COLORS, ...input.colors };
  const postDrawing = AutoMovieArchetypeFinish.eased({ edge: 0.05 });

  const end: M = AutoMovieArchetypeMeasure.product([0.5, length]);
  const side: M = AutoMovieArchetypeMeasure.product([0.5, width]);
  const gap: M = AutoMovieArchetypeMeasure.product([0.5, openingWidth]);
  const walled: M = AutoMovieArchetypeMeasure.difference(end, AutoMovieArchetypeMeasure.product([2, panel]));
  const open: M = AutoMovieArchetypeMeasure.difference(walled, gap);
  const halfSheet: M = AutoMovieArchetypeMeasure.product([0.5, sheet]);
  const fenceThick: M = AutoMovieArchetypeMeasure.product([2, wire]);
  const behind: M = AutoMovieArchetypeMeasure.greatest([sheet, fenceThick]);
  const postOuterX: M = AutoMovieArchetypeMeasure.sum([side, behind, AutoMovieArchetypeMeasure.product([0.5, frame])]);
  const reach: M = AutoMovieArchetypeMeasure.difference(side, post);
  const hem: M = AutoMovieArchetypeMeasure.difference(net, netBand);
  const endHem: M = AutoMovieArchetypeMeasure.difference(netEnd, netBand);
  const toe: M = AutoMovieArchetypeMeasure.product([0.5, twine]);

  const solids: Record<string, ISolid> = {
    net: {
      material: "fabric", color: colors.net, opacity: 0,
      weight: { type: "allocated", density: netDensity },
      shape: {
        type: "extrusion",
        outer: [
          { x: reach, y: 0 },
          { x: AutoMovieArchetypeMeasure.product([-1, reach]), y: 0 },
          { x: AutoMovieArchetypeMeasure.product([-1, reach]), y: endHem },
          { x: 0, y: hem },
          { x: reach, y: endHem },
        ],
        depth: twine,
      },
      at: [0, 0, 0],
    },
    netBand: {
      material: "fabric", color: colors.band,
      weight: { type: "allocated", density: netDensity },
      shape: {
        type: "extrusion",
        outer: [
          { x: AutoMovieArchetypeMeasure.product([-1, reach]), y: endHem },
          { x: 0, y: hem },
          { x: reach, y: endHem },
          { x: reach, y: netEnd },
          { x: 0, y: net },
          { x: AutoMovieArchetypeMeasure.product([-1, reach]), y: netEnd },
        ],
        depth: netBandThickness,
      },
      at: [0, 0, 0],
    },
    leftNetPost: {
      material: "steel", color: colors.steel,
      shape: { type: "box", width: post, height: postHeight, depth: post },
      at: [AutoMovieArchetypeMeasure.difference(side, AutoMovieArchetypeMeasure.product([0.5, post])), AutoMovieArchetypeMeasure.product([0.5, postHeight]), 0],
      drawing: postDrawing,
    },
    rightNetPost: {
      material: "steel", color: colors.steel,
      shape: { type: "box", width: post, height: postHeight, depth: post },
      at: [AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.difference(side, AutoMovieArchetypeMeasure.product([0.5, post]))]), AutoMovieArchetypeMeasure.product([0.5, postHeight]), 0],
      drawing: postDrawing,
    },
    netMeshLeft: {
      material: "fabric", color: colors.net, weight: { type: "drawing" },
      shape: squareNet([{ x: 0, y: toe }, { x: reach, y: toe }, { x: reach, y: endHem }, { x: 0, y: hem }], netMesh, twine),
      at: [0, 0, 0],
    },
    netMeshRight: {
      material: "fabric", color: colors.net, weight: { type: "drawing" },
      shape: squareNet([
        { x: 0, y: toe },
        { x: AutoMovieArchetypeMeasure.product([-1, reach]), y: toe },
        { x: AutoMovieArchetypeMeasure.product([-1, reach]), y: endHem },
        { x: 0, y: hem },
      ], netMesh, twine),
      at: [0, 0, 0],
    },
  };

  const meshFence = (
    name: string, run: M, rise: M, at: P, sidePanel: boolean,
  ): void => {
    const halfRun: M = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(run, wire)]);
    const halfRise: M = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(rise, wire)]);
    const turn: Turn | undefined = sidePanel ? [0, -Math.SQRT1_2, 0, Math.SQRT1_2] as const : undefined;
    solids[name] = {
      material: "steel", color: colors.steel, opacity: 0,
      weight: { type: "allocated", density: fenceDensity },
      shape: { type: "box", width: run, height: rise, depth: fenceThick },
      at, ...(turn === undefined ? {} : { turn }),
    };
    solids[`${name}Mesh`] = {
      material: "steel", color: colors.steel, weight: { type: "drawing" },
      shape: squareNet([
        { x: AutoMovieArchetypeMeasure.product([-1, halfRun]), y: AutoMovieArchetypeMeasure.product([-1, halfRise]) },
        { x: halfRun, y: AutoMovieArchetypeMeasure.product([-1, halfRise]) },
        { x: halfRun, y: halfRise },
        { x: AutoMovieArchetypeMeasure.product([-1, halfRun]), y: halfRise },
      ], mesh, wire, wire),
      at, ...(turn === undefined ? {} : { turn }),
    };
  };

  for (const [name, toward] of [["near", -1], ["far", 1]] as const) {
    const wallZ: M = AutoMovieArchetypeMeasure.product([toward, AutoMovieArchetypeMeasure.sum([end, halfSheet])]);
    solids[`${name}BackWall`] = {
      material: "glass", color: colors.glass,
      shape: { type: "box", width, height: wall, depth: sheet },
      at: [0, AutoMovieArchetypeMeasure.product([0.5, wall]), wallZ],
    };
    const rise: M = AutoMovieArchetypeMeasure.difference(endFence, wall);
    meshFence(
      `${name}BackFence`, width, rise,
      [0, AutoMovieArchetypeMeasure.sum([wall, AutoMovieArchetypeMeasure.product([0.5, rise])]), AutoMovieArchetypeMeasure.product([toward, AutoMovieArchetypeMeasure.sum([end, wire])])],
      false,
    );
  }

  for (const [name, across, toward] of [
    ["nearLeft", 1, -1], ["nearRight", -1, -1], ["farLeft", 1, 1], ["farRight", -1, 1],
  ] as const) {
    const wallX: M = AutoMovieArchetypeMeasure.product([across, AutoMovieArchetypeMeasure.sum([side, halfSheet])]);
    const fenceX: M = AutoMovieArchetypeMeasure.product([across, AutoMovieArchetypeMeasure.sum([side, wire])]);
    const px: M = AutoMovieArchetypeMeasure.product([across, postOuterX]);
    const highZ: M = AutoMovieArchetypeMeasure.product([toward, AutoMovieArchetypeMeasure.difference(end, AutoMovieArchetypeMeasure.product([0.5, panel]))]);
    const lowZ: M = AutoMovieArchetypeMeasure.product([toward, AutoMovieArchetypeMeasure.difference(end, AutoMovieArchetypeMeasure.product([1.5, panel]))]);
    const openZ: M = AutoMovieArchetypeMeasure.product([toward, AutoMovieArchetypeMeasure.sum([gap, AutoMovieArchetypeMeasure.product([0.5, open])])]);
    solids[`${name}High`] = {
      material: "glass", color: colors.glass,
      shape: { type: "box", width: sheet, height: wall, depth: panel },
      at: [wallX, AutoMovieArchetypeMeasure.product([0.5, wall]), highZ],
    };
    solids[`${name}Low`] = {
      material: "glass", color: colors.glass,
      shape: { type: "box", width: sheet, height: step, depth: panel },
      at: [wallX, AutoMovieArchetypeMeasure.product([0.5, step]), lowZ],
    };
    const highFenceH: M = AutoMovieArchetypeMeasure.difference(endFence, wall);
    const lowFenceH: M = AutoMovieArchetypeMeasure.difference(fence, step);
    meshFence(`${name}HighFence`, panel, highFenceH, [fenceX, AutoMovieArchetypeMeasure.sum([wall, AutoMovieArchetypeMeasure.product([0.5, highFenceH])]), highZ], true);
    meshFence(`${name}LowFence`, panel, lowFenceH, [fenceX, AutoMovieArchetypeMeasure.sum([step, AutoMovieArchetypeMeasure.product([0.5, lowFenceH])]), lowZ], true);
    meshFence(`${name}Fence`, open, fence, [fenceX, AutoMovieArchetypeMeasure.product([0.5, fence]), openZ], true);
    for (const [kind, z, tall] of [
      ["CornerPost", AutoMovieArchetypeMeasure.product([toward, end]), endFence],
      ["HighPost", AutoMovieArchetypeMeasure.product([toward, AutoMovieArchetypeMeasure.difference(end, panel)]), endFence],
      ["LowPost", AutoMovieArchetypeMeasure.product([toward, walled]), fence],
      ["OpeningPost", AutoMovieArchetypeMeasure.product([toward, gap]), fence],
    ] as const) {
      solids[`${name}${kind}`] = {
        material: "steel", color: colors.steel,
        shape: { type: "box", width: frame, height: tall, depth: frame },
        at: [px, AutoMovieArchetypeMeasure.product([0.5, tall]), z],
        drawing: postDrawing,
      };
    }
  }

  const lintelH: M = AutoMovieArchetypeMeasure.difference(fence, openingHeight);
  for (const [name, across] of [["leftLintelFence", 1], ["rightLintelFence", -1]] as const) {
    meshFence(
      name, openingWidth, lintelH,
      [AutoMovieArchetypeMeasure.product([across, AutoMovieArchetypeMeasure.sum([side, wire])]), AutoMovieArchetypeMeasure.sum([openingHeight, AutoMovieArchetypeMeasure.product([0.5, lintelH])]), 0],
      true,
    );
  }

  return standing({
    base: "court",
    family: "padelCourt",
    totalKg: massKg,
    sites: {
      net: { at: [0, net, 0], surface: { type: "point" } },
      end: { at: [0, 0, AutoMovieArchetypeMeasure.product([-1, end])], surface: { type: "point" } },
      far: { at: [0, 0, end], surface: { type: "point" } },
    },
    solids,
  });
}
