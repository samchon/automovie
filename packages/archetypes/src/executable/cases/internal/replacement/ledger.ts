import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartUse } from "@automovie/interface";

import { readPartProducts } from "../../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDoor } from "../../../../templates/architecture/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeFloorHazardPatch } from "../../../../templates/architecture/AutoMovieArchetypeFloorHazardPatch";
import { AutoMovieArchetypeFrame } from "../../../../templates/mechanisms/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeCourse } from "../../../../templates/mechanisms/AutoMovieArchetypeCourse";
import { AutoMovieArchetypeAshtray } from "../../../../templates/props/AutoMovieArchetypeAshtray";
import { AutoMovieArchetypeBanknote } from "../../../../templates/props/AutoMovieArchetypeBanknote";
import { AutoMovieArchetypeComb } from "../../../../templates/props/AutoMovieArchetypeComb";
import { AutoMovieArchetypeCoasterCar } from "../../../../templates/vehicles/AutoMovieArchetypeCoasterCar";
import { AutoMovieArchetypeWheelHub } from "../../../../templates/vehicles/AutoMovieArchetypeWheelHub";

/** One executable observation of a replacement fixture. */
export interface IExecutedFixture {
  readonly executionId: string;
  readonly errors: readonly { readonly kind: string; readonly path: string; readonly value: unknown }[];
  readonly warnings: readonly { readonly kind: string; readonly path: string; readonly value: unknown }[];
  readonly mass: number | null;
  readonly size: { readonly x: number; readonly y: number; readonly z: number } | null;
  readonly solids: number;
  readonly solidGroups: readonly string[];
}

/** One implemented replacement fixture with its inventory mapping and executable inputs. */
export interface IReplacementFixture {
  readonly id: string;
  readonly target: string | null;
  readonly originalCall: { readonly module: string; readonly exportName: string; readonly method: string } | null;
  readonly currentCall: { readonly module: string; readonly exportName: string; readonly method: string };
  /** The active variant label in the current inventory row. */
  readonly variant: string | null;
  /** The active variant label in the original inventory row. */
  readonly originalVariant: string | null;
  readonly seed: number | null;
  readonly criteria: readonly ("solids" | "bounds" | "ports" | "controls" | "couplings" | "masses" | "clearances" | "findings" | "slot" | "symbolic" | "detail" | "finish" | "scaling")[];
  readonly valid: {
    readonly input: unknown;
    readonly expected: {
      readonly mass?: number;
      readonly width?: number;
      readonly height?: number;
      readonly depth?: number;
      readonly minSolids?: number;
    };
  };
  readonly faulty?: {
    readonly input: unknown;
    readonly expectedFinding: { readonly kind: string; readonly pathIncludes?: string; readonly value?: unknown };
  };
  readonly run: (faulty: boolean) => IExecutedFixture;
}

function observe(id: string, faulty: boolean, build: () => IAutoMoviePartAssembly, seed: number | null): IExecutedFixture {
  const compiler = new AutoMovieCompiler();
  try {
    const use: IAutoMoviePartUse = AutoMovieArchetypePart.use(
      build(),
      seed === null ? {} : { seed },
    );
    const products = readPartProducts(compiler, use);
    return {
      executionId: `${id}:${faulty ? "faulty" : "valid"}`,
      errors: products.errors.map(({ kind, path, value }) => ({ kind, path, value })),
      warnings: products.warnings.map(({ kind, path, value }) => ({ kind, path, value })),
      mass: products.weight?.mass ?? null,
      size: products.bounds?.size ?? null,
      solids: Object.values(products.solids ?? {}).reduce((count, shapes) => count + shapes.length, 0),
      solidGroups: Object.entries(products.solids ?? {}).filter(([, shapes]) => shapes.length > 0).map(([id]) => id),
    };
  } finally {
    compiler.close();
  }
}

function leaf(kg: number): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
      material: "wood",
      weight: { type: "measured", kg },
    },
    ports: { root: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
  });
}

const IDENTITY = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;

