import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { declareCrossbarPart } from "./declareCrossbarPart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, string>;
type Point = readonly [M, M, M];

const STOCK = {
  highJump: { holds: "supports" as const, box: false, height: 1, span: 4.04, setback: 0, mass: 18, diameter: 0.03, endWidth: 0.03, barKg: 2 },
  poleVault: { holds: "pegs" as const, box: true, height: 2, span: 4.325, setback: 0.4, mass: 58, diameter: 0.03, endWidth: 0.03, barKg: 1.8 },
} as const;

const SHEET_Y = AutoMovieArchetypeFinish.edged({
  along: "y",
  unit: "y",
  corner: 1,
  stations: [[0, 0.15], [0.15, 0], [0.85, 0], [1, 0.15]],
});

const CAPPED_POST = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0.92, 0], [1, 0, 0.08], [1, 1, -0.9], [0.94, 1, -0.86], [0.94, 1, -0.78],
    [1, 1, -0.74], [1, 1, -0.3], [0.94, 1, -0.12], [0.8, 1, -0.03], [0.5, 1],
  ],
});

const BAR_FINISH = AutoMovieArchetypeFinish.turned({
  meridian: [[0.8, 0], [1, 0, 0.2], [1, 1, -0.2], [0.8, 1]],
});

const BOX_DRAW: IAutoMovieModelDraw<"boxFloor" | "boxDepth" | "boxRun"> = {
  family: "vaultBox",
  units: { boxFloor: "m", boxDepth: "m", boxRun: "m" },
  laws: {
    boxRun: { type: "offset", distance: "boxFloor", perpendicular: "boxDepth", sense: "positive" },
  },
};

