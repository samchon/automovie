import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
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
import type { AutoMovieArchetypeBasketballHoop } from "../../../templates/sport/AutoMovieArchetypeBasketballHoop";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Turn = readonly [number, number, number, number]
  | { readonly turns: readonly AutoMovieArchetypeLocalFrame.Turn[] }
  | { readonly out: P; readonly along?: P };
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Surface = NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>["surface"]>;
type Holds = NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>["holds"]>;
type Weight = NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["weight"]>;

interface ISite {
  readonly at: P;
  readonly turn?: Turn;
  readonly surface: Surface;
  readonly width?: M;
  readonly depth?: M;
  readonly holds?: Holds;
}
interface ISolid {
  readonly shape: Shape;
  readonly at: P;
  readonly material: string;
  readonly color: string;
  readonly weight?: Weight;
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
  readonly draw?: IAutoMovieModelDraw;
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

const RING_RODS = 16;
const DEFAULTS = {
  width: 1.8, board: 1.05, thickness: 0.0135, height: 3.05, ring: 0.4545,
  bar: 0.018, offset: 0.151,
} as const;
const DEFAULT_BASKET = { loops: 12, length: 0.42, mouth: 0.32, pitch: 0.06, twine: 0.005 } as const;
const COLORS = { board: "#e8f1f5", ring: "#d9531e", net: "#f5f5f5", pole: "#4a4f55" } as const;
const Y_TO_POS_Z = [Math.SQRT1_2, 0, 0, Math.SQRT1_2] as const;

/** A basketball hoop with backboard, ring, net and optional supporting pole. */
export function declareBasketballHoopPart(
  input: AutoMovieArchetypeBasketballHoop.IPartParams = {},
): IAutoMoviePartAssembly {
  const width: M = input.width ?? DEFAULTS.width;
  const board: M = input.board ?? DEFAULTS.board;
  const thickness: M = input.thickness ?? DEFAULTS.thickness;
  const height: M = input.height ?? DEFAULTS.height;
  const ring: M = input.ring ?? DEFAULTS.ring;
  const bar: M = input.bar ?? DEFAULTS.bar;
  const offset: M = input.offset ?? DEFAULTS.offset;
  const drop: M = input.drop ?? 0.15;
  const hold: M = input.hold ?? 45;
  const massKg: M = input.massKg ?? 40;
  const basket = input.basket === null ? null : { ...DEFAULT_BASKET, ...input.basket };
  const mesh = input.mesh;
  const colors = { ...COLORS, ...input.colors };
  const boxDrawing = AutoMovieArchetypeFinish.eased({ edge: 0.05 });
  const rodDrawing = AutoMovieArchetypeFinish.turned({
    meridian: [[0.86, 0], [0.96, 0.03], [1, 0.08], [1, 0.92], [0.96, 0.97], [0.86, 1]],
  });

  const rod: M = AutoMovieArchetypeMeasure.product([0.5, bar]);
  const opening: M = AutoMovieArchetypeMeasure.product([0.5, ring]);
  const around: M = AutoMovieArchetypeMeasure.sum([opening, rod]);
  const level: M = AutoMovieArchetypeMeasure.difference(height, rod);
  const reach: M = AutoMovieArchetypeMeasure.sum([offset, opening]);
  const foot: M = AutoMovieArchetypeMeasure.difference(height, drop);
  const middle: M = AutoMovieArchetypeMeasure.sum([foot, AutoMovieArchetypeMeasure.product([0.5, board])]);
  const under: M = AutoMovieArchetypeMeasure.difference(height, bar);
  const halfSector: M = AutoMovieArchetypeMeasure.product([180 / RING_RODS, 1]);
  const halfBar: M = AutoMovieArchetypeMeasure.product([
    around,
    AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.sin(halfSector), AutoMovieArchetypeMeasure.cos(halfSector)),
  ]);
  const gripLength: M = AutoMovieArchetypeMeasure.product([2, halfBar]);

