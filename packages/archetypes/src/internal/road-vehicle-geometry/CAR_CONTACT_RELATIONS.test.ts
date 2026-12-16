import type { IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAssemblyContactReader } from "../model-assembly/IAssemblyContactReader";
import type { IAssemblyContactRelation } from "../model-assembly/IAssemblyContactRelation";
import { prepareAssemblyContacts } from "../model-assembly/prepareAssemblyContacts";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_CONTACT_RELATIONS } from "./CAR_CONTACT_RELATIONS";
import { CAR_RECIPE_KINDS } from "./CAR_RECIPE_KINDS";
import { createCarArchetype } from "./createCarArchetype";

describe("CAR_CONTACT_RELATIONS", (): void => {
  test("joins hubs and pillars and keeps tyres apart on every kind", (): void => {
    for (const kind of CAR_RECIPE_KINDS)
      for (const seed of [undefined, 1, 42]) {
        const relations: readonly IAssemblyContactRelation[] = CAR_CONTACT_RELATIONS[kind];
        const car: AutoMovieArchetypeCar.IOutputs["model"] = requireArchetypeFixture(createCarArchetype({ kind }, seed));
        const parts: Set<string> = new Set(car.parts.map((part) => part.id));
        const label: string = `${kind} seed ${seed}`;
        for (const relation of relations) {
          assert.ok(parts.has(relation.a), `${label}: ${relation.a}`);
          assert.ok(parts.has(relation.b), `${label}: ${relation.b}`);
        }
        const report: ReturnType<IAssemblyContactReader> = prepareAssemblyContacts(relations)(car);
        assert.ok(report.complete, label);
        assert.equal(report.clean, report.results.every(
          (row): boolean => row.status === "measured" && (row.verdict === "clear" || row.verdict === "join"),
        ), label);
        assert.deepEqual(report.results.map((result) => result.relation), relations, label);
        for (const result of report.results) {
          const pair: string = `${label} ${result.relation.a}/${result.relation.b}`;
          assert.equal(result.status, "measured", pair);
          const { relation, contact, verdict } = result;
          const a: IAutoMovieModelPart = car.parts.find((part) => part.id === relation.a)!;
          const b: IAutoMovieModelPart = car.parts.find((part) => part.id === relation.b)!;
          assert.ok(a.geometry.type === "primitive" && b.geometry.type === "primitive");
          const { shape: left } = a.geometry;
          const { shape: right } = b.geometry;
          const p: NonNullable<typeof a.transform>["translation"] = a.transform!.translation;
          const q: typeof p = b.transform!.translation;
          // Eight operations on catalogue coordinates under four metres.
          // Keep this reconstruction error out of physical verdicts.
          const rounding: number = 8 * 4 * Number.EPSILON;
          assert.equal(relation.surface, "collider");
          if (relation.type === "clearance") {
            assert.ok(left.type === "cylinder" && right.type === "cylinder");
            const clearance: number = p.x === q.x
              ? Math.abs(p.z - q.z) - left.radius - right.radius
              : Math.abs(p.x - q.x) - (left.height + right.height) / 2;
            assert.ok(clearance > 0 && Math.abs(contact.distance - clearance) <= rounding, pair);
            assert.equal(verdict, "clear", pair);
            continue;
          }
          assert.equal(relation.inset, 0);
          if (relation.a === "roof") {
            assert.ok(left.type === "box" && right.type === "cylinder");
            const { x, y, z, w } = b.transform!.rotation;
            // Rotate local +Y to the rod axis and intersect its top with
            // the lower front or rear edge of the roof.
            const endY: number = q.y + right.height * (0.5 - x * x - z * z);
            const endZ: number = q.z + right.height * (y * z + w * x);
            const side: number = relation.b.includes("front") ? 1 : -1;
            assert.ok(Math.abs(endY - (p.y - left.height / 2)) <= rounding, pair);
            assert.ok(Math.abs(endZ - (p.z + side * left.depth / 2)) <= rounding, pair);
          } else {
            assert.ok(left.type === "cylinder" && right.type === "box");
            assert.ok(Math.abs(Math.abs(q.x - p.x) - (left.height + right.width) / 2) <= rounding, pair);
            assert.ok(Math.hypot(p.y - q.y, p.z - q.z) <= rounding, pair);
          }
          assert.ok(Math.abs(contact.distance) <= rounding, pair);
          assert.equal(verdict, contact.distance === 0 ? "join" : "ambiguous", pair);
        }
      }
  });

  test("declares rear pillars only where the shell builds them", (): void => {
    for (const kind of CAR_RECIPE_KINDS) {
      const car: AutoMovieArchetypeCar.IOutputs["model"] = requireArchetypeFixture(createCarArchetype({ kind }, 42));
      const built: boolean = car.parts.some((part) => part.id === "pillar-rear-left");
      const declared: boolean = CAR_CONTACT_RELATIONS[kind]
        .some((relation) => relation.b === "pillar-rear-left");
      assert.equal(declared, built, kind);
    }
  });

  test("steering moves the tyre witnesses while reusing the two rim kernels", (): void => {
    const car: AutoMovieArchetypeCar.IOutputs["model"] =
      requireArchetypeFixture(createCarArchetype({ kind: "sedan" }, 42));
    const read: IAssemblyContactReader = prepareAssemblyContacts([{
      type: "clearance", surface: "collider", a: "wheel-front-left", b: "wheel-front-right", minimum: 0,
    }]);
    const initial: ReturnType<IAssemblyContactReader> = read(car);
    const turned: ReturnType<IAssemblyContactReader> = read(requireArchetypeFixture(car.articulate({ wheel: 30 })));
    assert.equal(initial.preparations, 2);
    assert.equal(turned.preparations, 0);
    const [before] = initial.results;
    const [after] = turned.results;
    assert.ok(before?.status === "measured" && after?.status === "measured");
    assert.equal(after.verdict, "clear");
    // The inner wheel faces start 180 mm inside each side of the body.
    assert.ok(Math.abs(before.contact.distance - (car.dimensions.width! - 0.36)) <= 8 * Number.EPSILON);
    assert.ok(after.contact.distance < before.contact.distance);
  });

  test("reads a tyre's solid as refused rather than measured", (): void => {
    const car: AutoMovieArchetypeCar.IOutputs["model"] = requireArchetypeFixture(createCarArchetype({ kind: "sedan" }, 42));
    const [result] = prepareAssemblyContacts([
      { a: "wheel-front-left", b: "hub-front-left", surface: "solid", type: "join", inset: 0 },
    ])(car).results;
    assert.equal(result?.status, "unsupported");
  });
});
