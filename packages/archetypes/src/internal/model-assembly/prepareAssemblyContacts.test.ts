import assert from "node:assert/strict";
import type {
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import type { IArchetypeRoundHull } from "../path-clearance/IArchetypeRoundHull";
import type { IAssemblyContactPart } from "./IAssemblyContactPart";
import type { IAssemblyContactReader } from "./IAssemblyContactReader";
import type { IAssemblyContactRelation } from "./IAssemblyContactRelation";
import type { IAssemblyContactResult } from "./IAssemblyContactResult";
import { prepareAssemblyContactKernel } from "./prepareAssemblyContactKernel";
import { prepareAssemblyContacts } from "./prepareAssemblyContacts";
import { readAssemblyContactPart } from "./readAssemblyContactPart";

function part(id: string, shape: IAutoMoviePrimitiveShape, x: number, y: number = 0): IAutoMovieModelPart {
  return {
    id, name: null, material: null, attachedBone: null,
    geometry: { type: "primitive", shape },
    transform: {
      translation: { x, y, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

function clearance(a: string, b: string, minimum: number = 0): IAssemblyContactRelation {
  return { type: "clearance", a, b, surface: "solid", minimum };
}

function measured(
  result: IAssemblyContactResult | undefined,
): Extract<IAssemblyContactResult, { status: "measured" }> {
  assert.ok(result?.status === "measured");
  return result;
}

describe("prepareAssemblyContacts", (): void => {
  test("equal rims at different placements build one hull per distinct size", (): void => {
    let builds: number = 0;
    const rims: Map<string, IArchetypeRoundHull> = new class extends Map<string, IArchetypeRoundHull> {
      public override set(key: string, value: IArchetypeRoundHull): this {
        ++builds;
        return super.set(key, value);
      }
    }();
    for (const [x, radius] of [[0, 1], [4, 0.5], [8, 1]] as const) {
      const wheel: IAutoMovieModelPart = part(String(x), { type: "cylinder", radius, height: 0.25 }, x);
      const bound: IAssemblyContactPart | string = readAssemblyContactPart(wheel.id, wheel, undefined);
      assert.ok(typeof bound !== "string");
      const kernel: ReturnType<typeof prepareAssemblyContactKernel> = prepareAssemblyContactKernel(bound, rims);
      assert.ok(kernel);
      assert.equal(kernel.contact.bounds(bound.pose).max.x, x + radius);
    }
    assert.equal(builds, 2);
  });

  test("fresh publications rebuild only the primitive whose dimensions changed", (): void => {
    const relations: IAssemblyContactRelation[] = [clearance("a", "b")];
    const read: IAssemblyContactReader = prepareAssemblyContacts(relations);
    for (const [radius, x, preparations] of [[1, 4, 2], [1, 5, 0], [2, 5, 1], [1, 4, 1]] as const) {
      const model: Parameters<IAssemblyContactReader>[0] = {
        archetype: "round",
        parts: [
          part("a", { type: "sphere", radius }, 0),
          part("b", { type: "sphere", radius: 1 }, x),
        ],
        convexCells: new Map(),
      };
      const report: ReturnType<IAssemblyContactReader> = read(model);
      const direct: ReturnType<IAssemblyContactReader> = prepareAssemblyContacts(relations)(model);
      assert.equal(report.preparations, preparations);
      assert.equal(report.measurements, 1);
      // Axis-aligned sphere gaps are exact integers for these placements.
      assert.equal(measured(report.results[0]).contact.distance, measured(direct.results[0]).contact.distance);
      assert.equal(measured(report.results[0]).contact.distance, x - radius - 1);
    }
  });

  test("rejected declarations cannot demand parts, cells or a measurement slot", (): void => {
    const invalid: IAssemblyContactRelation[] = [
      clearance("a", "a"), clearance("a", "b", Infinity),
      { type: "join", a: "a", b: "b", surface: "solid", inset: -1 },
    ];
    const absent: Parameters<IAssemblyContactReader>[0] = {
      archetype: "unused",
      get parts(): never { throw new Error("unused parts"); },
      get convexCells(): never { throw new Error("unused cells"); },
    };
    const reject: IAssemblyContactReader = prepareAssemblyContacts(invalid);
    for (const limit of [0, 1]) {
      const report: ReturnType<IAssemblyContactReader> = reject(absent, limit);
      assert.equal(report.clean, false);
      assert.equal(report.complete, false);
      assert.equal(report.measurements, 0);
      assert.equal(report.preparations, 0);
      assert.deepEqual(report.results.map((row: IAssemblyContactResult): string => row.status),
        ["unsupported", "unsupported", "unsupported"]);
    }
    const a: IAutoMovieModelPart = part("a", { type: "sphere", radius: 1 }, 0);
    const b: IAutoMovieModelPart = part("b", { type: "sphere", radius: 1 }, 3);
    const mixed: IAssemblyContactReader = prepareAssemblyContacts([...invalid, clearance("b", "a")]);
    const report: ReturnType<IAssemblyContactReader> = mixed({
      archetype: "round", parts: [a, b], convexCells: new Map(),
    }, 1);
    assert.equal(report.measurements, 1);
    // Unit spheres with centres three metres apart have an exact one-metre gap.
    assert.ok(Object.is(measured(report.results[3]).contact.distance, 1));
    const duplicate: ReturnType<IAssemblyContactReader> = mixed({
      archetype: "round", parts: [a, a],
      get convexCells(): never { throw new Error("no unique binding"); },
    });
    const issue: IAssemblyContactResult = duplicate.results[3]!;
    assert.ok(issue.status === "unsupported");
    assert.deepEqual(issue.reasons, ["Missing part b", "Ambiguous part a"]);
  });

  test("exhaustive sphere pairs separate box candidates from signed surface gaps in both orders", (): void => {
    const shape: IAutoMoviePrimitiveShape = { type: "sphere", radius: 0.5 };
    const parts: IAutoMovieModelPart[] = [
      part("left/body", shape, 0), part("right/body", shape, 0.8, 0.8),
      part("constructor", shape, 1), part("__proto__", shape, 1 + 2 ** -30),
      part("inside", { type: "sphere", radius: 0.125 }, 0),
    ];
    const relations: IAssemblyContactRelation[] = [];
    for (const a of parts)
      for (const b of parts)
        if (a !== b) relations.push(clearance(a.id, b.id));
    const reader: IAssemblyContactReader = prepareAssemblyContacts(relations);
    const model: Parameters<IAssemblyContactReader>[0] = {
      archetype: "round", parts, convexCells: new Map(),
    };
    const trial: ReturnType<IAssemblyContactReader> = reader(model);
    assert.equal(trial.producer, "round");
    assert.equal(trial.complete, true);
    assert.equal(trial.clean, false);
    assert.equal(trial.measurements, 10);
    assert.equal(trial.results.length, 20);
    const backward: ReturnType<IAssemblyContactReader> =
      prepareAssemblyContacts([...relations].reverse())({ ...model, parts: [...parts].reverse() });
    assert.deepEqual([...backward.results].reverse(), trial.results);
    for (const [i, relation] of relations.entries()) {
      const a: IAutoMovieModelPart = parts.find((p) => p.id === relation.a)!;
      const b: IAutoMovieModelPart = parts.find((p) => p.id === relation.b)!;
      const dx: number = a.transform!.translation.x - b.transform!.translation.x;
      const dy: number = a.transform!.translation.y - b.transform!.translation.y;
      const radii: number = a.id === "inside" || b.id === "inside" ? 0.625 : 1;
      const gap: number = Math.hypot(dx, dy) - radii;
      const row: ReturnType<typeof measured> = measured(trial.results[i]);
      assert.equal(row.candidate, Math.max(Math.abs(dx), Math.abs(dy)) <= radii);
      assert.ok(Math.abs(row.contact.distance - gap) < 1e-14);
      assert.equal(row.verdict, gap < 0 ? "overlap" : "clear");
    }
    assert.equal(measured(trial.results[0]).candidate, true);
    assert.equal(measured(trial.results[0]).verdict, "clear");
    assert.equal(measured(trial.results[1]).contact.distance, 0);
    assert.equal(measured(trial.results[2]).candidate, false);
  });

  test("one measurement serves reversed joins, inset limits and clearance after edits", (): void => {
    const box: IAutoMoviePrimitiveShape = { type: "box", width: 1, height: 1, depth: 1 };
    const a: IAutoMovieModelPart = part("desk/top", box, 0);
    const b: IAutoMovieModelPart = part("leg/top", { ...box }, 0.875);
    const model: Parameters<IAssemblyContactReader>[0] = {
      archetype: "assembly", parts: [a, b], convexCells: new Map(),
    };
    const reader: IAssemblyContactReader = prepareAssemblyContacts([
      { type: "join", a: a.id, b: b.id, surface: "solid", inset: 0.125 },
      { type: "join", a: b.id, b: a.id, surface: "solid", inset: 0 },
      clearance(a.id, b.id, 0.25),
    ]);
    const inset: ReturnType<IAssemblyContactReader> = reader(model, 1);
    assert.equal(inset.complete, true);
    assert.equal(inset.measurements, 1);
    assert.equal(inset.preparations, 2);
    const first: ReturnType<typeof measured> = measured(inset.results[0]);
    const reverse: ReturnType<typeof measured> = measured(inset.results[1]);
    assert.equal(first.verdict, "join");
    assert.equal(reverse.verdict, "overlap");
    assert.ok(Math.abs(first.contact.distance + 0.125) < 1e-14);
    assert.ok(Math.abs(first.contact.pointA.x - 0.5) < 1e-14);
    assert.ok(Math.abs(first.contact.pointB.x - 0.375) < 1e-14);
    assert.equal(first.features[0].length, 4);
    first.features[0][0]!.x = 99;
    first.contact.pointA.x = 99;
    assert.ok(Math.abs(reverse.contact.pointB.x - 0.5) < 1e-14);
    assert.ok(Math.abs(reverse.features[1][0]!.x - 0.5) < 1e-14);
    for (const x of [1, 1 - 2 ** -30, 1 + 2 ** -30, 1.25, 0]) {
      b.transform!.translation.x = x;
      const edited: ReturnType<IAssemblyContactReader> = reader(model);
      assert.equal(edited.preparations, 0);
      assert.ok(Math.abs(measured(edited.results[0]).contact.distance - (x - 1)) < 1e-14);
      assert.equal(measured(edited.results[0]).verdict, x > 1 ? "missing" : x < 0.875 ? "overlap" : "join");
      assert.equal(measured(edited.results[1]).verdict, x > 1 ? "missing" : x === 1 ? "join" : "overlap");
      assert.equal(measured(edited.results[2]).verdict, x < 1 ? "overlap" : x < 1.25 ? "shortfall" : "clear");
    }
    for (const sign of [-1, 1]) {
      b.transform!.translation.x = 1 + sign * Number.EPSILON;
      const trial: ReturnType<IAssemblyContactReader> = reader(model);
      const row: ReturnType<typeof measured> = measured(trial.results[1]);
      assert.equal(row.contact.distance, sign * Number.EPSILON);
      assert.equal(row.verdict, "ambiguous");
      assert.equal(trial.clean, false);
    }
    b.transform!.translation.x = 1;
    box.width = 0.5;
    const resized: ReturnType<IAssemblyContactReader> = reader(model);
    assert.equal(resized.preparations, 1);
    assert.ok(Math.abs(measured(resized.results[2]).contact.distance - 0.25) < 1e-14);
  });

  test("skipped, ambiguous, scaled and proxy solids cannot certify a clean assembly", (): void => {
    const a: IAutoMovieModelPart = part("a", { type: "sphere", radius: 1 }, 0);
    const b: IAutoMovieModelPart = part("b", { type: "sphere", radius: 1 }, 2);
    const c: IAutoMovieModelPart = part("c", { type: "cylinder", radius: 1, height: 0.5 }, 4);
    const hidden: IAutoMovieModelPart = {
      ...c, id: "never", get geometry(): never { throw new Error("unused geometry"); },
    };
    const model: Parameters<IAssemblyContactReader>[0] = {
      archetype: "parts", parts: [a, b, c, hidden], convexCells: new Map(),
    };
    const reader: IAssemblyContactReader = prepareAssemblyContacts([
      clearance("a", "b"), clearance("b", "never"), clearance("b", "a"),
    ]);
    const limited: ReturnType<IAssemblyContactReader> = reader(model, 1);
    assert.equal(limited.clean, false);
    assert.equal(limited.complete, false);
    assert.equal(limited.preparations, 2);
    assert.deepEqual(limited.results.map((r) => r.status), ["measured", "skipped", "measured"]);
    assert.throws(() => reader(model, -1), RangeError);
    assert.equal(reader({ ...model, get parts(): never { throw new Error("no budget"); } }, 0).measurements, 0);
    b.transform!.scale.z = 2;
    const invalid: ReturnType<IAssemblyContactReader> = prepareAssemblyContacts([
      clearance("a", "c"), clearance("a", "b"), clearance("missing", "twice"),
      { ...clearance("a", "c"), surface: "collider" },
    ])({ ...model, parts: [a, b, c, { ...c, id: "twice" }, { ...c, id: "twice" }, hidden] });
    assert.equal(invalid.complete, false);
    assert.equal(invalid.clean, false);
    assert.equal(invalid.measurements, 1);
    assert.deepEqual(invalid.results.map((r) => r.status), ["unsupported", "unsupported", "unsupported", "measured"]);
    const missing: IAssemblyContactResult = invalid.results[2]!;
    assert.ok(missing.status === "unsupported");
    assert.deepEqual(missing.reasons, ["Missing part missing", "Ambiguous part twice"]);
    assert.deepEqual(measured(invalid.results[3]).proxies, ["c"]);
  });

  test("a shared cell binds once and cannot survive a changed mesh binding", (): void => {
    const corners: IAutoMovieVector3[] = [];
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        for (const z of [-1, 1]) corners.push({ x, y, z });
    const cell: AutoMovieArchetypeConvexCell.ICell = AutoMovieArchetypeConvexCell.of(corners);
    let reads: number = 0;
    const observed: AutoMovieArchetypeConvexCell.ICell = {
      ...cell,
      get points(): readonly IAutoMovieVector3[] {
        ++reads;
        return cell.points;
      },
    };
    const a: IAutoMovieModelPart = { ...part("a", { type: "sphere", radius: 1 }, 0), geometry: cell.geometry };
    const b: IAutoMovieModelPart = { ...a, id: "b", transform: part("b", { type: "sphere", radius: 1 }, 3).transform };
    const model: Parameters<IAssemblyContactReader>[0] = {
      archetype: "panels", parts: [a, b], convexCells: new Map([["a", observed], ["b", observed]]),
    };
    const reader: IAssemblyContactReader = prepareAssemblyContacts([clearance("a", "b")]);
    assert.equal(reader(model).clean, true);
    assert.equal(reads, 1);
    b.transform!.translation.x = 1.5;
    assert.ok(Math.abs(measured(reader(model).results[0]).contact.distance + 0.5) < 1e-14);
    b.geometry = { ...cell.geometry };
    assert.equal(reader(model).complete, false);
    assert.equal(reads, 1);
    b.geometry = cell.geometry;
    assert.equal(reader(model).complete, true);
    assert.equal(reads, 1);
  });
});
