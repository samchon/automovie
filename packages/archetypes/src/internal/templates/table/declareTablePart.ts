import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeTable } from "../../../templates/furniture/AutoMovieArchetypeTable";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Dimension = Exclude<AutoMovieArchetypeTable.Dimension, "mass">;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const INCH: number = AutoMovieArchetypeUnits.INCH;
const TOP_REF = { top: 0.04, perchDepth: 0.15 } as const;
const LEGS_REF = { ...TOP_REF, leg: 0.05, legInset: 0.05, gripInset: 0.03, gripOffset: 0.1 } as const;
const ALIKE = { legs: "dining", pedestals: "altar", base: "counter" } as const;
const FORMS: Readonly<Record<AutoMovieArchetypeTable.Kind, AutoMovieArchetypeTable.IForm["support"]>> = {
  dining: "legs", desk: "legs", counter: "base", coffee: "legs", bar: "base",
  serviceCounter: "base", workbench: "legs", pupilDesk: "legs", altar: "pedestals",
};
const REFERENCE: Readonly<Record<AutoMovieArchetypeTable.Kind, Readonly<{ mass: number } & Partial<Record<Dimension, number>>>>> = {
  dining: { ...LEGS_REF, height: 29 * INCH, length: 1.2, depth: 0.8, mass: 34 },
  desk: { ...LEGS_REF, height: 0.74, depth: 0.8, length: 1.2, mass: 30 },
  counter: { ...TOP_REF, height: 0.914, depth: 0.635, knee: 0.05, panel: 0.018, length: 1.8, mass: 65 },
  coffee: { ...LEGS_REF, length: 1.05, depth: 0.5, height: 0.45, mass: 18 },
  bar: { ...TOP_REF, height: 1.067, depth: 0.94, knee: 0.305, panel: 0.018, length: 1.8, mass: 79 },
  serviceCounter: { ...TOP_REF, height: 36 * INCH, depth: 30 * INCH, knee: 0.05, panel: 0.018, mass: 90 },
  workbench: { ...LEGS_REF, height: 0.92, length: 1.2, depth: 0.635, mass: 50 },
  pupilDesk: { ...LEGS_REF, top: (5 / 8) * INCH, length: 24 * INCH, depth: 18 * INCH, mass: 33 * AutoMovieArchetypeUnits.POUND },
  altar: {
    ...TOP_REF, height: 40 * INCH, length: 72 * INCH, depth: 30 * INCH,
    pedestalWidth: 0.36, pedestalDepth: 0.53, pedestalInset: 0.05, panel: 0.025, gripInset: 0.03, gripOffset: 0.1, mass: 145,
  },
};
const PUPIL_DESK_HEIGHTS = {
  height19: { height: 19 * INCH },
  height20: { height: 20 * INCH },
  height21: { height: 21 * INCH },
  height22: { height: 22 * INCH },
  height23: { height: 23 * INCH },
  height24: { height: 24 * INCH },
  height25: { height: 25 * INCH },
  height26: { height: 26 * INCH },
  height27: { height: 27 * INCH },
  height28: { height: 28 * INCH },
  height29: { height: 29 * INCH },
  height30: { height: 30 * INCH },
  height31: { height: 31 * INCH },
} as const;
const SIZES: Readonly<Partial<Record<AutoMovieArchetypeTable.Kind, Readonly<Record<string, Readonly<Partial<Record<Dimension, number>>>>>>>> = {
  serviceCounter: { length30: { length: 30 * INCH }, length36: { length: 36 * INCH }, length50: { length: 50 * INCH } },
  pupilDesk: PUPIL_DESK_HEIGHTS,
};

