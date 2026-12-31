import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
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
import type { AutoMovieArchetypeSquashCourt } from "../../../templates/sport/AutoMovieArchetypeSquashCourt";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Turn = readonly [number, number, number, number]
  | { readonly turns: readonly AutoMovieArchetypeLocalFrame.Turn[] }
  | { readonly out: P; readonly along?: P };
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Surface = NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>["surface"]>;
type Holds = NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>["holds"]>;

interface ISite {
  readonly at: P;
  readonly turn?: Turn;
  readonly surface: Surface;
  readonly width?: M;
  readonly depth?: M;
  readonly height?: M;
  readonly holds?: Holds;
}
interface ISolid {
  readonly shape: Shape;
  readonly at: P;
  readonly turn?: Turn;
  readonly origin?: P;
  readonly material: string;
  readonly color: string;
  readonly weight?: NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["weight"]>;
  readonly opacity?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
  readonly sites?: Readonly<Record<string, ISite>>;
}

function place(at: P, turn?: Turn): IAutoMoviePartPort["frame"] {
  if (turn === undefined) return AutoMovieArchetypeLocalFrame.turns(at, []);
  if ("turns" in turn) return AutoMovieArchetypeLocalFrame.turns(at, turn.turns);
  if ("out" in turn) return AutoMovieArchetypeLocalFrame.facing(at, turn.out, turn.along);
  return AutoMovieArchetypeLocalFrame.quaternion(at, turn as readonly [number, number, number, number]);
}
function siteOf(site: ISite): NonNullable<IAutoMoviePartLeaf["sites"]>[string] {
  return {
    frame: place(site.at, site.turn),
    surface: site.surface,
    ...(site.width === undefined ? {} : { width: site.width }),
    ...(site.depth === undefined ? {} : { depth: site.depth }),
    ...(site.height === undefined ? {} : { height: site.height }),
    ...(site.holds === undefined ? {} : { holds: site.holds }),
  };
}
function standing(input: {
  readonly base: string;
  readonly family: string;
  readonly solids: Readonly<Record<string, ISolid>>;
  readonly sites?: Readonly<Record<string, ISite>>;
  readonly totalKg?: M;
  readonly draw?: IAutoMovieModelDraw;
  readonly rig?: IAutoMoviePartAssembly.IRig;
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
  for (const [name, site] of Object.entries(input.sites ?? {})) {
    const frame = place(site.at, site.turn);
    framePorts[name] = { frame, accepts: "support" };
    frameSites[name] = siteOf(site);
    ports[name] = AutoMovieArchetypePart.ref(input.base, name);
    sites[name] = AutoMovieArchetypePart.ref(input.base, name);
  }
  for (const [name, solid] of Object.entries(input.solids)) {
    const useName = `${input.base}/${name}`;
    framePorts[`solid/${name}`] = { frame: place(solid.at, solid.turn), accepts: "support" };
    const leafPorts: Record<string, IAutoMoviePartLeaf.IPort> = {
      origin: { frame: place(solid.origin ?? [0, 0, 0]), accepts: "base" },
    };
    const leafSites: Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]> = {};
    for (const [siteName, site] of Object.entries(solid.sites ?? {})) {
      const frame = place(site.at, site.turn);
      leafPorts[siteName] = { frame, accepts: "support" };
      leafSites[siteName] = siteOf(site);
    }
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
        ports: leafPorts,
        ...(solid.sites === undefined ? {} : { sites: leafSites }),
        ...(solid.drawing === undefined ? {} : { drawing: solid.drawing }),
      }),
    );
    joins[useName] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(input.base, `solid/${name}`),
      AutoMovieArchetypePart.ref(useName, "origin"),
    );
    for (const siteName of Object.keys(solid.sites ?? {})) {
      ports[siteName] = AutoMovieArchetypePart.ref(useName, siteName);
      sites[siteName] = AutoMovieArchetypePart.ref(useName, siteName);
    }
  }
  uses[input.base] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, frameSites));
  return AutoMovieArchetypePart.assemble({
    base: input.base,
    draw: input.draw ?? { family: input.family, units: {} },
    uses,
    joins,
    ports,
    sites,
    ...(input.totalKg === undefined ? {} : { totalKg: input.totalKg }),
    ...(input.rig === undefined ? {} : { rig: input.rig }),
  });
}

