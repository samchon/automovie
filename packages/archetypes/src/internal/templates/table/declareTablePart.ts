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
const SIZES: Readonly<Partial<Record<AutoMovieArchetypeTable.Kind, Readonly<Record<string, Readonly<Partial<Record<Dimension, number>>>>>>>> = {
  serviceCounter: { length30: { length: 30 * INCH }, length36: { length: 36 * INCH }, length50: { length: 50 * INCH } },
  pupilDesk: Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`height${19 + i}`, { height: (19 + i) * INCH }])),
};

/** Declare a top at its height and the legs, pedestals or hollow base that carry it. */
export function declareTablePart(params: AutoMovieArchetypeTable.IPartParams = {}): IAutoMoviePartAssembly {
  const { kind = "dining", form, size: name, mass, drawings, ...stated } = params;
  const support = form?.support ?? FORMS[kind];
  const like: AutoMovieArchetypeTable.Kind = form === undefined ? kind : ALIKE[support];
  const { mass: usual, ...ref } = REFERENCE[like];
  const listed = SIZES[like] ?? { only: {} };
  const standard = like === "serviceCounter" ? "length36" : like === "pupilDesk" ? "height25" : "only";
  const figures = listed[name ?? standard] ?? listed[standard] ?? {};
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
    const id = `body-${key}`;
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
  if (support === "legs") {
    const radius = AutoMovieArchetypeMeasure.product([0.5, merged.leg]);
    const cx = AutoMovieArchetypeMeasure.difference(x, merged.legInset);
    const cz = AutoMovieArchetypeMeasure.difference(z, merged.legInset);
    const legDrawing = drawings?.["body-leg"];
    uses["body-leg"] = AutoMovieArchetypePart.repeat(
      AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          ...oak,
          shape: { type: "tube", stations: [{ y: 0, outer: radius, inner: 0 }, { y: under, outer: radius, inner: 0 }] },
          weight: { type: "allocated", share: 0.25 },
        },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
        ...(legDrawing === undefined ? {} : { drawing: legDrawing }),
      })),
      [{ key: "frontLeft" }, { key: "frontRight" }, { key: "rearLeft" }, { key: "rearRight" }],
    );
    for (const [copy, sx, sz] of [
      ["frontLeft", cx, cz],
      ["frontRight", AutoMovieArchetypeMeasure.product([-1, cx]), cz],
      ["rearLeft", cx, AutoMovieArchetypeMeasure.product([-1, cz])],
      ["rearRight", AutoMovieArchetypeMeasure.product([-1, cx]), AutoMovieArchetypeMeasure.product([-1, cz])],
    ] as const) {
      const mount = `solid-leg-${copy}`;
      bodyPorts[mount] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([sx, 0, sz], [0, 0, 0, 1]), "support");
      joins[`body-leg-${copy}`] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("body", mount),
        AutoMovieArchetypePart.ref("body-leg", "origin", copy),
      );
    }
  } else if (support === "pedestals") {
    const outer = AutoMovieArchetypeMeasure.difference(x, merged.pedestalInset);
    const inner = AutoMovieArchetypeMeasure.difference(outer, merged.pedestalWidth);
    const half = AutoMovieArchetypeMeasure.product([0.5, merged.pedestalDepth]);
    const negHalf = AutoMovieArchetypeMeasure.product([-1, half]);
    addCase("pedestalLeft", [inner, 0, negHalf], [outer, under, half], merged.panel, 0.4);
    addCase("pedestalRight", [AutoMovieArchetypeMeasure.product([-1, outer]), 0, negHalf], [AutoMovieArchetypeMeasure.product([-1, inner]), under, half], merged.panel, 0.4);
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

  const drawn = like === "serviceCounter"
    ? AutoMovieArchetypeDraw.draw({ family: like, units: {}, choices: { size: AutoMovieArchetypeDraw.choice<string, "length30" | "length36" | "length50">({
        value: name as "length30" | "length36" | "length50",
        options: { length30: {}, length36: {}, length50: {} },
      }) } })
    : AutoMovieArchetypeDraw.draw({ family: like, units: {}, choices: { size: AutoMovieArchetypeDraw.choice<string, "height19" | "height20" | "height21" | "height22" | "height23" | "height24" | "height25" | "height26" | "height27" | "height28" | "height29" | "height30" | "height31">({
        value: name as "height19" | "height20" | "height21" | "height22" | "height23" | "height24" | "height25" | "height26" | "height27" | "height28" | "height29" | "height30" | "height31",
        options: {
          height19: {}, height20: {}, height21: {}, height22: {}, height23: {},
          height24: {}, height25: {}, height26: {}, height27: {}, height28: {},
          height29: {}, height30: {}, height31: {},
        },
      }) } });

  uses.body = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.frame(bodyPorts, bodySites),
    name === undefined ? undefined : {
      draw: drawn,
    },
  );

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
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
