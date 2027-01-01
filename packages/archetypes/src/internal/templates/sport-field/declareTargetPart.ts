import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { buildAssembly } from "./buildAssembly";
import { SPORT_FIELD_DRAWINGS } from "./SPORT_FIELD_DRAWINGS";
import { WIRE_DIGITS } from "./WIRE_DIGITS";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, string>;

type Colored =
  | "body" | "surround" | "numbers" | "dark" | "light" | "red"
  | "green" | "white" | "black" | "blue" | "gold" | "stand";

interface IRingSpec {
  readonly to: IAutoMovieModelDeclaration.IExpression<never>;
  readonly colors: readonly [Colored] | readonly [Colored, Colored];
}

interface INumbersSpec {
  readonly order: readonly number[];
  readonly height: number;
  readonly advance: number;
  readonly wire: number;
}

interface IStandSpec {
  readonly apart: number;
  readonly thick: number;
  readonly back: number;
  readonly ledge: number;
}

interface IFormSpec {
  readonly name: string;
  readonly round: boolean;
  readonly sectors: number;
  readonly rings: readonly IRingSpec[];
  readonly surround: boolean;
  readonly numbers: INumbersSpec | null;
  readonly stand: IStandSpec | null;
  readonly material: string;
}

const DEFAULT_COLORS: Readonly<Record<Colored, string>> = {
  body: "#8d7a5a", surround: "#17181a", numbers: "#d5d8dc", dark: "#1d1d1d",
  light: "#e9dcb8", red: "#c4302b", green: "#1f7a46", white: "#f4f4f0",
  black: "#26282b", blue: "#3f9fd1", gold: "#f2c230", stand: "#9b7a4c",
};

const board = (radius: number): IRingSpec["to"] => ({ operator: "/", left: radius, right: 0.17 });

const DEFAULT_FORMS: Readonly<Record<"dartboard" | "archery", IFormSpec>> = {
  dartboard: {
    name: "dartboard",
    round: true,
    sectors: 20,
    rings: [
      { to: board(0.00635), colors: ["red"] },
      { to: board(0.0159), colors: ["green"] },
      { to: board(0.099), colors: ["dark", "light"] },
      { to: board(0.107), colors: ["red", "green"] },
      { to: board(0.162), colors: ["dark", "light"] },
      { to: 1, colors: ["red", "green"] },
    ],
    surround: true,
    numbers: {
      order: [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5],
      height: 0.06,
      advance: 0.8,
      wire: 0.006,
    },
    stand: null,
    material: "composite",
  },
  archery: {
    name: "archery target",
    round: false,
    sectors: 0,
    rings: [
      { to: 0.2, colors: ["gold"] },
      { to: 0.4, colors: ["red"] },
      { to: 0.6, colors: ["blue"] },
      { to: 0.8, colors: ["black"] },
      { to: 1, colors: ["white"] },
    ],
    surround: false,
    numbers: null,
    stand: { apart: 0.7, thick: 0.05, back: 0.6, ledge: 0.04 },
    material: "foam",
  },
};

const REFERENCE = {
  dartboard: { face: 0.34, width: 0.451, height: 0.451, depth: 0.0131, layer: 0.025, middle: 1.73, mass: 4.99 },
  archery: { face: 1.22, width: 1.3, height: 1.45, depth: 0.3, layer: 0.001, middle: 1.3, mass: 20 },
} as const;