const DEFAULTS = {
  length: 9.75, width: 6.4, front: 4.57, back: 2.13,
  tin: 0.48, tinDepth: 0.02, short: 5.44, thickness: 0.1,
} as const;
const COLORS = { tin: "#c0392b", walls: "#f4f4f0" } as const;

/** A squash court enclosure with its four walls, tin and wall-centre sites. */
export function declareSquashCourtPart(
  params: AutoMovieArchetypeSquashCourt.IPartParams = {},
): IAutoMoviePartAssembly {
  const length: M = params.length ?? DEFAULTS.length;
  const width: M = params.width ?? DEFAULTS.width;
  const front: M = params.front ?? DEFAULTS.front;
  const back: M = params.back ?? DEFAULTS.back;
  const tin: M = params.tin ?? DEFAULTS.tin;
  const tinDepth: M = params.tinDepth ?? DEFAULTS.tinDepth;
  const short: M = params.short ?? DEFAULTS.short;
  const thickness: M = params.thickness ?? DEFAULTS.thickness;
  const massKg: M = params.massKg ?? 20000;
  const colors = { ...COLORS, ...params.colors };

  const halfL: M = AutoMovieArchetypeMeasure.product([0.5, length]);
  const rear: M = AutoMovieArchetypeMeasure.product([-1, halfL]);
  const halfT: M = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const outerW: M = AutoMovieArchetypeMeasure.sum([width, AutoMovieArchetypeMeasure.product([2, thickness])]);
  const sideX: M = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([width, thickness])]);
  const halfFront: M = AutoMovieArchetypeMeasure.product([0.5, front]);
  const halfBack: M = AutoMovieArchetypeMeasure.product([0.5, back]);
  const halfTin: M = AutoMovieArchetypeMeasure.product([0.5, tin]);
  const frontZ: M = AutoMovieArchetypeMeasure.sum([halfL, halfT]);
  const backZ: M = AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.sum([halfL, halfT])]);
  const tinZ: M = AutoMovieArchetypeMeasure.difference(halfL, AutoMovieArchetypeMeasure.product([0.5, tinDepth]));
  const shortZ: M = AutoMovieArchetypeMeasure.difference(halfL, short);
  const sideWallShape: Shape = {
    type: "extrusion",
    outer: [
      { x: rear, y: 0 }, { x: halfL, y: 0 }, { x: halfL, y: front }, { x: rear, y: back },
    ],
    depth: thickness,
  };
  return standing({
    base: "court",
    family: "squashCourt",
    totalKg: massKg,
    solids: {
      frontWall: {
        material: "concrete", color: colors.walls, shape: { type: "box", width: outerW, height: front, depth: thickness },
        at: [0, halfFront, frontZ],
      },
      backWall: {
        material: "concrete", color: colors.walls, shape: { type: "box", width: outerW, height: back, depth: thickness },
        at: [0, halfBack, backZ],
      },
      leftWall: {
        material: "concrete", color: colors.walls, shape: sideWallShape,
        at: [sideX, 0, 0], turn: { turns: [{ axis: "y", degrees: -90 }] },
      },
      rightWall: {
        material: "concrete", color: colors.walls, shape: sideWallShape,
        at: [AutoMovieArchetypeMeasure.product([-1, sideX]), 0, 0],
        turn: { turns: [{ axis: "y", degrees: -90 }] },
      },
      tin: {
        material: "steel", color: colors.tin, shape: { type: "box", width, height: tin, depth: tinDepth },
        at: [0, halfTin, tinZ], drawing: AutoMovieArchetypeFinish.eased({ edge: 0.02 }),
      },
    },
    sites: {
      face: { at: [0, halfFront, halfL], surface: { type: "point" } },
      back: { at: [0, halfBack, rear], surface: { type: "point" } },
      tin: { at: [0, tin, tinZ], surface: { type: "point" } },
      t: { at: [0, 0, shortZ], surface: { type: "point" } },
    },
  });
}
