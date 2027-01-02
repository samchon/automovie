import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDualDetail } from "../../../../internal/test/archetypes/assertPartDualDetail";
import { readPartFindings } from "../../../../internal/test/part-changes/readPartFindings";
import { comparePartProducts } from "../../../../internal/test/part-changes/comparePartProducts";
import { readPartProducts } from "../../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDoor } from "../../../../templates/architecture/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeFloorHazardPatch } from "../../../../templates/architecture/AutoMovieArchetypeFloorHazardPatch";
import { AutoMovieArchetypeAshtray } from "../../../../templates/props/AutoMovieArchetypeAshtray";
import { AutoMovieArchetypeBanknote } from "../../../../templates/props/AutoMovieArchetypeBanknote";
import { AutoMovieArchetypeComb } from "../../../../templates/props/AutoMovieArchetypeComb";
import { AutoMovieArchetypeWheelHub } from "../../../../templates/vehicles/AutoMovieArchetypeWheelHub";
import { comparePartPhysics } from "../comparePartPhysics";

interface ISpecimen {
  readonly key: string;
  readonly name: string;
  readonly owner: "AC31" | "AC32" | "AC36" | "AC37";
  readonly target: string;
  readonly detail: "low-and-high" | "low-only";
  readonly seed: number;
  readonly build: () => IAutoMoviePartAssembly;
}