/** Declare a dartboard with alternating sector rings and bent wire numbers, or an archery butt on a stand facing +Z. */
export function declareTargetPart(input: {
  readonly kind?: "dartboard" | "archery";
  readonly face?: Measure;
  readonly width?: Measure;
  readonly height?: Measure;
  readonly depth?: Measure;
  readonly layer?: Measure;
  readonly middle?: Measure;
  readonly massKg?: Measure;
  readonly form?: Partial<IFormSpec>;
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "dartboard";
  const form: IFormSpec = { ...DEFAULT_FORMS[kind], ...input.form };
  const ref = REFERENCE[kind];
  const face = input.face ?? ref.face;
  const width = input.width ?? ref.width;
  const height = input.height ?? ref.height;
  const depth = input.depth ?? ref.depth;
  const layer = input.layer ?? ref.layer;
  const middle = input.middle ?? ref.middle;
  const massKg = input.massKg ?? ref.mass;
  const colors = { ...DEFAULT_COLORS, ...input.colors };
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const faceR = AutoMovieArchetypeMeasure.product([0.5, face]);
  const halfW = AutoMovieArchetypeMeasure.product([0.5, width]);
  const halfH = AutoMovieArchetypeMeasure.product([0.5, height]);
  const halfLayer = AutoMovieArchetypeMeasure.product([0.5, layer]);
  const layerCenterZ = AutoMovieArchetypeMeasure.sum([depth, halfLayer]);
  const toPosZ = AutoMovieArchetypeLocalFrame.turns([0, middle, depth], [{ axis: "x", degrees: 90 }]);
  const faceZ = AutoMovieArchetypeMeasure.sum([depth, layer]);

  const parts: Record<string, Parameters<typeof buildAssembly>[0]["parts"][string]> = {
    body: form.round
      ? {
          shape: { type: "tube", stations: [{ y: 0, outer: halfW }, { y: depth, outer: halfW }] },
          frame: AutoMovieArchetypeLocalFrame.turns([0, middle, 0], [{ axis: "x", degrees: 90 }]),
          material: form.material,
          color: colors.body,
          weight: { type: "allocated" },
          drawing: SPORT_FIELD_DRAWINGS.targetRound,
        }
      : {
          shape: { type: "box", width, height, depth },
          at: [0, middle, AutoMovieArchetypeMeasure.product([0.5, depth])],
          material: form.material,
          color: colors.body,
          weight: { type: "allocated" },
          drawing: SPORT_FIELD_DRAWINGS.targetSquare,
        },
  };

  const divided = form.rings.some(({ colors: ringColors }, index) => index > 0 && ringColors.length > 1);
  const evenUses: Record<string, IAutoMoviePartUse> = {};
  const evenJoins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const oddUses: Record<string, IAutoMoviePartUse> = {};
  const oddJoins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const extraPorts: Record<string, import("@automovie/interface").IAutoMoviePartPort> = {};
  const step = AutoMovieArchetypeMeasure.ratio(360, { dimension: "{sector.count}" });

  form.rings.forEach(({ to, colors: painted }, index) => {
    const outer = AutoMovieArchetypeMeasure.product([to, faceR]);
    const inner = index === 0
      ? undefined
      : AutoMovieArchetypeMeasure.product([form.rings[index - 1]!.to, faceR]);
    if (painted.length === 1 || inner === undefined) {
      parts[`ring${index + 1}`] = {
        shape: inner === undefined
          ? { type: "tube", stations: [{ y: 0, outer }, { y: layer, outer }] }
          : { type: "tube", stations: [{ y: 0, inner, outer }, { y: layer, inner, outer }] },
        frame: toPosZ,
        material: form.material,
        color: colors[painted[0]],
        weight: { type: "allocated" },
      };
      return;
    }

    const from = AutoMovieArchetypeMeasure.sum([
      90,
      AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference({ dimension: "{sector}" }, 0.5), step]),
    ]);
    const sectorShape: Bind<IAutoMoviePartLeaf.Shape> = {
      type: "extrusion",
      outer: [
        { center: { x: 0, y: 0 }, radii: { x: outer, y: outer }, from, to: AutoMovieArchetypeMeasure.sum([from, step]) },
        { center: { x: 0, y: 0 }, radii: { x: inner, y: inner }, from: AutoMovieArchetypeMeasure.sum([from, step]), to: from },
      ],
      depth: layer,
    };
    const mountPort = `ring${index + 1}Mount`;
    extraPorts[mountPort] = { frame: AutoMovieArchetypeLocalFrame.turns([0, middle, layerCenterZ], []), accepts: "support" };
    for (const [usesMap, joinsMap, paintName] of [
      [evenUses, evenJoins, painted[0]],
      [oddUses, oddJoins, painted[1]!],
    ] as const) {
      const key = `ring${index + 1}s{sector}`;
      usesMap[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { shape: sectorShape, material: form.material, color: colors[paintName], weight: { type: "allocated" } },
        ports: { base: { frame: identity, accepts: "both" } },
      }));
      joinsMap[key] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("frame", mountPort),
        AutoMovieArchetypePart.ref(key, "base"),
      );
    }
  });

  if (form.surround) {
    parts.surround = {
      shape: { type: "tube", stations: [{ y: 0, inner: faceR, outer: halfW }, { y: layer, inner: faceR, outer: halfW }] },
      frame: toPosZ,
      material: form.material,
      color: colors.surround,
      weight: { type: "allocated" },
    };
  }

  if (form.numbers !== null) {
    const { height: share, wire, order, advance } = form.numbers;
    const tall = AutoMovieArchetypeMeasure.product([share, width]);
    const radius = AutoMovieArchetypeMeasure.product([0.5 * wire, width]);
    const out = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([faceR, halfW])]);
    const level = AutoMovieArchetypeMeasure.sum([depth, AutoMovieArchetypeMeasure.sum([layer, radius])]);
    const figures = new Map<string, Bind<IAutoMoviePartLeaf.Shape>>();
    order.forEach((number, position) => {
      const angle = (-360 * position) / order.length;
      const cos = AutoMovieArchetypeMeasure.cos(angle);
      const sin = AutoMovieArchetypeMeasure.sin(angle);
      Array.from(String(number)).forEach((digit, index, digits) => {
        let shape = figures.get(digit);
        if (shape === undefined) {
          const stations = WIRE_DIGITS[digit];
          if (stations === undefined) return;
          shape = {
            type: "path",
            round: true,
            radius,
            points: stations.map((station) => "at" in station
              ? {
                  x: AutoMovieArchetypeMeasure.product([station.at[0], tall]),
                  y: AutoMovieArchetypeMeasure.product([station.at[1], tall]),
                  z: 0,
                }
              : {
                  center: {
                    x: AutoMovieArchetypeMeasure.product([station.center[0], tall]),
                    y: AutoMovieArchetypeMeasure.product([station.center[1], tall]),
                  },
                  radii: {
                    x: AutoMovieArchetypeMeasure.product([station.radii[0], tall]),
                    y: AutoMovieArchetypeMeasure.product([station.radii[1], tall]),
                  },
                  from: station.from,
                  to: station.to,
                }),
          };
          figures.set(digit, shape);
        }
        const across = AutoMovieArchetypeMeasure.product([
          advance * (index - 0.5 * (digits.length - 1)),
          tall,
        ]);
        const wx = AutoMovieArchetypeMeasure.difference(
          AutoMovieArchetypeMeasure.product([cos, across]),
          AutoMovieArchetypeMeasure.product([sin, out]),
        );
        const wy = AutoMovieArchetypeMeasure.sum([
          middle,
          AutoMovieArchetypeMeasure.sum([
            AutoMovieArchetypeMeasure.product([sin, across]),
            AutoMovieArchetypeMeasure.product([cos, out]),
          ]),
        ]);
        parts[`digit${digit}-${position}-${index}`] = {
          shape,
          frame: AutoMovieArchetypeLocalFrame.turns([wx, wy, level], [{ axis: "z", degrees: angle }]),
          material: "steel",
          color: colors.numbers,
          weight: { type: "drawing" },
        };
      });
    });
  }

  if (form.stand !== null) {
    const stand = form.stand;
    const thick = AutoMovieArchetypeMeasure.product([0.5 * stand.thick, width]);
    const footZ = AutoMovieArchetypeMeasure.product([-1, thick]);
    const lowY = AutoMovieArchetypeMeasure.difference(middle, halfH);
    const topY = AutoMovieArchetypeMeasure.sum([middle, halfH]);
    const ledgeH = AutoMovieArchetypeMeasure.product([stand.ledge, width]);
    const legX = AutoMovieArchetypeMeasure.product([0.5 * stand.apart, width]);

    parts.legLeft = {
      shape: { type: "tube", stations: [{ y: 0, outer: thick }, { y: topY, outer: thick }] },
      at: [legX, 0, footZ],
      material: "wood",
      color: colors.stand,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.cappedPost,
    };
    parts.legRight = {
      shape: { type: "tube", stations: [{ y: 0, outer: thick }, { y: topY, outer: thick }] },
      at: [AutoMovieArchetypeMeasure.product([-1, legX]), 0, footZ],
      material: "wood",
      color: colors.stand,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.cappedPost,
    };
    parts.crossbar = {
      shape: {
        type: "strut",
        radius: thick,
        from: { part: null, offset: { x: AutoMovieArchetypeMeasure.product([-1, legX]), y: middle, z: footZ } },
        to: { part: null, offset: { x: legX, y: middle, z: footZ } },
      },
      material: "wood",
      color: colors.stand,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.bar,
    };
    parts.legBack = {
      shape: {
        type: "strut",
        radius: thick,
        from: { part: null, offset: { x: 0, y: middle, z: footZ } },
        to: {
          part: null,
          offset: {
            x: 0,
            y: thick,
            z: AutoMovieArchetypeMeasure.difference(footZ, AutoMovieArchetypeMeasure.product([stand.back, middle])),
          },
        },
      },
      material: "wood",
      color: colors.stand,
      weight: { type: "allocated" },
    };
    parts.ledge = {
      shape: { type: "box", width, height: ledgeH, depth },
      at: [
        0,
        AutoMovieArchetypeMeasure.difference(lowY, AutoMovieArchetypeMeasure.product([0.5, ledgeH])),
        AutoMovieArchetypeMeasure.product([0.5, depth]),
      ],
      material: "wood",
      color: colors.stand,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.sheetY,
    };
  }

  const groups: IAutoMoviePartAssembly.IGroup[] = divided
    ? [{
        index: "sector",
        count: {
          name: "sectors",
          value: form.sectors,
          least: 2,
          multipleOf: 2,
          reason: "Two colours alternate round a ring.",
        },
        even: { uses: evenUses, joins: evenJoins },
        odd: { uses: oddUses, joins: oddJoins },
      }]
    : [];

  return buildAssembly({
    ...(form.numbers === null ? {} : {
      draw: {
        family: "target",
        units: {},
        distinctLabels: [{ path: ["form", "numbers", "order"], values: form.numbers.order }],
      },
    }),
    parts,
    ports: {
      ...extraPorts,
      face: { frame: AutoMovieArchetypeLocalFrame.facing([0, middle, faceZ], [0, 0, 1], [1, 0, 0]), accepts: "support" },
    },
    sites: {
      face: AutoMovieArchetypeContact.round({
        frame: AutoMovieArchetypeLocalFrame.facing([0, middle, faceZ], [0, 0, 1], [1, 0, 0]),
        radius: faceR,
      }),
    },
    groups,
    totalKg: massKg,
  });
}
