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
import type { AutoMovieArchetypeTennisNet } from "../../../templates/sport/AutoMovieArchetypeTennisNet";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Surface = NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>["surface"]>;

interface ISite {
  readonly at: P;
  readonly turn?: readonly [number, number, number, number];
  readonly surface: Surface;
  readonly width?: M;
  readonly depth?: M;
}
interface ISolid {
  readonly shape: Shape;
  readonly at: P;
  readonly turn?: readonly [number, number, number, number];
  readonly material: string;
  readonly color: string;
  readonly weight?: NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["weight"]>;
  readonly opacity?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}
function place(at: P, turn?: readonly [number, number, number, number]): IAutoMoviePartPort["frame"] {
  return turn === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.quaternion(at, turn as readonly [number, number, number, number]);
}
function standing(input: {
  readonly base: string; readonly family: string;
  readonly solids: Readonly<Record<string, ISolid>>;
  readonly sites: Readonly<Record<string, ISite>>;
  readonly totalKg: M;
  readonly rig: IAutoMoviePartAssembly.IRig;
}): IAutoMoviePartAssembly {
  const framePorts: Record<string, IAutoMoviePartPort> = { base: { frame: place([0, 0, 0]), accepts: "both" } };
  const frameSites: Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]> = {};
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref(input.base, "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  for (const [name, site] of Object.entries(input.sites)) {
    const frame = place(site.at, site.turn);
    framePorts[name] = { frame, accepts: "support" };
    frameSites[name] = {
      frame, surface: site.surface,
      ...(site.width === undefined ? {} : { width: site.width }),
      ...(site.depth === undefined ? {} : { depth: site.depth }),
    };
    ports[name] = AutoMovieArchetypePart.ref(input.base, name);
    sites[name] = AutoMovieArchetypePart.ref(input.base, name);
  }
  for (const [name, solid] of Object.entries(input.solids)) {
    const useName = `${input.base}/${name}`;
    framePorts[`solid/${name}`] = { frame: place(solid.at, solid.turn), accepts: "support" };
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
    base: input.base, draw: { family: input.family, units: {} },
    uses, joins, ports, sites, totalKg: input.totalKg, rig: input.rig,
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

const REF = { width: 10.97, height: 0.914, post: 1.07, offset: 0.914, bar: 0.15, mass: 30 } as const;
const BUILD = { cord: 0.008, strap: 0.05, above: 0.025, tape: 0.055, pitch: 0.045, twine: 0.0035, panel: 0.005 } as const;
const COLORS = { post: "#2e5d3a", tape: "#f7f7f7", net: "#1d1d1d" } as const;
const SITE_TURN = [0.5, 0.5, 0.5, 0.5] as const;

/** A regulation tennis net with posts, cord, tape and centre strap. */
export function declareTennisNetPart(
  input: AutoMovieArchetypeTennisNet.IPartParams = {},
): IAutoMoviePartAssembly {
  const width: M = input.width ?? REF.width;
  const height: M = input.height ?? REF.height;
  const post: M = input.post ?? REF.post;
  const offset: M = input.offset ?? REF.offset;
  const bar: M = input.bar ?? REF.bar;
  const massKg: M = input.massKg ?? REF.mass;
  const build = { ...BUILD, ...input.build };
  const mesh = input.mesh;
  const colors = { ...COLORS, ...input.colors };
  const boxDrawing = AutoMovieArchetypeFinish.eased({ edge: 0.06 });
  const rodDrawing = AutoMovieArchetypeFinish.turned({
    meridian: [[0.86, 0], [0.96, 0.03], [1, 0.08], [1, 0.92], [0.96, 0.97], [0.86, 1]],
  });

  const postX: M = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, width]), offset]);
  const tall: M = AutoMovieArchetypeMeasure.sum([post, build.above]);
  const binding: M = AutoMovieArchetypeMeasure.sum([build.cord, build.twine]);
  const postHem: M = AutoMovieArchetypeMeasure.difference(post, build.tape);
  const centreHem: M = AutoMovieArchetypeMeasure.difference(height, build.tape);
  const halfHeight: M = AutoMovieArchetypeMeasure.product([0.5, height]);
  const halfTall: M = AutoMovieArchetypeMeasure.product([0.5, tall]);
  const halfPost: M = AutoMovieArchetypeMeasure.product([0.5, post]);
  const halfCord: M = AutoMovieArchetypeMeasure.product([0.5, build.cord]);
  const halfBar: M = AutoMovieArchetypeMeasure.product([0.5, bar]);

  const solids: Record<string, ISolid> = {
    strap: {
      material: "fabric", color: colors.tape,
      shape: { type: "box", width: build.strap, height, depth: binding },
      at: [0, halfHeight, 0],
    },
  };
  const sites: Record<string, ISite> = {
    top: { at: [0, height, 0], surface: { type: "span", length: build.strap, radius: halfCord } },
    leftPost: {
      at: [postX, halfTall, 0], turn: SITE_TURN,
      surface: { type: "span", length: tall, radius: halfBar },
    },
    rightPost: {
      at: [AutoMovieArchetypeMeasure.product([-1, postX]), halfTall, 0], turn: SITE_TURN,
      surface: { type: "span", length: tall, radius: halfBar },
    },
  };
  if (input.hemEdges === true || mesh !== undefined) {
    sites.hemStrap = {
      at: [0, halfHeight, 0], turn: SITE_TURN,
      surface: { type: "rectangle", width: height, depth: build.strap },
      width: height, depth: build.strap,
    };
    for (const [label, side] of [["Left", 1], ["Right", -1]] as const) {
      const px: M = AutoMovieArchetypeMeasure.product([side, postX]);
      sites[`hemCord${label}`] = {
        at: [AutoMovieArchetypeMeasure.product([0.5, px]), AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([post, height])]), 0],
        surface: { type: "rectangle", width: postX, depth: AutoMovieArchetypeMeasure.product([2, build.tape]) },
        width: postX, depth: AutoMovieArchetypeMeasure.product([2, build.tape]),
      };
      sites[`hemPost${label}`] = {
        at: [px, halfPost, 0], turn: SITE_TURN,
        surface: { type: "rectangle", width: post, depth: build.strap },
        width: post, depth: build.strap,
      };
    }
  }

  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    const px: M = AutoMovieArchetypeMeasure.product([side, postX]);
    const minX: M = side === 1 ? 0 : px;
    const maxX: M = side === 1 ? px : 0;
    const minY: M = side === 1 ? height : post;
    const maxY: M = side === 1 ? post : height;
    const minHem: M = side === 1 ? centreHem : postHem;
    const maxHem: M = side === 1 ? postHem : centreHem;
    solids[`post-${name}`] = {
      material: "steel", color: colors.post,
      shape: { type: "box", width: bar, height: tall, depth: bar },
      at: [px, halfTall, 0], drawing: boxDrawing,
    };
    solids[`cord-${name}`] = {
      material: "steel", color: colors.tape,
      shape: {
        type: "strut",
        from: { part: null, offset: { x: px, y: post, z: 0 } },
        to: { part: null, offset: { x: 0, y: height, z: 0 } },
        radius: halfCord,
      },
      at: [0, 0, 0], drawing: rodDrawing,
    };
    const corners = [
      { x: minX, y: 0 }, { x: maxX, y: 0 }, { x: maxX, y: maxHem }, { x: minX, y: minHem },
    ];
    solids[`net-${name}`] = {
      material: "fabric", color: colors.net, opacity: 0,
      shape: { type: "extrusion", outer: corners, depth: build.panel },
      at: [0, 0, 0],
    };
    solids[`twine-${name}`] = {
      material: "fabric", color: colors.net, weight: { type: "drawing" },
      shape: squareNet(corners, build.pitch, build.twine),
      at: [0, 0, 0],
    };
    solids[`tape-${name}`] = {
      material: "fabric", color: colors.tape,
      shape: {
        type: "extrusion",
        outer: [
          { x: minX, y: minHem }, { x: maxX, y: maxHem }, { x: maxX, y: maxY }, { x: minX, y: minY },
        ],
        depth: binding,
      },
      at: [0, 0, 0],
    };
  }

  const assembly = standing({
    base: "net", family: "tennisNet", totalKg: massKg, solids, sites,
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({ id: "mirror", across: "x", pairs: [["leftPost", "rightPost"]] }),
      ],
    },
  });
  if (mesh === undefined) return assembly;
  const uses: Record<string, IAutoMoviePartUse> = { ...assembly.uses };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = { ...assembly.joins };
  const clear = AutoMovieArchetypeMeasure.difference(1, AutoMovieArchetypeMeasure.ratio(build.twine, build.pitch));
  for (const [name, label, side] of [["left", "Left", 1], ["right", "Right", -1]] as const) {
    delete uses[`net/net-${name}`];
    delete joins[`net/net-${name}`];
    delete joins[`net/twine-${name}`];
    const px: M = AutoMovieArchetypeMeasure.product([side, postX]);
    const minX: M = side === 1 ? 0 : px;
    const maxX: M = side === 1 ? px : 0;
    const minHem: M = side === 1 ? centreHem : postHem;
    const maxHem: M = side === 1 ? postHem : centreHem;
    const corners = [
      { x: minX, y: 0 }, { x: maxX, y: 0 }, { x: maxX, y: maxHem }, { x: minX, y: minHem },
    ];
    const hems = [`hemCord${label}`, `hemPost${label}`, "hemStrap"] as const;
    const ports: Record<string, IAutoMoviePartPort> = {
      carry: { frame: place([0, 0, 0]), accepts: "support" },
    };
    for (const hem of hems) {
      ports[hem] = { frame: place(sites[hem]!.at, sites[hem]!.turn), accepts: "base" };
      joins[`net-${name}/${hem}`] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("net", hem),
        AutoMovieArchetypePart.ref(`net-${name}`, hem),
      );
    }
    joins[`net-${name}/twine`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(`net-${name}`, "carry"),
      AutoMovieArchetypePart.ref(`net/twine-${name}`, "origin"),
    );
    uses[`net-${name}`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        material: "fabric", color: colors.net,
        weight: { type: "density", kgPerM3: AutoMovieArchetypeMeasure.ratio(mesh.weight, build.panel) },
        shape: { type: "extrusion", outer: corners, depth: build.panel },
      },
      ports,
      yields: {
        type: "sheet",
        along: "y",
        fabric: mesh.fabric,
        source: mesh.source,
        open: AutoMovieArchetypeMeasure.product([clear, clear]),
      },
    }));
  }
  return { ...assembly, uses, joins };
}
