import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

interface IPolearmRecord {
  readonly length?: number;
  readonly diameter?: number;
  readonly headLength?: number;
  readonly headWidth?: number;
  readonly mass?: number;
}

const POLEARM_FORMS = {
  staff: { head: false, length: 2.25, mass: 1.4, headLength: 0 },
  spear: { head: true, length: 3.04, mass: 1.93, headLength: 0.54 },
  lance: { head: true, length: 2.76, mass: 2.19, headLength: 0.5 },
} as const;

const POLEARM_MODELS: Readonly<Record<"staff" | "spear" | "lance", Readonly<Record<string, IPolearmRecord>>>> = {
  staff: {},
  spear: {},
  lance: {},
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

/** Declare a staff, spear or lance with its shaft, sites and head. */
export function declarePolearmPart(input: {
  readonly kind?: "staff" | "spear" | "lance";
  readonly model?: string;
  readonly length?: Measure;
  readonly diameter?: Measure;
  readonly headLength?: Measure;
  readonly headWidth?: Measure;
  readonly headMass?: Measure;
  readonly headKg?: Measure;
  readonly gripHeight?: Measure;
  readonly kg?: Measure;
  readonly handle?: unknown;
  readonly head?: unknown;
  readonly colors?: Readonly<Partial<Record<"shaft" | "head", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "spear";
  const form = POLEARM_FORMS[kind];
  const models = POLEARM_MODELS[kind];
  const preset = input.model !== undefined && Object.hasOwn(models, input.model)
    ? models[input.model]
    : undefined;
  const handleSpec = readObject(input.handle);
  const headSpec = readObject(input.head);
  const length = input.length ?? readMeasure(handleSpec, "length") ?? preset?.length ?? form.length;
  const diameter = input.diameter ?? readMeasure(handleSpec, "diameter") ?? preset?.diameter ?? 0.02;
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const headLength = form.head
    ? (input.headLength ?? readMeasure(headSpec, "length") ?? preset?.headLength ?? form.headLength)
    : 0;
  const headWidth = input.headWidth ?? readMeasure(headSpec, "width") ?? preset?.headWidth ?? 0.04;
  const headThickness = readMeasure(headSpec, "thickness") ?? 0.012;
  const headWeight = input.headKg ?? input.headMass ?? readMeasure(headSpec, "kg") ?? readMeasure(headSpec, "mass");
  const shaftMaterial = typeof handleSpec?.material === "string" ? handleSpec.material : "wood";
  const headMaterial = typeof headSpec?.material === "string" ? headSpec.material : "steel";
  const shaftLength = AutoMovieArchetypeMeasure.difference(length, headLength);
  const colors = {
    shaft: input.colors?.shaft ?? "#8a6a44",
    head: input.colors?.head ?? "#8a8d91",
  };
  const parts: Record<string, Part> = {
    shaft: {
      shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: shaftLength, outer: radius }] },
      material: shaftMaterial, color: colors.shaft, weight: { type: "allocated" },
    },
  };
  if (headLength !== 0) {
    parts.head = {
      shape: { type: "box", width: headWidth, height: headLength, depth: headThickness },
      at: [0, AutoMovieArchetypeMeasure.sum([shaftLength, AutoMovieArchetypeMeasure.product([0.5, headLength])]), 0],
      material: headMaterial, color: colors.head,
      weight: headWeight === undefined ? { type: "allocated" } : { type: "measured", kg: headWeight },
    };
  }
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.ISurface, string>> = {
    butt: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]),
    }),
    point: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, length, 0], [0, 1, 0], [1, 0, 0]),
    }),
    shaftGrip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, shaftLength]), 0], [0, 0, -1], [0, 1, 0]),
      length: shaftLength,
      radius,
    }),
    tip: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, length, 0], [0, 1, 0], [1, 0, 0]),
    }),
  };
  const gripHeight = input.gripHeight ?? readMeasure(handleSpec, "gripHeight");
  if (gripHeight !== undefined || kind === "lance") {
    const gripY = gripHeight ?? AutoMovieArchetypeMeasure.product([0.5, shaftLength]);
    sites.grip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, gripY, 0], [0, 0, -1], [0, 1, 0]),
      length: 0.15,
      radius,
    });
  }
  return buildAssembly({
    parts,
    sites,
    totalKg: input.kg ?? preset?.mass ?? form.mass,
  });
}