/** Declare a top at its height and the legs, pedestals or hollow base that carry it. */
export function declareTablePart(params: AutoMovieArchetypeTable.IPartParams = {}): IAutoMoviePartAssembly {
  const { kind = "dining", form, size: name, mass, drawings, ...stated } = params;
  const catalogue = name !== undefined && name !== "specimen" ? name : undefined;
  const support = form?.support ?? FORMS[kind];
  const like: AutoMovieArchetypeTable.Kind = form === undefined ? kind : ALIKE[support];
  const { mass: usual, ...ref } = REFERENCE[like];
  const listed = SIZES[like] ?? { only: {} };
  const standard = like === "serviceCounter" ? "length36" : like === "pupilDesk" ? "height25" : "only";
  const figures = listed[catalogue ?? standard] ?? listed[standard] ?? {};
  const merged = { ...ref, ...figures } as Record<Dimension, Measure>;
  for (const key of Object.keys(stated) as Dimension[]) {
    const val = stated[key];
    if (val !== undefined) merged[key] = val;
  }

  const { length, depth, height, top, perchDepth } = merged;
  const under: Measure = AutoMovieArchetypeMeasure.difference(height, top);
  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
  const negX: Measure = AutoMovieArchetypeMeasure.product([-1, x]);
  const z: Measure = AutoMovieArchetypeMeasure.product([0.5, depth]);
  const negZ: Measure = AutoMovieArchetypeMeasure.product([-1, z]);
  const oak = AutoMovieArchetypeMatter.weighed("oak");

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};

  const addBlock = (key: string, low: Point, high: Point, share: number): void => {
    const id = key;
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...oak,
        shape: {
          type: "box",
          width: AutoMovieArchetypeMeasure.difference(high[0], low[0]),
          height: AutoMovieArchetypeMeasure.difference(high[1], low[1]),
          depth: AutoMovieArchetypeMeasure.difference(high[2], low[2]),
        },
        weight: { type: "allocated", share },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    const mount = `solid-${key}`;
    bodyPorts[mount] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[0], high[0]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[1], high[1]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[2], high[2]])]),
      ], [0, 0, 0, 1]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", mount), AutoMovieArchetypePart.ref(id, "origin"));
  };

  const addCase = (prefix: string, low: Point, high: Point, wall: Measure, share: number): void => {
    const [west, floor, rear] = low;
    const [east, crown, fore] = high;
    const right = AutoMovieArchetypeMeasure.sum([west, wall]);
    const left = AutoMovieArchetypeMeasure.difference(east, wall);
    const back = AutoMovieArchetypeMeasure.sum([rear, wall]);
    const front = AutoMovieArchetypeMeasure.difference(fore, wall);
    addBlock(`${prefix}Left`, [left, floor, rear], [east, crown, fore], share);
    addBlock(`${prefix}Right`, [west, floor, rear], [right, crown, fore], share);
    addBlock(`${prefix}Back`, [right, floor, rear], [left, crown, back], share);
    addBlock(`${prefix}Front`, [right, floor, front], [left, crown, fore], share);
    addBlock(`${prefix}Bottom`, [right, floor, back], [left, AutoMovieArchetypeMeasure.sum([floor, wall]), front], share);
    addBlock(`${prefix}Roof`, [right, AutoMovieArchetypeMeasure.difference(crown, wall), back], [left, crown, front], share);
  };

  const addSite = (key: string, site: Site): void => {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    const ref = AutoMovieArchetypePart.ref("body", key);
    ports[key] = ref;
    sites[key] = ref;
  };

  addBlock("top", [negX, under, negZ], [x, height, z], 3);
  const legIds = ["leg-frontLeft", "leg-frontRight", "leg-rearLeft", "leg-rearRight"] as const;
  if (support === "legs") {
    const radius = AutoMovieArchetypeMeasure.product([0.5, merged.leg]);
    const cx = AutoMovieArchetypeMeasure.difference(x, merged.legInset);
    const cz = AutoMovieArchetypeMeasure.difference(z, merged.legInset);
    const legLeaf = AutoMovieArchetypePart.leaf({
      element: {
        ...oak,
        shape: { type: "tube", stations: [{ y: 0, outer: radius, inner: 0 }, { y: under, outer: radius, inner: 0 }] },
        weight: { type: "allocated", share: 0.25 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    });
    for (const [copy, sx, sz] of [
      ["frontLeft", cx, cz],
      ["frontRight", AutoMovieArchetypeMeasure.product([-1, cx]), cz],
      ["rearLeft", cx, AutoMovieArchetypeMeasure.product([-1, cz])],
      ["rearRight", AutoMovieArchetypeMeasure.product([-1, cx]), AutoMovieArchetypeMeasure.product([-1, cz])],
    ] as const) {
      const legId = `leg-${copy}`;
      const legDrawing = drawings?.[legId] ?? drawings?.["leg"];
      uses[legId] = AutoMovieArchetypePart.use(
        legDrawing === undefined ? legLeaf : { ...legLeaf, drawing: legDrawing },
      );
      const mount = `solid-leg-${copy}`;
      bodyPorts[mount] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([sx, 0, sz], [0, 0, 0, 1]), "support");
      joins[`leg-${copy}`] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("body", mount),
        AutoMovieArchetypePart.ref(legId, "origin"),
      );
    }
  } else if (support === "pedestals") {
    const outer = AutoMovieArchetypeMeasure.difference(x, merged.pedestalInset);
    const inner = AutoMovieArchetypeMeasure.difference(outer, merged.pedestalWidth);
    const half = AutoMovieArchetypeMeasure.product([0.5, merged.pedestalDepth]);
    const negHalf = AutoMovieArchetypeMeasure.product([-1, half]);
    addCase("pedestal-left", [inner, 0, negHalf], [outer, under, half], merged.panel, 0.4);
    addCase("pedestal-right", [AutoMovieArchetypeMeasure.product([-1, outer]), 0, negHalf], [AutoMovieArchetypeMeasure.product([-1, inner]), under, half], merged.panel, 0.4);
  } else {
    addCase("base", [negX, 0, negZ], [x, under, AutoMovieArchetypeMeasure.difference(z, merged.knee)], merged.panel, 0.6);
  }

  addSite("top", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, height, 0], [0, 1, 0], [1, 0, 0]), width: length, depth }));
  addSite("stack", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, height, 0], [0, 1, 0], [1, 0, 0]), width: length, depth }));
  addSite("face", AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([0, height, z], [0, 1, 0], [1, 0, 0]), length }));
  addSite("back", AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([0, height, negZ], [0, 1, 0], [-1, 0, 0]), length }));
  addSite("left", AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([x, height, 0], [0, 1, 0], [0, 0, -1]), length: depth }));
  addSite("right", AutoMovieArchetypeContact.edge({ frame: AutoMovieArchetypeLocalFrame.facing([negX, height, 0], [0, 1, 0], [0, 0, 1]), length: depth }));
  addSite("perchEdge", AutoMovieArchetypeContact.seat({ frame: AutoMovieArchetypeLocalFrame.quaternion([0, height, z], [0, 0, 0, 1]), width: length, depth: perchDepth }));

  if (support !== "base") {
    const middle = AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([0.5, top]));
    const free = AutoMovieArchetypeMeasure.product([2, merged.gripOffset]);
    const gx = support === "legs"
      ? AutoMovieArchetypeMeasure.difference(x, merged.gripInset)
      : AutoMovieArchetypeMeasure.difference(x, merged.gripOffset);
    const gz = support === "legs"
      ? AutoMovieArchetypeMeasure.difference(z, AutoMovieArchetypeMeasure.sum([merged.legInset, merged.gripOffset]))
      : AutoMovieArchetypeMeasure.difference(z, merged.gripInset);
    const along: readonly [number, number, number] = support === "legs" ? [0, 0, 1] : [1, 0, 0];
    for (const [key, side, end] of [
      ["frontLeftGrip", 1, 1],
      ["frontRightGrip", -1, 1],
      ["rearLeftGrip", 1, -1],
      ["rearRightGrip", -1, -1],
    ] as const) {
      addSite(key, AutoMovieArchetypeContact.ledge({
        frame: AutoMovieArchetypeLocalFrame.facing(
          [AutoMovieArchetypeMeasure.product([side, gx]), middle, AutoMovieArchetypeMeasure.product([end, gz])],
          [0, -1, 0],
          along,
        ),
        length: free,
        thickness: top,
      }));
    }
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));

  const TABLE_KIND_KEYS: Readonly<Record<AutoMovieArchetypeTable.Kind, readonly Dimension[]>> = {
    dining: ["height", "length", "depth", "top", "perchDepth", "leg", "legInset", "gripInset", "gripOffset"],
    desk: ["height", "length", "depth", "top", "perchDepth", "leg", "legInset", "gripInset", "gripOffset"],
    coffee: ["height", "length", "depth", "top", "perchDepth", "leg", "legInset", "gripInset", "gripOffset"],
    workbench: ["height", "length", "depth", "top", "perchDepth", "leg", "legInset", "gripInset", "gripOffset"],
    pupilDesk: ["height", "length", "depth", "top", "perchDepth", "leg", "legInset", "gripInset", "gripOffset"],
    counter: ["height", "length", "depth", "top", "perchDepth", "knee", "panel"],
    bar: ["height", "length", "depth", "top", "perchDepth", "knee", "panel"],
    serviceCounter: ["height", "length", "depth", "top", "perchDepth", "knee", "panel"],
    altar: ["height", "length", "depth", "top", "perchDepth", "pedestalWidth", "pedestalDepth", "pedestalInset", "panel", "gripInset", "gripOffset"],
  };
  const foreignTable: Partial<Record<Dimension, number>> = {};
  if (form === undefined) {
    const own = new Set<string>(TABLE_KIND_KEYS[kind]);
    for (const [key, value] of Object.entries(stated)) {
      if (typeof value === "number" && !own.has(key) && key in REFERENCE.dining || (typeof value === "number" && !own.has(key) && Object.values(TABLE_KIND_KEYS).some((list) => list.includes(key as Dimension)))) {
        foreignTable[key as Dimension] = value;
      }
    }
  }
  const sizeChoice = catalogue === undefined
    ? undefined
    : like === "serviceCounter"
      ? AutoMovieArchetypeDraw.choice<Dimension, "length30" | "length36" | "length50">({
          value: catalogue as "length30" | "length36" | "length50",
          options: {
            length30: { figures: { length: 30 * INCH } },
            length36: { figures: { length: 36 * INCH } },
            length50: { figures: { length: 50 * INCH } },
          },
        })
      : AutoMovieArchetypeDraw.choice<Dimension, "height19" | "height20" | "height21" | "height22" | "height23" | "height24" | "height25" | "height26" | "height27" | "height28" | "height29" | "height30" | "height31">({
          value: catalogue as "height19" | "height20" | "height21" | "height22" | "height23" | "height24" | "height25" | "height26" | "height27" | "height28" | "height29" | "height30" | "height31",
          options: {
            height19: { figures: PUPIL_DESK_HEIGHTS.height19 },
            height20: { figures: PUPIL_DESK_HEIGHTS.height20 },
            height21: { figures: PUPIL_DESK_HEIGHTS.height21 },
            height22: { figures: PUPIL_DESK_HEIGHTS.height22 },
            height23: { figures: PUPIL_DESK_HEIGHTS.height23 },
            height24: { figures: PUPIL_DESK_HEIGHTS.height24 },
            height25: { figures: PUPIL_DESK_HEIGHTS.height25 },
            height26: { figures: PUPIL_DESK_HEIGHTS.height26 },
            height27: { figures: PUPIL_DESK_HEIGHTS.height27 },
            height28: { figures: PUPIL_DESK_HEIGHTS.height28 },
            height29: { figures: PUPIL_DESK_HEIGHTS.height29 },
            height30: { figures: PUPIL_DESK_HEIGHTS.height30 },
            height31: { figures: PUPIL_DESK_HEIGHTS.height31 },
          },
        });
  const kindChoice = Object.keys(foreignTable).length === 0
    ? undefined
    : {
        value: kind,
        options: Object.fromEntries(
          (Object.keys(TABLE_KIND_KEYS) as AutoMovieArchetypeTable.Kind[]).map((k) => [
            k,
            {
              limits: Object.fromEntries(
                TABLE_KIND_KEYS[k].map((dim) => [
                  dim,
                  AutoMovieArchetypeDraw.limitRange("m", 0, null, `A ${k} has a ${dim}.`, { open: "minimum" /* absent dimensions stay optional */ }),
                ]),
              ),
            },
          ]),
        ),
      };

  const tableKeys = (support === "legs"
    ? ["height", "top", "depth", "perchDepth", "legInset", "gripOffset"]
    : support === "base"
      ? ["height", "top", "depth", "perchDepth", "knee", "panel", "length"]
      : ["height", "top", "depth", "perchDepth", "pedestalWidth", "pedestalDepth", "panel", "gripInset", "length", "gripOffset"]
  ) as readonly Dimension[];
  const tableFixed: Partial<Record<Dimension, number>> = {};
  for (const key of tableKeys) {
    const val = merged[key];
    if (typeof val === "number") tableFixed[key] = val;
  }
  const hasFitInputs = Object.keys(tableFixed).length === tableKeys.length;
  const tableUnits = Object.fromEntries(tableKeys.map((key) => [key, "m" as const])) as Record<Dimension, "m">;
  const tableConstraints = [
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { height: 1, top: -1 },
      minimum: 0,
      reason: "Something stands under the top.",
    }),
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { depth: 1, perchDepth: -1 },
      minimum: 0,
      reason: "A person perches on the top.",
    }),
    ...(support === "legs"
      ? [
          AutoMovieArchetypeDraw.constraint<Dimension>({
            terms: { depth: 1, legInset: -2, gripOffset: -2 },
            minimum: 0,
            reason: "The front and the rear grips of a side lie between its legs.",
          }),
        ]
      : support === "base"
        ? [
            AutoMovieArchetypeDraw.constraint<Dimension>({
              terms: { depth: 1, knee: -1, panel: -2 },
              minimum: 0,
              reason: "The base is hollow behind the knee room.",
            }),
            AutoMovieArchetypeDraw.constraint<Dimension>({
              terms: { length: 1, panel: -2 },
              minimum: 0,
              reason: "The base is hollow between its ends.",
            }),
          ]
        : [
            AutoMovieArchetypeDraw.constraint<Dimension>({
              terms: { pedestalWidth: 1, panel: -2 },
              minimum: 0,
              reason: "A pedestal is hollow across.",
            }),
            AutoMovieArchetypeDraw.constraint<Dimension>({
              terms: { pedestalDepth: 1, panel: -2 },
              minimum: 0,
              reason: "A pedestal is hollow from front to back.",
            }),
            AutoMovieArchetypeDraw.constraint<Dimension>({
              terms: { depth: 1, pedestalDepth: -1, gripInset: -2 },
              minimum: 0,
              reason: "The grips lie on edges that reach past the pedestals.",
            }),
            AutoMovieArchetypeDraw.constraint<Dimension>({
              terms: { length: 1, gripOffset: -2 },
              minimum: 0,
              reason: "The left and the right grips lie apart.",
            }),
          ]),
  ];

  const statedNumeric: Partial<Record<Dimension, number>> = { ...foreignTable };
  if (typeof stated.height === "number") statedNumeric.height = stated.height;
  if (typeof stated.length === "number") statedNumeric.length = stated.length;
  const mergedFixed: Partial<Record<Dimension, number>> = {
    ...(hasFitInputs ? tableFixed : {}),
    ...statedNumeric,
  };
  const allTableUnits = Object.fromEntries(
    [...new Set([...tableKeys, ...(Object.keys(mergedFixed) as Dimension[])])].map((k) => [k, "m" as const]),
  ) as Record<Dimension, "m">;
  const hasDraw = hasFitInputs || sizeChoice !== undefined || kindChoice !== undefined;
  return AutoMovieArchetypePart.assemble({
    ...(hasDraw
      ? {
          draw: AutoMovieArchetypeDraw.draw<Dimension>({
            family: like,
            units: hasFitInputs ? { ...allTableUnits, ...tableUnits } : allTableUnits,
            fixed: mergedFixed,
            ...(sizeChoice !== undefined || kindChoice !== undefined
              ? {
                  choices: {
                    ...(sizeChoice === undefined ? {} : { size: sizeChoice }),
                    ...(kindChoice === undefined ? {} : { kind: kindChoice }),
                  },
                }
              : {}),
            ...(hasFitInputs ? { constraints: tableConstraints } : {}),
          }),
        }
      : {}),
    base: "body",
    uses,
    joins,
    ports,
    sites,
    relations: support === "legs"
      ? [
          { type: "on", things: [...legIds], of: "top" },
          { type: "apart", things: [...legIds], from: [...legIds] },
        ]
      : support === "pedestals"
        ? [
            { type: "apart",
              things: ["pedestal-leftLeft", "pedestal-leftRight", "pedestal-leftBack", "pedestal-leftFront", "pedestal-leftBottom", "pedestal-leftRoof"],
              from: ["pedestal-rightLeft", "pedestal-rightRight", "pedestal-rightBack", "pedestal-rightFront", "pedestal-rightBottom", "pedestal-rightRoof"] },
          ]
        : [],
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "mirror",
          across: "x",
          pairs: [
            ["left", "right"],
            ...(support === "base" ? [] : [["frontLeftGrip", "frontRightGrip"] as const, ["rearLeftGrip", "rearRightGrip"] as const]),
          ],
        }),
      ],
    },
    totalKg: mass ?? usual,
  });
}
