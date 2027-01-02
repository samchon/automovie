import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

interface ISwordModel {
  readonly bladeLength?: number;
  readonly bladeWidth?: number;
  readonly hiltLength?: number;
  readonly mass?: number;
}

interface ISwordShape {
  readonly double: boolean;
  readonly reverse: boolean;
  readonly curve: number;
  readonly thickness: number;
  readonly narrowing: number;
  readonly thinning: number;
  readonly pointLength: number;
  readonly guardForm: "cross" | "disc" | "cup";
  readonly guard: number;
  readonly guardHeight: number;
  readonly guardWidth: number;
  readonly cupDepth: number;
  readonly grip: number;
  readonly cap: number | null;
  readonly pommel: number;
}

const SWORD_BASE_SHAPE = {
  curve: 0,
  thickness: 0.006,
  narrowing: 0.5,
  thinning: 0.6,
  pointLength: 0.06,
  guardForm: "cross" as const,
  guardHeight: 0.012,
  guardWidth: 0.012,
  cupDepth: 0,
  grip: 0.03,
  cap: null as number | null,
  pommel: 0.025,
};

const SWORD_SHAPES: Readonly<Record<"longsword" | "armingSword" | "sabre" | "katana" | "rapier" | "dagger" | "knife", ISwordShape>> = {
  longsword: { ...SWORD_BASE_SHAPE, double: true, reverse: false, guard: 0.22 },
  armingSword: { ...SWORD_BASE_SHAPE, double: true, reverse: false, guard: 0.18 },
  sabre: { ...SWORD_BASE_SHAPE, double: false, reverse: false, curve: 0.07, thickness: 0.007, guard: 0.1 },
  katana: { ...SWORD_BASE_SHAPE, double: false, reverse: false, curve: 0.018, thickness: 0.007, guardForm: "disc", guard: 0.075, cap: 0.01 },
  rapier: { ...SWORD_BASE_SHAPE, double: true, reverse: false, thickness: 0.006, narrowing: 0.4, pointLength: 0.03, guardForm: "cup", guard: 0.11, cupDepth: 0.045, cap: null },
  dagger: { ...SWORD_BASE_SHAPE, double: true, reverse: true, thickness: 0.005, narrowing: 0.6, thinning: 0.7, pointLength: 0.3, guard: 0.08 },
  knife: { ...SWORD_BASE_SHAPE, double: false, reverse: true, curve: 0, thickness: 0.0045, narrowing: 1, thinning: 1, pointLength: 0.35, guard: 0.05, guardWidth: 0.022, cap: 0.012 },
};

const SWORD_MODELS: Readonly<Record<string, Readonly<Record<string, ISwordModel>>>> = {
  longsword: {
    crecy: { bladeLength: 0.9, bladeWidth: 0.05, hiltLength: 0.237, mass: 1.39 },
    regent: { bladeLength: 0.94, bladeWidth: 0.05, hiltLength: 0.28, mass: 1.59 },
  },
  armingSword: {
    knight: { bladeLength: 0.8, bladeWidth: 0.0524, hiltLength: 0.168, mass: 1.2 },
    poitiers: { bladeLength: 0.7779, bladeWidth: 0.0556, hiltLength: 0.1698, mass: 1.19 },
  },
  sabre: {
    officer: { mass: 0.83 },
    trooper: { mass: 0.96 },
  },
};

function readObject(value: unknown): Readonly<Record<string, unknown>> | undefined {
  return typeof value === "object" && value !== null ? (value as Readonly<Record<string, unknown>>) : undefined;
}

function readMeasure(record: Readonly<Record<string, unknown>> | undefined, key: string): Measure | undefined {
  const value = record?.[key];
  if (typeof value === "number" || (typeof value === "object" && value !== null)) {
    return value as Measure;
  }
  return undefined;
}