  const solids: Record<string, ISolid> = {
    backboard: {
      material: "composite", color: colors.board,
      shape: { type: "box", width, height: board, depth: thickness },
      at: [0, middle, AutoMovieArchetypeMeasure.product([-0.5, thickness])],
      drawing: boxDrawing,
    },
    bracket: {
      material: "steel", color: colors.ring,
      shape: {
        type: "strut",
        from: { part: null, offset: { x: 0, y: level, z: 0 } },
        to: { part: null, offset: { x: 0, y: level, z: offset } },
        radius: rod,
      },
      at: [0, 0, 0], drawing: rodDrawing,
    },
    ring: {
      material: "steel", color: colors.ring,
      shape: {
        type: "torus", radius: around, tube: rod, segments: RING_RODS,
        arc: {
          from: AutoMovieArchetypeMeasure.difference(90, 180 / RING_RODS),
          to: AutoMovieArchetypeMeasure.difference(450, 180 / RING_RODS),
        },
        radii: "face",
      },
      at: [0, level, reach],
    },
  };
  if (basket !== null) {
    const mouthR = basket.mouth / 2;
    const strings: Shape = {
      type: "pattern",
      rule: {
        type: "strings", width: basket.twine, depth: basket.twine,
        panel: {
          closed: true,
          sections: [
            { y: -basket.length, radius: mouthR, segments: basket.loops },
            { y: 0, radius: around, segments: basket.loops },
          ],
        },
        families: [
          { along: { x: 0, y: 1 }, pitch: basket.pitch },
          { along: { x: 1, y: 0 }, pitch: basket.pitch },
        ],
      },
    };
    solids.strings = {
      material: "fabric", color: colors.net, weight: { type: "drawing" },
      shape: strings, at: [0, under, reach],
    };
    solids.net = {
      material: "fabric", color: colors.net, opacity: 0,
      shape: {
        type: "tube",
        stations: [
          { y: -basket.length, inner: mouthR - basket.twine, outer: mouthR },
          { y: 0, inner: AutoMovieArchetypeMeasure.difference(around, basket.twine), outer: around },
        ],
      },
      at: [0, under, reach],
    };
  }
  if (input.pole !== undefined) {
    const pole = input.pole;
    const poleZ: M = AutoMovieArchetypeMeasure.product([-1, pole.behind]);
    solids.pole = {
      material: "steel", color: colors.pole,
      shape: { type: "tube", stations: [{ y: 0, outer: pole.radius }, { y: middle, outer: pole.radius }] },
      at: [0, 0, poleZ], drawing: rodDrawing,
    };
    solids.poleArm = {
      material: "steel", color: colors.pole,
      shape: {
        type: "strut",
        from: { part: null, offset: { x: 0, y: middle, z: poleZ } },
        to: { part: null, offset: { x: 0, y: middle, z: AutoMovieArchetypeMeasure.product([-1, thickness]) } },
        radius: pole.radius,
      },
      at: [0, 0, 0], drawing: rodDrawing,
    };
  }
  const gripSite = (angle: M): ISite => {
    const forward: M = AutoMovieArchetypeMeasure.product([around, AutoMovieArchetypeMeasure.cos(angle)]);
    const left: M = AutoMovieArchetypeMeasure.product([around, AutoMovieArchetypeMeasure.sin(angle)]);
    return {
      at: [left, level, AutoMovieArchetypeMeasure.sum([reach, forward])],
      turn: { turns: [{ axis: "x", degrees: 90 }, { axis: "z", degrees: AutoMovieArchetypeMeasure.product([-1, angle]) }] },
      surface: { type: "span", length: gripLength, radius: rod },
      holds: { turnX: { type: "open" } },
    };
  };
  const sites: Record<string, ISite> = {
    board: {
      at: [0, middle, 0], turn: Y_TO_POS_Z,
      surface: { type: "rectangle", width, depth: board }, width, depth: board,
    },
    rimMouth: { at: [0, level, reach], surface: { type: "round", radius: opening } },
    rimGrip: gripSite(0),
    leftRimGrip: gripSite(hold),
    rightRimGrip: gripSite(AutoMovieArchetypeMeasure.product([-1, hold])),
  };
  if (basket !== null && (input.hemLoops === true || mesh !== undefined)) {
    for (let i = 0; i < basket.loops; ++i) {
      const deg: M = AutoMovieArchetypeMeasure.ratio(360 * i, basket.loops);
      sites[`loop${i}`] = {
        at: [
          AutoMovieArchetypeMeasure.product([around, AutoMovieArchetypeMeasure.sin(deg)]),
          under,
          AutoMovieArchetypeMeasure.sum([reach, AutoMovieArchetypeMeasure.product([around, AutoMovieArchetypeMeasure.cos(deg)])]),
        ],
        turn: { turns: [{ axis: "y", degrees: deg }] },
        surface: { type: "point" },
      };
    }
  }
  const draw: IAutoMovieModelDraw = basket === null
    ? {
        family: "basketballHoop",
        units: { hemLoops: "" },
        fixed: { hemLoops: input.hemLoops === true ? 1 : 0 },
        limits: { hemLoops: AutoMovieArchetypeDraw.limitCount(0, "Hem loops require a basket.", 0) },
      }
    : { family: "basketballHoop", units: {} };
  const assembly = standing({
    base: "hoop", family: "basketballHoop", totalKg: massKg, draw, solids, sites,
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({ id: "mirror", across: "x", pairs: [["leftRimGrip", "rightRimGrip"]] }),
      ],
    },
  });
  if (basket === null || mesh === undefined) return assembly;
  const { "hoop/net": _oldNet, "hoop/strings": _oldStrings, ...restUses } = assembly.uses;
  const { "hoop/net": _oldNetJoin, "hoop/strings": _oldStringsJoin, ...restJoins } = assembly.joins;
  const clear = AutoMovieArchetypeMeasure.difference(1, AutoMovieArchetypeMeasure.ratio(basket.twine, basket.pitch));
  const mouthR = basket.mouth / 2;
  const netPorts: Record<string, IAutoMoviePartPort> = {
    carry: { frame: place([0, 0, 0]), accepts: "support" },
  };
  const netJoins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  for (let i = 0; i < basket.loops; ++i) {
    const loopName = `loop${i}`;
    const deg: M = AutoMovieArchetypeMeasure.ratio(360 * i, basket.loops);
    netPorts[loopName] = {
      frame: AutoMovieArchetypeLocalFrame.turns(
        [
          AutoMovieArchetypeMeasure.product([around, AutoMovieArchetypeMeasure.sin(deg)]),
          0,
          AutoMovieArchetypeMeasure.product([around, AutoMovieArchetypeMeasure.cos(deg)]),
        ],
        [{ axis: "y", degrees: deg }],
      ),
      accepts: "base",
    };
    netJoins[`net/${loopName}`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("hoop", loopName),
      AutoMovieArchetypePart.ref("net", loopName),
    );
  }
  const netLeaf = AutoMovieArchetypePart.leaf({
    element: {
      material: "fabric", color: colors.net,
      weight: { type: "measured", kg: mesh.mass },
      shape: {
        type: "tube",
        stations: [
          { y: -basket.length, inner: mouthR - basket.twine, outer: mouthR },
          { y: 0, inner: AutoMovieArchetypeMeasure.difference(around, basket.twine), outer: around },
        ],
      },
    },
    ports: netPorts,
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
    uses: { ...restUses, net: AutoMovieArchetypePart.use(netLeaf), "hoop/strings": _oldStrings! },
    joins: {
      ...restJoins,
      ...netJoins,
      "net/strings": AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("net", "carry"),
        AutoMovieArchetypePart.ref("hoop/strings", "origin"),
      ),
    },
  };
}
