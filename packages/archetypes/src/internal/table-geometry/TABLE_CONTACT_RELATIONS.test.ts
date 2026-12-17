import type { IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieArchetypeTable } from "../../furniture/AutoMovieArchetypeTable";
import type { IAssemblyContactReader } from "../model-assembly/IAssemblyContactReader";
import type { IAssemblyContactRelation } from "../model-assembly/IAssemblyContactRelation";
import { prepareAssemblyContacts } from "../model-assembly/prepareAssemblyContacts";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { TABLE_CONTACT_RELATIONS } from "./TABLE_CONTACT_RELATIONS";
import { TABLE_KINDS } from "./TABLE_KINDS";
import { TABLE_SOLIDS } from "./TABLE_SOLIDS";
import { createTableArchetype } from "./createTableArchetype";
import { tableSolidArm } from "./tableSolidArm";


describe("TABLE_CONTACT_RELATIONS", (): void => {
  test("names only parts its structural arm declares", (): void => {
    for (const key of Object.keys(TABLE_SOLIDS) as (keyof typeof TABLE_SOLIDS)[]) {
      const parts: Set<string> = new Set(TABLE_SOLIDS[key].map((solid) => solid.part));
      for (const relation of TABLE_CONTACT_RELATIONS[key]) {
        assert.ok(parts.has(relation.a), `${key}: ${relation.a}`);
        assert.ok(parts.has(relation.b), `${key}: ${relation.b}`);
      }
    }
  });

  test("seats every support under the top and keeps supports apart", (): void => {
    for (const kind of TABLE_KINDS)
      for (const seed of [undefined, 1, 42]) {
        const relations: readonly IAssemblyContactRelation[] = TABLE_CONTACT_RELATIONS[tableSolidArm(kind)];
        const table: AutoMovieArchetypeTable.IOutputs["model"] = requireArchetypeFixture(createTableArchetype({ kind }, seed));
        const report: ReturnType<IAssemblyContactReader> = prepareAssemblyContacts(relations)(table);
        const label: string = `${kind} seed ${seed}`;
        assert.ok(report.complete, label);
        assert.equal(report.clean, report.results.every(
          (row): boolean => row.status === "measured" && (row.verdict === "clear" || row.verdict === "join"),
        ), label);
        assert.deepEqual(report.results.map((result) => result.relation), relations, label);
        for (const result of report.results) {
          assert.equal(result.status, "measured", `${label} ${result.relation.a}/${result.relation.b}`);
          const { relation, contact, verdict } = result;
          const a: IAutoMovieModelPart = table.parts.find((part) => part.id === relation.a)!;
          const b: IAutoMovieModelPart = table.parts.find((part) => part.id === relation.b)!;
          assert.ok(a.geometry.type === "primitive" && b.geometry.type === "primitive");
          const { shape: left } = a.geometry;
          const { shape: right } = b.geometry;
          assert.ok(left.type === "box" || left.type === "cylinder");
          assert.ok(right.type === "box" || right.type === "cylinder");
          const p: NonNullable<typeof a.transform>["translation"] = a.transform!.translation;
          const q: typeof p = b.transform!.translation;
          // Compare independent endpoint reconstruction at metre scale. This
          // bounds the arithmetic in the oracle, never the pass predicate.
          const rounding: number = 8 * Number.EPSILON;
          if (relation.type === "join") {
            assert.equal(relation.inset, 0);
            assert.ok(Math.abs(p.y - left.height / 2 - (q.y + right.height / 2)) <= rounding, label);
            assert.ok(Math.abs(contact.distance) <= rounding, label);
            assert.equal(verdict, contact.distance === 0 ? "join" : "ambiguous", label);
          } else {
            const clearance: number = Math.hypot(p.x - q.x, p.z - q.z)
              - (left.type === "box" ? left.width / 2 : left.radius)
              - (right.type === "box" ? right.width / 2 : right.radius);
            const floor: number = kind === "altar" ? 0.99728 : kind === "pupilDesk" ? 0.3072 : 0.35;
            assert.ok(Math.abs(relation.minimum - floor) <= rounding, label);
            assert.ok(clearance >= floor - rounding, label);
            assert.ok(Math.abs(contact.distance - clearance) <= rounding, label);
            assert.equal(verdict, contact.distance === relation.minimum ||
              contact.distance - relation.minimum > result.resolution ? "clear" : "ambiguous", label);
          }
        }
      }
  });

  test("refuses the gaps as joins or wider clearances and a rod as a solid", (): void => {
    const table: AutoMovieArchetypeTable.IOutputs["model"] = requireArchetypeFixture(createTableArchetype({ kind: "pupilDesk" }));
    const report: ReturnType<IAssemblyContactReader> = prepareAssemblyContacts([
      { a: "leg-front-left", b: "leg-back-left", surface: "collider", type: "join", inset: 0 },
      { a: "leg-front-left", b: "leg-back-left", surface: "collider", type: "clearance", minimum: 0.4 },
      { a: "top", b: "leg-front-left", surface: "solid", type: "join", inset: 0 },
    ])(table);
    assert.ok(!report.clean);
    assert.ok(!report.complete);
    assert.deepEqual(
      report.results.map((result) => result.status === "measured" ? result.verdict : result.status),
      ["missing", "shortfall", "unsupported"],
    );
  });
});
