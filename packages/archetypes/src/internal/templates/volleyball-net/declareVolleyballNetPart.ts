import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeVolleyballNet } from "../../../templates/sport/AutoMovieArchetypeVolleyballNet";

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
  readonly holds?: NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>["holds"]>;
}
interface ISolid {
  readonly shape: Shape;
  readonly at: P;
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
  readonly draw?: IAutoMoviePartAssembly["draw"];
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
      ...(site.holds === undefined ? {} : { holds: site.holds }),
    };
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
    base: input.base, draw: input.draw ?? { family: input.family, units: {} },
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

const REF = {
  width: 9.75, board: 1, offset: 0.75, post: 2.55, mass: 40,
  postDiameter: 0.1, meshDepth: 0.005, antennaRadius: 0.005,
} as const;
const BUILD = { side: 4.5, antenna: 0.8, band: 0.07, pitch: 0.1, twine: 0.003 } as const;
const HEIGHTS = { men: 2.43, women: 2.24 } as const;
const COLORS = { post: "#d0d4d8", net: "#1d1d1d", band: "#f7f7f7", antenna: "#e53935" } as const;
const SITE_TURN = [0.5, 0.5, 0.5, 0.5] as const;
const VOLLEYBALL_UNITS = {
  board: "m", height: "m", mass: "kg", offset: "m", post: "m", width: "m",
} as const;
type VolleyballDim = keyof typeof VOLLEYBALL_UNITS;
const GOAL_FIVB_SOURCE = {
  type: "web" as const,
  title: "FIVB Official Volleyball Rules 2025-2028, Rule 2",
  address: "https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf" as const,
  reads: "net top 2.43 m for men and 2.24 m for women (2.1.1); 1 m wide, 9.50 to 10 m long with 25 to 50 cm each side of the side bands, top band 7 cm (2.2); antennae 1.80 m long, 10 mm across, the top 80 cm above the net (2.4); posts 2.55 m high, 0.50 to 1.00 m outside the side lines (2.5.1)",
};