/** Declare high-jump or pole-vault standards with supports or peg arms/backings, finishes, optional crossbar and sloped convex planting box. */
export function declareHighJumpPart(input: {
  readonly kind?: "highJump" | "poleVault";
  readonly height?: M;
  readonly span?: M;
  readonly setback?: M;
  readonly length?: M;
  readonly diameter?: M;
  readonly endLength?: M;
  readonly endWidth?: M;
  readonly above?: M;
  readonly uprightDiameter?: M;
  readonly uprightSpan?: M;
  readonly supportLength?: M;
  readonly supportWidth?: M;
  readonly supportThickness?: M;
  readonly armDiameter?: M;
  readonly pegDiameter?: M;
  readonly pegLength?: M;
  readonly pegBacking?: M;
  readonly baseLength?: M;
  readonly baseWidth?: M;
  readonly baseHeight?: M;
  readonly plateThickness?: M;
  readonly boxLength?: M;
  readonly boxFloor?: M;
  readonly boxDepth?: M;
  readonly boxWidth?: M;
  readonly boxEnd?: M;
  readonly boxTop?: M;
  readonly barKg?: M;
  readonly massKg?: M;
  readonly holds?: "supports" | "pegs";
  readonly box?: boolean;
  readonly crossbar?: boolean;
  readonly dislodge?: number;
  readonly colors?: Readonly<Partial<Record<"upright" | "bar" | "end" | "box", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "highJump";
  const stock = STOCK[kind];
  const holds = input.holds ?? stock.holds;
  const pegs = holds === "pegs";
  const hasBox = input.box ?? stock.box;
  const hasBar = input.crossbar ?? true;
  const height = input.height ?? stock.height;
  const span = input.span ?? stock.span;
  const setback = input.setback ?? stock.setback;
  const diameter = input.diameter ?? stock.diameter;
  const endWidth = input.endWidth ?? stock.endWidth;
  const above = input.above ?? 0.1;
  const baseLength = input.baseLength ?? 0.8;
  const baseWidth = input.baseWidth ?? 0.4;
  const baseHeight = input.baseHeight ?? 0.02;
  const uprightDiameter = input.uprightDiameter ?? 0.05;
  const supportLength = input.supportLength ?? 0.06;
  const supportWidth = input.supportWidth ?? 0.04;
  const supportThickness = input.supportThickness ?? 0.005;
  const uprightSpan = input.uprightSpan ?? 4.9;
  const armDiameter = input.armDiameter ?? 0.025;
  const pegDiameter = input.pegDiameter ?? 0.013;
  const pegLength = input.pegLength ?? 0.055;
  const pegBacking = input.pegBacking ?? 0.0375;
  const barKg = input.barKg ?? stock.barKg;
  const massKg = input.massKg ?? stock.mass;
  const colors = { upright: "#d8d2c4", bar: "#e8c547", end: "#2c2f33", box: "#4a4d52", ...input.colors };

  const uprightR = AutoMovieArchetypeMeasure.product([0.5, uprightDiameter]);
  const pegR = AutoMovieArchetypeMeasure.product([0.5, pegDiameter]);
  const armR = AutoMovieArchetypeMeasure.product([0.5, armDiameter]);
  const inside = AutoMovieArchetypeMeasure.product([0.5, span]);
  const flat = AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([0.5, diameter]));
  const front = AutoMovieArchetypeMeasure.difference(setback, AutoMovieArchetypeMeasure.product([0.5, endWidth]));
  const behind = AutoMovieArchetypeMeasure.difference(front, pegR);
  const z = pegs ? behind : setback;
  const standing = AutoMovieArchetypeMeasure.sum([
    pegs ? AutoMovieArchetypeMeasure.product([0.5, uprightSpan]) : inside,
    uprightR,
  ]);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
  };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {};
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = {};
  const mount = (name: string, leaf: IAutoMoviePartLeaf, frame: Bind<import("@automovie/interface").IAutoMoviePartDeclaredFrame>) => {
    ports[`${name}Mount`] = { frame, accepts: "base" };
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `${name}Mount`), AutoMovieArchetypePart.ref(name, "base"));
  };
  const uprightLeaf = (shape: Bind<IAutoMoviePartLeaf.Shape>, drawing?: IAutoMoviePartLeaf["drawing"], color: string = colors.upright) =>
    AutoMovieArchetypePart.leaf({
      element: { shape, material: "aluminium", color, weight: { type: "allocated" } },
      ports: { base: { frame: identity, accepts: "both" } },
      ...(drawing === undefined ? {} : { drawing }),
    });

  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    const x = AutoMovieArchetypeMeasure.product([side, standing]);
    mount(
      `${name}Base`,
      uprightLeaf({ type: "box", width: baseWidth, height: baseHeight, depth: baseLength }, SHEET_Y),
      AutoMovieArchetypeLocalFrame.turns([x, AutoMovieArchetypeMeasure.product([0.5, baseHeight]), z], []),
    );
    const uprightH = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([height, above]), baseHeight);
    mount(
      `${name}Upright`,
      uprightLeaf({ type: "tube", stations: [{ y: 0, outer: uprightR }, { y: uprightH, outer: uprightR }] }, CAPPED_POST),
      AutoMovieArchetypeLocalFrame.turns([x, baseHeight, z], []),
    );
    if (!pegs) {
      mount(
        `${name}Support`,
        uprightLeaf({ type: "box", width: supportLength, height: supportThickness, depth: supportWidth }, SHEET_Y),
        AutoMovieArchetypeLocalFrame.turns([
          AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.difference(inside, AutoMovieArchetypeMeasure.product([0.5, supportLength]))]),
          AutoMovieArchetypeMeasure.difference(flat, AutoMovieArchetypeMeasure.product([0.5, supportThickness])),
          z,
        ], []),
      );
      continue;
    }
    const out = AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.sum([inside, pegR])]);
    mount(
      `${name}Arm`,
      uprightLeaf({ type: "tube", stations: [{ y: 0, outer: armR }, { y: AutoMovieArchetypeMeasure.difference(standing, inside), outer: armR }] }, BAR_FINISH),
      AutoMovieArchetypeLocalFrame.turns(
        [AutoMovieArchetypeMeasure.product([side, inside]), AutoMovieArchetypeMeasure.difference(flat, armR), z],
        [{ axis: "z", degrees: side > 0 ? -90 : 90 }],
      ),
    );
    mount(
      `${name}Peg`,
      uprightLeaf({ type: "tube", stations: [{ y: 0, outer: pegR }, { y: AutoMovieArchetypeMeasure.sum([pegR, pegLength]), outer: pegR }] }, BAR_FINISH),
      AutoMovieArchetypeLocalFrame.turns([out, AutoMovieArchetypeMeasure.difference(flat, pegR), z], [{ axis: "x", degrees: 90 }]),
    );
    mount(
      `${name}Backing`,
      uprightLeaf({ type: "tube", stations: [{ y: 0, outer: pegR }, { y: pegBacking, outer: pegR }] }, BAR_FINISH),
      AutoMovieArchetypeLocalFrame.turns([out, flat, z], []),
    );
  }

  const sites: Record<string, Bind<IAutoMoviePartLeaf.ISurface>> = {};
  if (hasBox) {
    const plateThickness = input.plateThickness ?? 0.02;
    const boxLength = input.boxLength ?? 1.08;
    const boxDepth = input.boxDepth ?? 0.2;
    const boxWidth = input.boxWidth ?? 0.6;
    const boxEnd = input.boxEnd ?? 0.15;
    const boxTop = input.boxTop ?? 0.408;
    const footAt = AutoMovieArchetypeMeasure.difference({ dimension: "boxRun" }, boxLength);
    const frontPt = (side: number): Point => [AutoMovieArchetypeMeasure.product([0.5 * side, boxWidth]), 0, AutoMovieArchetypeMeasure.product([-1, boxLength])];
    const footPt = (side: number): Point => [AutoMovieArchetypeMeasure.product([0.5 * side, boxEnd]), AutoMovieArchetypeMeasure.product([-1, boxDepth]), footAt];
    const topPt = (side: number): Point => [AutoMovieArchetypeMeasure.product([0.5 * side, boxTop]), 0, 0];
    const plate = (corners: readonly Point[], [dx, dy, dz]: readonly [number, number, number]): IAutoMoviePartLeaf =>
      uprightLeaf({
        type: "convex",
        points: corners
          .flatMap(([a, b, c]): readonly Point[] => [
            [a, b, c],
            [
              AutoMovieArchetypeMeasure.sum([a, AutoMovieArchetypeMeasure.product([dx, plateThickness])]),
              AutoMovieArchetypeMeasure.sum([b, AutoMovieArchetypeMeasure.product([dy, plateThickness])]),
              AutoMovieArchetypeMeasure.sum([c, AutoMovieArchetypeMeasure.product([dz, plateThickness])]),
            ],
          ])
          .map(([a, b, c]) => ({ x: a, y: b, z: c })),
      }, undefined, colors.box);
    mount("boxFloor", plate([frontPt(1), frontPt(-1), footPt(1), footPt(-1)], [0, -1, 0]), identity);
    mount("boxStop", plate([footPt(1), footPt(-1), topPt(1), topPt(-1)], [0, 0, 1]), identity);
    mount("leftBoxSide", plate([frontPt(1), footPt(1), topPt(1)], [1, 0, 0]), identity);
    mount("rightBoxSide", plate([frontPt(-1), footPt(-1), topPt(-1)], [-1, 0, 0]), identity);
    const boxSite = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-1, boxDepth]), footAt], []),
    });
    sites.box = boxSite;
    ports.box = { frame: boxSite.frame, accepts: "support" };
  }

  const barFrame = AutoMovieArchetypeLocalFrame.turns([0, flat, setback], []);
  if (!hasBar) {
    ports.bar = { frame: barFrame, accepts: "both" };
    sites.bar = AutoMovieArchetypeContact.point({ frame: barFrame });
  } else {
    const crossbar = declareCrossbarPart({
      kind,
      length: input.length,
      diameter,
      endLength: input.endLength,
      endWidth,
      barKg,
      colors: { bar: colors.bar, end: colors.end },
    });
    ports.crossbarMount = { frame: barFrame, accepts: "base" };
    uses.crossbar = AutoMovieArchetypePart.use(crossbar);
    joins.crossbar = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("frame", "crossbarMount"),
      AutoMovieArchetypePart.ref("crossbar", "base"),
    );
  }

  const apparatus = AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(ports, sites)), ...uses },
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      bar: hasBar ? AutoMovieArchetypePart.ref("crossbar", "bar") : AutoMovieArchetypePart.ref("frame", "bar"),
      ...(hasBox ? { box: AutoMovieArchetypePart.ref("frame", "box") } : {}),
    },
    sites: {
      bar: hasBar ? AutoMovieArchetypePart.ref("crossbar", "bar") : AutoMovieArchetypePart.ref("frame", "bar"),
      ...(hasBox ? { box: AutoMovieArchetypePart.ref("frame", "box") } : {}),
    },
    totalKg: hasBar ? AutoMovieArchetypeMeasure.sum([massKg, barKg]) : massKg,
    ...(hasBar
      ? {
          fragments: [{ id: "barOff", uses: ["crossbar"], sites: ["bar"] }],
          ...(input.dislodge === undefined ? {} : { flight: { outcome: { fracture: input.dislodge } } }),
        }
      : {}),
  });

  if (!hasBox) return apparatus;

  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(apparatus, {
        draw: BOX_DRAW,
        bindings: {
          boxFloor: input.boxFloor ?? 1.0,
          boxDepth: input.boxDepth ?? 0.2,
        },
      }),
    },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("drawn", "base"),
      bar: AutoMovieArchetypePart.ref("drawn", "bar"),
      box: AutoMovieArchetypePart.ref("drawn", "box"),
    },
    sites: {
      bar: AutoMovieArchetypePart.ref("drawn", "bar"),
      box: AutoMovieArchetypePart.ref("drawn", "box"),
    },
    ...(hasBar
      ? {
          fragments: [{ id: "barOff", uses: [{ use: "drawn", fragment: "barOff" }], sites: ["bar"] }],
          ...(input.dislodge === undefined ? {} : { flight: { use: "drawn" } }),
        }
      : {}),
  });
}