const SPECIMENS: readonly ISpecimen[] = [
  { key: "ashtray", name: "Ashtray", owner: "AC36", target: "AC36:Ashtray", detail: "low-and-high", seed: 11,
    build: () => AutoMovieArchetypeAshtray.part({ model: "nachtmann" }) },
  { key: "banknote", name: "Banknote", owner: "AC37", target: "AC37:Banknote", detail: "low-only", seed: 17,
    build: () => AutoMovieArchetypeBanknote.part() },
  { key: "door", name: "Door", owner: "AC32", target: "AC32:Door", detail: "low-and-high", seed: 23,
    build: () => AutoMovieArchetypeDoor.part({ kind: "hinged", hinge: "left", hardware: "knob" }) },
  { key: "floor-hazard", name: "FloorHazardPatch", owner: "AC32", target: "AC32:FloorHazardPatch", detail: "low-only", seed: 29,
    build: () => AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign" }) },
  { key: "comb", name: "Comb", owner: "AC36", target: "AC36:Comb", detail: "low-and-high", seed: 31,
    build: () => AutoMovieArchetypeComb.part({ teeth: 9, kg: 0.04 }) },
  { key: "wheel-hub", name: "WheelHub", owner: "AC31", target: "AC31:WheelHub", detail: "low-and-high", seed: 37,
    build: () => AutoMovieArchetypeWheelHub.part({ mass: 12 }) },
];

type Finding = { readonly kind: string; readonly path: string; readonly value: unknown; readonly reason: string };

const missing = (path: string, value: string): Finding => ({
  kind: "missing",
  path,
  value,
  reason: `High detail requested on "${value}", but no replacement drawing was supplied. Retaining base surface.`,
});
const roughness = (path: string, value: string, names: string): Finding => ({
  kind: "unsupported",
  path,
  value,
  reason: `Neither the material nor the part states the roughness of ${names}. Drawn with 0.8, which is no measurement.`,
});

const EXPECTED_WARNINGS: Readonly<Record<string, { readonly low: readonly Finding[]; readonly high: readonly Finding[] }>> = {
  ashtray: {
    low: [],
    high: [
      missing("$.root.uses.body", "thing/body"),
      missing("$.root.uses.rim.course", "thing/rim[0]"),
      missing("$.root.uses.rim.course", "thing/rim[1]"),
      missing("$.root.uses.rim.course", "thing/rim[2]"),
      missing("$.root.uses.rim.course", "thing/rim[3]"),
    ],
  },
  banknote: {
    low: [],
    high: [missing("$.root.uses.note", "thing/note")],
  },
  door: {
    low: [roughness("$.root.uses.head.element.roughness", "head", "head, jamb-left, jamb-right, pull-grip, pull-stem, push-grip, push-stem, latchBolt, leaf")],
    high: [
      roughness("$.root.uses.head.element.roughness", "head", "head, jamb-left, jamb-right, pull-grip, pull-stem, push-grip, push-stem, latchBolt, leaf"),
      missing("$.root.uses[\"jamb-left\"]", "thing/jamb-left"),
      missing("$.root.uses.leaf.uses.latch.uses[\"pull-grip\"]", "thing/leaf/latch/pull-grip"),
      missing("$.root.uses.leaf.uses.latch.uses[\"push-grip\"]", "thing/leaf/latch/push-grip"),
    ],
  },
  "floor-hazard": {
    low: [roughness("$.root.uses.back.uses.panel.element.roughness", "panel", "panel, warning, cap, handle, handle-post-left, handle-post-right")],
    high: [
      roughness("$.root.uses.back.uses.panel.element.roughness", "panel", "panel, warning, cap, handle, handle-post-left, handle-post-right"),
      missing("$.root.uses.back.uses.warning", "thing/back/warning"),
      missing("$.root.uses.front.uses.warning", "thing/front/warning"),
      missing("$.root.uses[\"handle-post-left\"]", "thing/handle-post-left"),
      missing("$.root.uses[\"handle-post-right\"]", "thing/handle-post-right"),
    ],
  },
  comb: {
    low: [roughness("$.root.uses.teeth.element.roughness", "teeth", "teeth")],
    high: [roughness("$.root.uses.teeth.element.roughness", "teeth", "teeth")],
  },
  "wheel-hub": { low: [], high: [] },
};

function uniqueWarnings(stages: ReturnType<typeof findingsAt>): Finding[] {
  const out: Finding[] = [];
  for (const stage of [stages.admission, stages.compile, stages.prepare, stages.pose, stages.products])
    for (const warning of stage.warnings) {
      const finding = { kind: warning.kind, path: warning.path, value: warning.value, reason: warning.reason };
      if (!out.some((seen) => JSON.stringify(seen) === JSON.stringify(finding))) out.push(finding);
    }
  return out;
}

function productsAt(part: IAutoMoviePart, detail: "low" | "high", seed: number, state: Readonly<Record<string, number>> = {}) {
  const compiler = new AutoMovieCompiler();
  try {
    return readPartProducts(compiler, AutoMovieArchetypePart.use(part, { detail, seed }), state);
  } finally {
    compiler.close();
  }
}

function findingsAt(part: IAutoMoviePart, detail: "low" | "high", seed: number, state: Readonly<Record<string, number>> = {}) {
  const compiler = new AutoMovieCompiler();
  try {
    return readPartFindings(compiler, AutoMovieArchetypePart.use(part, { detail, seed }), state);
  } finally {
    compiler.close();
  }
}

function followerControls(products: ReturnType<typeof productsAt>): ReadonlySet<string> {
  const names = new Set<string>();
  for (const coupling of products.couplings ?? []) {
    const value = coupling as unknown as {
      readonly follower?: { readonly of?: string };
      readonly type?: string;
      readonly terms?: readonly { readonly coordinate?: { readonly of?: string } }[];
    };
    const of = value.follower?.of ?? (value.type === "sum" ? value.terms?.[0]?.coordinate?.of : undefined);
    if (typeof of === "string") {
      names.add(of);
      names.add(of.split(":").at(-1)!);
    }
  }
  return names;
}

function travelStates(
  rest: Readonly<Record<string, number>>,
  joints: readonly { readonly id: string; readonly axes: readonly { readonly range: readonly [number, number] | null; readonly home?: number }[] }[],
  followers: ReadonlySet<string>,
) {
  const states: Record<string, number>[] = [{ ...rest }];
  for (const joint of joints) {
    if (followers.has(joint.id)) continue;
    const control = Object.keys(rest).find((name) => name === joint.id)
      ?? Object.keys(rest).find((name) => name.toLowerCase().includes(joint.id.toLowerCase()));
    if (control === undefined || followers.has(control)) continue;
    for (const axis of joint.axes) {
      if (axis.range === null || axis.range === undefined) continue;
      const [min, max] = axis.range;
      for (const value of [min, (min + max) / 2, max])
        states.push({ ...rest, [control]: value });
    }
  }
  return states;
}

for (const specimen of SPECIMENS) {
  test(`${specimen.name} keeps every physical product between low and high detail with complete diagnostics`, () => {
    const part = specimen.build();
    const low = productsAt(part, "low", specimen.seed);
    const high = productsAt(part, "high", specimen.seed);
    const lowFindings = findingsAt(part, "low", specimen.seed);
    const highFindings = findingsAt(part, "high", specimen.seed);
    assert.deepEqual([low.errors, high.errors], [[], []]);
    assert.deepEqual([lowFindings.admission.errors, lowFindings.compile.errors, lowFindings.prepare.errors, lowFindings.pose.errors, lowFindings.products.errors], [[], [], [], [], []]);
    assert.deepEqual([highFindings.admission.errors, highFindings.compile.errors, highFindings.prepare.errors, highFindings.pose.errors, highFindings.products.errors], [[], [], [], [], []]);
    const expected = EXPECTED_WARNINGS[specimen.key]!;
    assert.deepEqual(low.warnings, expected.low, `${specimen.name} low warnings`);
    assert.deepEqual(high.warnings, expected.high, `${specimen.name} high warnings`);
    assert.deepEqual(uniqueWarnings(lowFindings), expected.low, `${specimen.name} low staged warnings`);
    assert.deepEqual(uniqueWarnings(highFindings), expected.high, `${specimen.name} high staged warnings`);
    // Physical products, excluding mode diagnostics, must be exactly equal.
    const physical = (product: typeof low) => {
      const { warnings: _warnings, errors: _errors, ...rest } = product;
      return { ...rest, errors: [], warnings: [] };
    };
    const comparison = comparePartProducts(physical(low), physical(high));
    for (const [field, differences] of Object.entries(comparison))
      assert.deepEqual(differences, [], `${specimen.name}: ${field}`);
    const followers = followerControls(low);
    const restControls = Object.fromEntries(
      Object.entries(low.controls ?? {}).filter(([name]) => !followers.has(name)),
    );
    for (const state of travelStates(restControls, low.joints ?? [], followers)) {
      const lowAt = productsAt(part, "low", specimen.seed, state);
      const highAt = productsAt(part, "high", specimen.seed, state);
      assert.deepEqual([lowAt.errors, highAt.errors], [[], []]);
      const at = comparePartProducts(physical(lowAt), physical(highAt));
      for (const [field, differences] of Object.entries(at))
        assert.deepEqual(differences, [], `${specimen.name} at ${JSON.stringify(state)}: ${field}`);
      const physicalFindings = comparePartPhysics({
        key: specimen.key,
        owner: specimen.owner,
        target: specimen.target,
        lowProps: lowAt.weight,
        highProps: highAt.weight,
        lowJoints: lowAt.joints ?? [],
        highJoints: highAt.joints ?? [],
        lowSites: lowAt.sites ?? [],
        highSites: highAt.sites ?? [],
        lowSolids: lowAt.solids ?? {},
        highSolids: highAt.solids ?? {},
        lowFindings: lowAt.errors.map((finding) => ({ severity: "error" as const, ...finding })),
        highFindings: highAt.errors.map((finding) => ({ severity: "error" as const, ...finding })),
      });
      assert.deepEqual(physicalFindings, [], `${specimen.name} at ${JSON.stringify(state)}`);
    }
    // The inventory's low-and-high targets promise a high surface; low-only targets report the
    // expected missing high-detail diagnostics above and make no high-surface promise.
    if (specimen.detail === "low-and-high") assertPartDualDetail({ [specimen.key]: part });
    else assert.ok(expected.high.some((finding) => finding.kind === "missing"), specimen.key);
  });
}