/** A regulation volleyball net with top band, antennae and round posts. */
export function declareVolleyballNetPart(
  input: AutoMovieArchetypeVolleyballNet.IPartParams = {},
): IAutoMoviePartAssembly {
  const sizes = input.sizes ?? "published";
  const hasNet = input.net !== undefined;
  const netClass: AutoMovieArchetypeVolleyballNet.Net = input.net ?? "men";
  const width: M = input.width ?? REF.width;
  const board: M = input.board ?? REF.board;
  const height: M = input.height ?? HEIGHTS[netClass];
  const offset: M = input.offset ?? REF.offset;
  const post: M = input.post ?? REF.post;
  const postDiameter: M = input.postDiameter ?? REF.postDiameter;
  const meshDepth: M = input.meshDepth ?? REF.meshDepth;
  const antennaRadius: M = input.antennaRadius ?? REF.antennaRadius;
  const massKg: M = input.massKg ?? REF.mass;
  const fixed: Partial<Record<VolleyballDim, number>> = {};
  const addNum = (key: VolleyballDim, value: M | undefined): void => {
    if (typeof value === "number") fixed[key] = value;
  };
  addNum("width", input.width);
  addNum("board", input.board);
  addNum("height", input.height);
  addNum("offset", input.offset);
  addNum("post", input.post);
  addNum("mass", input.massKg ?? REF.mass);
  const draw = AutoMovieArchetypeDraw.draw<VolleyballDim>({
    family: "volleyballNet",
    units: VOLLEYBALL_UNITS,
    fixed,
    limits: {
      mass: AutoMovieArchetypeDraw.limitPositive("kg", "Weigh the complete assembly in kilograms."),
    },
    choices: {
      sizes: AutoMovieArchetypeDraw.choice<VolleyballDim>({
        value: sizes,
        options: {
          published: {
            bands: {
              width: AutoMovieArchetypeDraw.band("m", 9.5, 10, { ...GOAL_FIVB_SOURCE, reads: `${GOAL_FIVB_SOURCE.reads}; the net's length` }),
              board: AutoMovieArchetypeDraw.value("m", 1, { ...GOAL_FIVB_SOURCE, reads: `${GOAL_FIVB_SOURCE.reads}; the net's width` }),
              offset: AutoMovieArchetypeDraw.band("m", 0.5, 1, { ...GOAL_FIVB_SOURCE, reads: `${GOAL_FIVB_SOURCE.reads}; posts outside the side lines` }),
              post: AutoMovieArchetypeDraw.value("m", 2.55, GOAL_FIVB_SOURCE),
            },
            choices: {
              net: AutoMovieArchetypeDraw.choice<VolleyballDim>({
                value: netClass,
                options: {
                  men: { figures: { height: HEIGHTS.men } },
                  women: { figures: { height: HEIGHTS.women } },
                },
              }),
            },
          },
          specimen: {
            limits: {
              width: AutoMovieArchetypeDraw.limitPositive("m", "The net has a length."),
              board: AutoMovieArchetypeDraw.limitPositive("m", "The net has a depth."),
              height: AutoMovieArchetypeDraw.limitPositive("m", "The net stands above the floor."),
              offset: AutoMovieArchetypeDraw.limitPositive("m", "The posts stand outside the side lines."),
              post: AutoMovieArchetypeDraw.limitPositive("m", "The posts have a height."),
            },
            ...(hasNet ? {
              choices: {
                net: AutoMovieArchetypeDraw.choice<VolleyballDim>({
                  value: undefined,
                  options: {},
                }),
              },
            } : {}),
          },
        },
      }),
    },
  });
  const build = { ...BUILD, ...input.build };
  const mesh = input.mesh;
  const colors = { ...COLORS, ...input.colors };
  const rodDrawing = AutoMovieArchetypeFinish.turned({
    meridian: [[0.86, 0], [0.96, 0.03], [1, 0.08], [1, 0.92], [0.96, 0.97], [0.86, 1]],
  });

  const postR: M = AutoMovieArchetypeMeasure.product([0.5, postDiameter]);
  const postX: M = AutoMovieArchetypeMeasure.sum([build.side, offset]);
  const footY: M = AutoMovieArchetypeMeasure.difference(height, board);
  const antennaLen: M = AutoMovieArchetypeMeasure.sum([board, build.antenna]);
  const halfWidth: M = AutoMovieArchetypeMeasure.product([0.5, width]);
  const halfBand: M = AutoMovieArchetypeMeasure.product([0.5, build.band]);
  const halfMesh: M = AutoMovieArchetypeMeasure.product([0.5, meshDepth]);
  const halfPost: M = AutoMovieArchetypeMeasure.product([0.5, post]);
  const strapDepth: M = AutoMovieArchetypeMeasure.sum([meshDepth, AutoMovieArchetypeMeasure.product([2, build.twine])]);

  const solids: Record<string, ISolid> = {
    postLeft: {
      material: "steel", color: colors.post,
      shape: { type: "tube", stations: [{ y: 0, outer: postR }, { y: post, outer: postR }] },
      at: [postX, 0, 0], drawing: rodDrawing,
    },
    postRight: {
      material: "steel", color: colors.post,
      shape: { type: "tube", stations: [{ y: 0, outer: postR }, { y: post, outer: postR }] },
      at: [AutoMovieArchetypeMeasure.product([-1, postX]), 0, 0], drawing: rodDrawing,
    },
    net: {
      material: "fabric", color: colors.net, opacity: 0,
      shape: { type: "box", width, height: board, depth: meshDepth },
      at: [0, AutoMovieArchetypeMeasure.difference(height, halfBoard(board)), 0],
    },
    twine: {
      material: "fabric", color: colors.net, weight: { type: "drawing" },
      shape: squareNet([
        { x: AutoMovieArchetypeMeasure.product([-0.5, width]), y: footY },
        { x: halfWidth, y: footY },
        { x: halfWidth, y: AutoMovieArchetypeMeasure.difference(height, build.band) },
        { x: AutoMovieArchetypeMeasure.product([-0.5, width]), y: AutoMovieArchetypeMeasure.difference(height, build.band) },
      ], build.pitch, build.twine),
      at: [0, 0, 0],
    },
    netBand: {
      material: "fabric", color: colors.band,
      shape: { type: "box", width, height: build.band, depth: strapDepth },
      at: [0, AutoMovieArchetypeMeasure.difference(height, halfBand), 0],
    },
    antennaLeft: {
      material: "composite", color: colors.antenna,
      shape: { type: "tube", stations: [{ y: 0, outer: antennaRadius }, { y: antennaLen, outer: antennaRadius }] },
      at: [build.side, footY, 0],
    },
    antennaRight: {
      material: "composite", color: colors.antenna,
      shape: { type: "tube", stations: [{ y: 0, outer: antennaRadius }, { y: antennaLen, outer: antennaRadius }] },
      at: [AutoMovieArchetypeMeasure.product([-1, build.side]), footY, 0],
    },
  };
  const sites: Record<string, ISite> = {
    top: { at: [0, height, 0], surface: { type: "span", length: width, radius: halfMesh } },
    leftPost: {
      at: [postX, halfPost, 0], turn: SITE_TURN,
      surface: { type: "span", length: post, radius: postR },
      holds: { turnX: { type: "open" } },
    },
    rightPost: {
      at: [AutoMovieArchetypeMeasure.product([-1, postX]), halfPost, 0], turn: SITE_TURN,
      surface: { type: "span", length: post, radius: postR },
      holds: { turnX: { type: "open" } },
    },
  };
  if (input.hemEdges === true || mesh !== undefined) {
    sites.hemTop = {
      at: [0, height, 0],
      surface: { type: "rectangle", width, depth: AutoMovieArchetypeMeasure.product([2, build.band]) },
      width, depth: AutoMovieArchetypeMeasure.product([2, build.band]),
    };
    sites.hemFootLeft = {
      at: [AutoMovieArchetypeMeasure.product([0.5, width]), AutoMovieArchetypeMeasure.sum([footY, AutoMovieArchetypeMeasure.product([0.5, build.pitch])]), 0],
      surface: { type: "rectangle", width: build.pitch, depth: build.pitch },
      width: build.pitch, depth: build.pitch,
    };
    sites.hemFootRight = {
      at: [AutoMovieArchetypeMeasure.product([-0.5, width]), AutoMovieArchetypeMeasure.sum([footY, AutoMovieArchetypeMeasure.product([0.5, build.pitch])]), 0],
      surface: { type: "rectangle", width: build.pitch, depth: build.pitch },
      width: build.pitch, depth: build.pitch,
    };
  }
  const assembly = standing({
    base: "net", family: "volleyballNet", totalKg: massKg, solids, sites, draw,
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({ id: "mirror", across: "x", pairs: [["leftPost", "rightPost"]] }),
      ],
    },
  });
  if (mesh === undefined) return assembly;
  const { "net/net": _oldNet, "net/twine": _oldTwine, ...restUses } = assembly.uses;
  const { "net/net": _oldNetJoin, "net/twine": _oldTwineJoin, ...restJoins } = assembly.joins;
  const clear = AutoMovieArchetypeMeasure.difference(1, AutoMovieArchetypeMeasure.ratio(build.twine, build.pitch));
  const netY: M = AutoMovieArchetypeMeasure.difference(height, halfBoard(board));
  const hems = ["hemTop", "hemFootLeft", "hemFootRight"] as const;
  const ports: Record<string, IAutoMoviePartPort> = {
    carry: { frame: place([0, AutoMovieArchetypeMeasure.product([-1, netY]), 0]), accepts: "support" },
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    ...restJoins,
    "mesh/twine": AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("mesh", "carry"),
      AutoMovieArchetypePart.ref("net/twine", "origin"),
    ),
  };
  for (const hem of hems) {
    const site = sites[hem]!;
    ports[hem] = {
      frame: place([site.at[0], AutoMovieArchetypeMeasure.difference(site.at[1], netY), site.at[2]], site.turn),
      accepts: "base",
    };
    joins[`mesh/${hem}`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("net", hem),
      AutoMovieArchetypePart.ref("mesh", hem),
    );
  }
  const sheetLeaf = AutoMovieArchetypePart.leaf({
    element: {
      material: "fabric", color: colors.net,
      weight: { type: "density", kgPerM3: AutoMovieArchetypeMeasure.ratio(mesh.weight, meshDepth) },
      shape: { type: "box", width, height: board, depth: meshDepth },
    },
    ports,
    yields: {
      type: "sheet",
      along: "y",
      fabric: mesh.fabric,
      source: mesh.source,
      open: AutoMovieArchetypeMeasure.product([clear, clear]),
    },
  });
  return {
    ...assembly,
    uses: { ...restUses, mesh: AutoMovieArchetypePart.use(sheetLeaf), "net/twine": _oldTwine! },
    joins,
  };
}

function halfBoard(board: M): M {
  return AutoMovieArchetypeMeasure.product([0.5, board]);
}