/** Declare a sword, sabre, katana, rapier, dagger or knife with model sizing, blade and grip places. */
export function declareSwordPart(input: {
  readonly kind?: "longsword" | "armingSword" | "sabre" | "katana" | "rapier" | "dagger" | "knife";
  readonly model?: string;
  readonly bladeLength?: Measure;
  readonly bladeWidth?: Measure;
  readonly bladeKg?: Measure;
  readonly hiltLength?: Measure;
  readonly kg?: Measure;
  readonly blade?: unknown;
  readonly hilt?: unknown;
  readonly build?: Readonly<Record<string, unknown>>;
  readonly colors?: Readonly<Partial<Record<"blade" | "guard" | "grip" | "pommel", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "longsword";
  const defaults = {
    longsword: { bladeLength: 0.8, bladeWidth: 0.052, hiltLength: 0.168, mass: 1.2 },
    armingSword: { bladeLength: 0.8, bladeWidth: 0.046, hiltLength: 0.168, mass: 1.1 },
    sabre: { bladeLength: 0.7, bladeWidth: 0.04, hiltLength: 0.13, mass: 0.83 },
    katana: { bladeLength: 0.7, bladeWidth: 0.032, hiltLength: 0.265, mass: 1.05 },
    rapier: { bladeLength: 1.0, bladeWidth: 0.026, hiltLength: 0.16, mass: 1.0 },
    dagger: { bladeLength: 0.3, bladeWidth: 0.034, hiltLength: 0.145, mass: 0.35 },
    knife: { bladeLength: 0.18, bladeWidth: 0.03, hiltLength: 0.1236, mass: 0.32 },
  }[kind]!;
  const shape = SWORD_SHAPES[kind];
  const kindModels = SWORD_MODELS[kind];
  const preset = input.model !== undefined && kindModels !== undefined && Object.hasOwn(kindModels, input.model)
    ? kindModels[input.model]
    : undefined;
  const bladeSpec = readObject(input.blade);
  const hiltSpec = readObject(input.hilt);
  const buildSpec = input.build;
  const bladeLength = input.bladeLength ?? readMeasure(bladeSpec, "length") ?? preset?.bladeLength ?? defaults.bladeLength;
  const bladeWidth = input.bladeWidth ?? readMeasure(bladeSpec, "width") ?? preset?.bladeWidth ?? defaults.bladeWidth;
  const hiltLength = input.hiltLength ?? readMeasure(hiltSpec, "length") ?? preset?.hiltLength ?? defaults.hiltLength;
  const thickness = readMeasure(bladeSpec, "thickness") ?? readMeasure(buildSpec, "thickness") ?? shape.thickness;
  const curve = readMeasure(bladeSpec, "curve") ?? readMeasure(buildSpec, "curve") ?? shape.curve;
  const narrowing = readMeasure(bladeSpec, "narrowing") ?? readMeasure(buildSpec, "narrowing") ?? shape.narrowing;
  const thinning = readMeasure(bladeSpec, "thinning") ?? readMeasure(buildSpec, "thinning") ?? shape.thinning;
  const pointLength = readMeasure(bladeSpec, "pointLength") ?? readMeasure(buildSpec, "pointLength") ?? shape.pointLength;
  const guardWidth = readMeasure(hiltSpec, "guard") ?? readMeasure(buildSpec, "guard") ?? shape.guard;
  const guardHeight = readMeasure(hiltSpec, "guardHeight") ?? readMeasure(buildSpec, "guardHeight") ?? shape.guardHeight;
  const guardDepth = readMeasure(hiltSpec, "guardWidth") ?? readMeasure(buildSpec, "guardWidth") ?? shape.guardWidth;
  const cupDepth = readMeasure(hiltSpec, "cupDepth") ?? readMeasure(buildSpec, "cupDepth") ?? shape.cupDepth;
  const gripRadius = AutoMovieArchetypeMeasure.product([0.5, readMeasure(hiltSpec, "grip") ?? readMeasure(buildSpec, "grip") ?? shape.grip]);
  const pommelRadius = AutoMovieArchetypeMeasure.product([0.5, readMeasure(hiltSpec, "pommel") ?? readMeasure(buildSpec, "pommel") ?? shape.pommel]);
  const capHeight = readMeasure(hiltSpec, "cap") ?? readMeasure(buildSpec, "cap") ?? shape.cap;
  const guardForm = hiltSpec?.guardForm === "disc" || hiltSpec?.guardForm === "cup" || hiltSpec?.guardForm === "cross"
    ? hiltSpec.guardForm
    : shape.guardForm;
  const colors = {
    blade: input.colors?.blade ?? "#c9ccd1",
    guard: input.colors?.guard ?? (kind === "katana" ? "#3a3a3a" : "#8a8d91"),
    grip: input.colors?.grip ?? "#4a3324",
    pommel: input.colors?.pommel ?? "#8a8d91",
  };
  const halfHilt = AutoMovieArchetypeMeasure.product([0.5, hiltLength]);
  const guardShape: Part["shape"] = guardForm === "disc"
    ? {
        type: "tube",
        stations: [
          { y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, guardWidth]) },
          { y: guardHeight, outer: AutoMovieArchetypeMeasure.product([0.5, guardWidth]) },
        ],
      }
    : guardForm === "cup"
      ? {
          type: "dome",
          radii: {
            x: AutoMovieArchetypeMeasure.product([0.5, guardWidth]),
            y: cupDepth,
            z: AutoMovieArchetypeMeasure.product([0.5, guardWidth]),
          },
          wall: 0.002,
          latitude: { from: 0, to: 90 },
        }
      : { type: "box", width: guardWidth, height: guardHeight, depth: guardDepth };
  const parts: Record<string, Part> = {
    blade: {
      shape: { type: "box", width: bladeWidth, height: bladeLength, depth: thickness },
      at: [0, AutoMovieArchetypeMeasure.product([0.5, bladeLength]), 0],
      material: "steel", color: colors.blade,
      weight: input.bladeKg === undefined ? { type: "allocated" } : { type: "measured", kg: input.bladeKg },
    },
    bladeTaper: {
      shape: {
        type: "box",
        width: AutoMovieArchetypeMeasure.product([narrowing, bladeWidth]),
        height: pointLength,
        depth: AutoMovieArchetypeMeasure.product([thinning, thickness]),
      },
      at: [curve, AutoMovieArchetypeMeasure.difference(bladeLength, AutoMovieArchetypeMeasure.product([0.5, pointLength])), 0],
      material: "steel", color: colors.blade, weight: { type: "drawing" },
    },
    guard: {
      shape: guardShape,
      at: [0, 0, 0],
      material: "steel", color: colors.guard, weight: { type: "allocated" },
    },
    grip: {
      shape: { type: "tube", stations: [{ y: 0, outer: gripRadius }, { y: hiltLength, outer: gripRadius }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-1, hiltLength]), 0], []),
      material: "wood", color: colors.grip, weight: { type: "allocated" },
    },
    pommel: capHeight !== null
      ? {
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: gripRadius },
              { y: capHeight, outer: gripRadius },
            ],
          },
          frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.sum([hiltLength, capHeight])]), 0], []),
          material: "steel", color: colors.pommel, weight: { type: "allocated" },
        }
      : {
          shape: { type: "sphere", radius: pommelRadius },
          at: [0, AutoMovieArchetypeMeasure.product([-1, hiltLength]), 0],
          material: "steel", color: colors.pommel, weight: { type: "allocated" },
        },
  };
  const fullerSpec = readObject(bladeSpec?.fuller ?? buildSpec?.fuller);
  if (fullerSpec !== undefined) {
    const fullerWidth = readMeasure(fullerSpec, "width") ?? AutoMovieArchetypeMeasure.product([0.25, bladeWidth]);
    const fullerDepth = readMeasure(fullerSpec, "depth") ?? AutoMovieArchetypeMeasure.product([0.2, thickness]);
    const fullerPlace = readMeasure(fullerSpec, "place") ?? 0.4;
    parts.fuller = {
      shape: { type: "box", width: fullerWidth, height: AutoMovieArchetypeMeasure.product([fullerPlace, bladeLength]), depth: fullerDepth },
      at: [0, AutoMovieArchetypeMeasure.product([0.5, fullerPlace, bladeLength]), 0],
      material: "steel", color: colors.guard, weight: { type: "drawing" },
    };
  }
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {
    edge: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, bladeWidth]), AutoMovieArchetypeMeasure.product([0.5, bladeLength]), 0], [1, 0, 0], [0, 1, 0]),
    }),
    flat: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, bladeLength]), AutoMovieArchetypeMeasure.product([0.5, thickness])], [0, 0, 1], [0, 1, 0]),
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([-1, halfHilt]), 0], [0, 0, -1], [0, 1, 0]),
      length: hiltLength,
      radius: gripRadius,
    }),
    tip: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([curve, bladeLength, 0], [0, 1, 0], [1, 0, 0]),
    }),
  };
  if (shape.double) {
    sites.falseEdge = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-0.5, bladeWidth]), AutoMovieArchetypeMeasure.product([0.5, bladeLength]), 0], [-1, 0, 0], [0, 1, 0]),
    });
  }
  if (shape.reverse) {
    sites.reverseGrip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([-1, halfHilt]), 0], [0, 0, -1], [0, -1, 0]),
      length: hiltLength,
      radius: gripRadius,
    });
  }
  return buildAssembly({
    parts,
    sites,
    totalKg: input.kg ?? preset?.mass ?? defaults.mass,
  });
}