function frameFixture(id: string, faulty: boolean, seed: number | null): IExecutedFixture {
  const part = (mount: string): IAutoMoviePartAssembly => AutoMovieArchetypeFrame.part({
    base: "base",
    body: AutoMovieArchetypePart.frame({
      socket: { frame: { xyz: [0.3, 0.2, 0.1], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    }),
    members: {
      unit: {
        part: leaf(0.75),
        demand: { mount },
        at: AutoMovieArchetypePart.ref("base", "socket"),
      },
    },
  });
  return observe(id, faulty, () => part(faulty ? "absent" : "root"), seed);
}

/**
 * Replacement fixtures implemented in this campaign section.
 *
 * Each row is executable and joined to its active inventory call and variant. The
 * inventory records remain the source for the full 603-target / 1,127-row / 1,335-original-variant
 * accounting. Uncovered records stay open in the implementation log until their fixtures are added.
 */
export const REPLACEMENT_FIXTURES: readonly IReplacementFixture[] = [
  {
    id: "coaster-car-track-height",
    target: "AC39:CoasterCar.part",
    originalCall: { module: "environments/AutoMovieArchetypeEnvironmentRide.ts", exportName: "AutoMovieArchetypeEnvironmentRide", method: "coasterCar" },
    currentCall: { module: "templates/vehicles/AutoMovieArchetypeCoasterCar.ts", exportName: "AutoMovieArchetypeCoasterCar", method: "part" },
    variant: "default",
    originalVariant: "default",
    seed: null,
    criteria: ["solids", "bounds"],
    valid: { input: {}, expected: { width: 1.16, depth: 1.58, minSolids: 6 } },
    run: (faulty) => observe("coaster-car-track-height", faulty, () => AutoMovieArchetypeCoasterCar.part(), null),
  },
  {
    id: "ashtray-colour-edit",
    target: "AC36:Ashtray",
    originalCall: { module: "models/props/household/AutoMovieArchetypeAshtray.ts", exportName: "AutoMovieArchetypeAshtray", method: "create" },
    currentCall: { module: "templates/props/AutoMovieArchetypeAshtray.ts", exportName: "AutoMovieArchetypeAshtray", method: "part" },
    variant: "model=nachtmann",
    originalVariant: "model=nachtmann",
    seed: 101,
    criteria: ["solids", "bounds", "masses", "finish", "findings"],
    valid: {
      input: { model: "nachtmann", kg: 0.258, color: "#8fa3ad" },
      expected: { mass: 0.258, width: 0.1, depth: 0.1, minSolids: 1 },
    },
    faulty: {
      input: { model: "nachtmann", diameter: -0.1 },
      expectedFinding: { kind: "range", pathIncludes: "body.part.element.shape", value: "ring" },
    },
    run: (faulty) => observe("ashtray-colour-edit", faulty, () => AutoMovieArchetypeAshtray.part(
      faulty
        ? { model: "nachtmann", diameter: -0.1 }
        : { model: "nachtmann", kg: 0.258, color: "#8fa3ad" },
    ), 101),
  },
  {
    id: "banknote-colour-edit",
    target: "AC37:Banknote",
    originalCall: { module: "models/props/equipment/AutoMovieArchetypeBanknote.ts", exportName: "AutoMovieArchetypeBanknote", method: "create" },
    currentCall: { module: "templates/props/AutoMovieArchetypeBanknote.ts", exportName: "AutoMovieArchetypeBanknote", method: "part" },
    variant: "default",
    originalVariant: "default",
    seed: 113,
    criteria: ["solids", "bounds", "masses", "finish", "findings"],
    valid: {
      input: { colors: { note: "#13579b" } },
      expected: { mass: 0.001, width: 0.156, minSolids: 1 },
    },
    faulty: {
      input: { length: -0.156, colors: { note: "#13579b" } },
      expectedFinding: { kind: "range", pathIncludes: "note.part.element.shape.width", value: -0.156 },
    },
    run: (faulty) => observe("banknote-colour-edit", faulty, () => AutoMovieArchetypeBanknote.part(
      faulty ? { length: -0.156, colors: { note: "#13579b" } } : { colors: { note: "#13579b" } },
    ), 113),
  },
  {
    id: "door-colour-edit",
    target: "AC32:Door",
    originalCall: { module: "models/architecture/building/AutoMovieArchetypeDoor.ts", exportName: "AutoMovieArchetypeDoor", method: "create" },
    currentCall: { module: "templates/architecture/AutoMovieArchetypeDoor.ts", exportName: "AutoMovieArchetypeDoor", method: "part" },
    variant: "kind=hinged",
    originalVariant: "kind=hinged",
    seed: 107,
    criteria: ["solids", "bounds", "masses", "finish", "findings"],
    valid: {
      input: { kind: "hinged", hinge: "left", hardware: "knob", width: 0.9, mass: 20, colors: { leaf: "#13579b" } },
      expected: { mass: 20, width: 1.0, minSolids: 1 },
    },
    faulty: {
      input: { kind: "hinged", hinge: "left", hardware: "knob", width: -0.9, mass: 20 },
      expectedFinding: { kind: "range", pathIncludes: "width", value: -0.9 },
    },
    run: (faulty) => observe("door-colour-edit", faulty, () => AutoMovieArchetypeDoor.part(
      faulty
        ? { kind: "hinged", hinge: "left", hardware: "knob", width: -0.9, mass: 20 }
        : { kind: "hinged", hinge: "left", hardware: "knob", width: 0.9, mass: 20, colors: { leaf: "#13579b" } },
    ), 107),
  },
  {
    id: "floor-hazard-colour-edit",
    target: "AC32:FloorHazardPatch",
    originalCall: { module: "models/architecture/structure/AutoMovieArchetypeFloorHazardPatch.ts", exportName: "AutoMovieArchetypeFloorHazardPatch", method: "create" },
    currentCall: { module: "templates/architecture/AutoMovieArchetypeFloorHazardPatch.ts", exportName: "AutoMovieArchetypeFloorHazardPatch", method: "part" },
    variant: "kind=wetFloorSign",
    originalVariant: "kind=wetFloorSign",
    seed: 109,
    criteria: ["solids", "bounds", "masses", "finish", "findings"],
    valid: {
      input: { kind: "wetFloorSign", width: 0.3, mass: 2.5, colors: { warning: "#13579b" } },
      expected: { mass: 2.5, width: 0.3, minSolids: 1 },
    },
    faulty: {
      input: { kind: "wetFloorSign", width: -0.3, mass: 2.5 },
      expectedFinding: { kind: "range", pathIncludes: "width", value: -0.3 },
    },
    run: (faulty) => observe("floor-hazard-colour-edit", faulty, () => AutoMovieArchetypeFloorHazardPatch.part(
      faulty
        ? { kind: "wetFloorSign", width: -0.3, mass: 2.5 }
        : { kind: "wetFloorSign", width: 0.3, mass: 2.5, colors: { warning: "#13579b" } },
    ), 109),
  },
  {
    id: "comb-detail-invariance",
    target: "AC36:Comb",
    originalCall: { module: "models/props/household/AutoMovieArchetypeComb.ts", exportName: "AutoMovieArchetypeComb", method: "create" },
    currentCall: { module: "templates/props/AutoMovieArchetypeComb.ts", exportName: "AutoMovieArchetypeComb", method: "part" },
    variant: "default",
    originalVariant: "default",
    seed: 103,
    criteria: ["solids", "bounds", "masses", "detail", "findings"],
    valid: {
      input: { teeth: 9, kg: 0.04 },
      expected: { mass: 0.04, minSolids: 1 },
    },
    faulty: {
      input: { teeth: 9, length: -0.133, kg: 0.04 },
      expectedFinding: { kind: "range", pathIncludes: "spine.part.element.shape.depth", value: -0.133 },
    },
    run: (faulty) => observe("comb-detail-invariance", faulty, () => AutoMovieArchetypeComb.part(
      faulty ? { teeth: 9, length: -0.133, kg: 0.04 } : { teeth: 9, kg: 0.04 },
    ), 103),
  },
  {
    id: "wheel-hub-detail-invariance",
    target: "AC31:WheelHub",
    originalCall: { module: "models/vehicles/land/AutoMovieArchetypeWheelHub.ts", exportName: "AutoMovieArchetypeWheelHub", method: "create" },
    currentCall: { module: "templates/vehicles/AutoMovieArchetypeWheelHub.ts", exportName: "AutoMovieArchetypeWheelHub", method: "part" },
    variant: "default",
    originalVariant: "default",
    seed: 127,
    criteria: ["solids", "bounds", "masses", "detail", "findings"],
    valid: {
      input: { mass: 12 },
      expected: { mass: 12, minSolids: 1 },
    },
    faulty: {
      input: { mass: -12 },
      expectedFinding: { kind: "range", pathIncludes: "totalKg", value: -12 },
    },
    run: (faulty) => observe("wheel-hub-detail-invariance", faulty, () => AutoMovieArchetypeWheelHub.part(
      faulty ? { mass: -12 } : { mass: 12 },
    ), 127),
  },
  {
    id: "frame-slot-replacement",
    target: "AC12:Frame.part",
    originalCall: null,
    currentCall: { module: "templates/mechanisms/AutoMovieArchetypeFrame.ts", exportName: "AutoMovieArchetypeFrame", method: "part" },
    variant: "default",
    originalVariant: null,
    seed: null,
    criteria: ["slot", "solids", "bounds", "ports", "masses", "findings"],
    valid: {
      input: { mount: "root", kg: 0.75 },
      expected: { mass: 0.75, minSolids: 1 },
    },
    faulty: {
      input: { mount: "absent", kg: 0.75 },
      expectedFinding: { kind: "reference", pathIncludes: "slot" },
    },
    run: (faulty) => frameFixture("frame-slot-replacement", faulty, null),
  },
  {
    id: "course-scaling",
    target: null,
    originalCall: null,
    currentCall: { module: "templates/mechanisms/AutoMovieArchetypeCourse.ts", exportName: "AutoMovieArchetypeCourse", method: "part" },
    variant: null,
    originalVariant: null,
    seed: 131,
    criteria: ["scaling", "bounds", "masses"],
    valid: {
      input: { count: 4, spacing: 0.2, memberMass: 0.001 },
      expected: { mass: 0.004, width: 0.156 + 3 * 0.2, minSolids: 1 },
    },
    run: (faulty) => observe("course-scaling", faulty, () => AutoMovieArchetypeCourse.part({
      member: AutoMovieArchetypePart.use(AutoMovieArchetypeBanknote.part(), { seed: 131 }),
      course: { shape: { type: "line", along: "x", align: "min" }, count: 4, spacing: 0.2 },
    }), 131),
  },
];

/** Public garment modules absent from the migration records, kept explicit for coverage accounting. */
export const GARMENT_MODULES = [
  "primitives/garment/AutoMovieArchetypeDressing.ts",
  "primitives/garment/AutoMovieArchetypeGarmentClosure.ts",
  "primitives/garment/AutoMovieArchetypeGarmentDraft.ts",
  "primitives/garment/AutoMovieArchetypeGarmentFabric.ts",
  "primitives/garment/AutoMovieArchetypeGarmentMeasure.ts",
  "primitives/garment/AutoMovieArchetypeGarmentPiece.ts",
  "primitives/garment/AutoMovieArchetypeGarmentSeam.ts",
  "primitives/garment/AutoMovieArchetypeGarmentSite.ts",
  "templates/garments/AutoMovieArchetypeCoat.ts",
  "templates/garments/AutoMovieArchetypeDress.ts",
  "templates/garments/AutoMovieArchetypeFootwear.ts",
  "templates/garments/AutoMovieArchetypeHandwear.ts",
  "templates/garments/AutoMovieArchetypeHeadwear.ts",
  "templates/garments/AutoMovieArchetypeHoodie.ts",
  "templates/garments/AutoMovieArchetypeShirt.ts",
  "templates/garments/AutoMovieArchetypeSkirt.ts",
  "templates/garments/AutoMovieArchetypeSock.ts",
  "templates/garments/AutoMovieArchetypeTrousers.ts",
  "templates/garments/AutoMovieArchetypeUnderwear.ts",
] as const;

// Keep the identity constant used by future authored fixtures without changing runtime shape.
export const LEDGER_IDENTITY = IDENTITY;
