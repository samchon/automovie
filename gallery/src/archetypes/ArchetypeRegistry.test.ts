import * as archetypes from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { ArchetypeRegistry } from "./ArchetypeRegistry";

describe("ArchetypeRegistry", (): void => {
  test("resolves every root ID to the function its expression names", (): void => {
    const ids: string[] = ArchetypeRegistry.rootIds();
    assert.ok(ids.length > 0);
    assert.equal(new Set(ids).size, ids.length, "root IDs are unique");
    for (const id of ids) {
      const factory: ArchetypeRegistry.IFactory | undefined = ArchetypeRegistry.get(id);
      assert.ok(factory !== undefined, `${id} does not resolve`);
      const path: string[] = factory.expression.split(".");
      assert.equal(path.length, 3, `${id}: ${factory.expression}`);
      assert.equal(path[0], "archetypes", `${id}: ${factory.expression}`);
      const owner: unknown = Reflect.get(archetypes, path[1]!);
      assert.equal(Reflect.get(owner as object, path[2]!), factory.call, `${id}: ${factory.expression}`);
    }
  });

  test("resolves nothing for a name no producer has and hands out records a caller may change", (): void => {
    const [id] = ArchetypeRegistry.rootIds();
    assert.ok(id !== undefined);
    for (const name of ["", "constructor", "toString", `${id}.constructor`, `${id}.toString`])
      assert.equal(ArchetypeRegistry.get(name), undefined, name);
    ArchetypeRegistry.get(id)!.id = "changed";
    assert.equal(ArchetypeRegistry.get(id)?.id, id);
  });

  test("refuses a form no dispatcher publishes with the forms it has", (): void => {
    for (const factory of ArchetypeRegistry.families().flatMap(({ factories }) => factories)) {
      const { key, values } = factory.variant;
      if (key === "") continue;
      const refused = ArchetypeRegistry.construct(factory, { [key]: "" });
      assert.ok(!refused.success, factory.id);
      const [error] = refused.errors;
      assert.ok(error !== undefined && ArchetypeRegistry.isArchetypeError(error), factory.id);
      assert.equal(error.path, key, factory.id);
      assert.deepEqual(error.feasible, { kind: "alternatives", values }, factory.id);
    }
  });

  test("offers only families with models to place in the gallery", (): void => {
    const families: readonly ArchetypeRegistry.IFamily[] = ArchetypeRegistry.families();
    for (const family of families)
      assert.ok(family.factories.length > 0, `${family.id} has no models`);
    assert.deepEqual(
      families.flatMap((family: ArchetypeRegistry.IFamily): string[] =>
        family.factories.map((factory: ArchetypeRegistry.IFactory): string => factory.id),
      ),
      ArchetypeRegistry.rootIds(),
    );
  });

  test("registers every model owner of the package under its public name", (): void => {
    const unregistered: string[] = Object.values(archetypes.AutoMovieArchetypeFamilies)
      .flatMap((family: object): [string, unknown][] => Object.entries(family))
      .filter(([name, owner]: [string, unknown]): boolean =>
        typeof owner === "object" &&
        owner !== null &&
        typeof Reflect.get(owner, "create") === "function" &&
        ArchetypeRegistry.get(name.replace("AutoMovieArchetype", "create"))
          ?.expression !== `archetypes.${name}.create`,
      )
      .map(([name]: [string, unknown]): string => name);
    assert.deepEqual(unregistered, [], "each producer has the ID of its name");
  });

  test("publishes AutoMovieArchetypeBook.REFERENCE on createBook and createStationery.book without weakening required inputs", (): void => {
    const book = ArchetypeRegistry.get("createBook");
    assert.ok(book !== undefined);
    assert.equal(book.reference, archetypes.AutoMovieArchetypeBook.REFERENCE);
    const stationery = ArchetypeRegistry.get("createStationery");
    assert.ok(stationery !== undefined);
    assert.equal(stationery.producers.book?.reference, archetypes.AutoMovieArchetypeBook.REFERENCE);
    const missing = ArchetypeRegistry.construct(book, {});
    assert.equal(missing.success, false, "construct without reference must still refuse missing required dimensions");
    const built = ArchetypeRegistry.construct(book, book.reference as Record<string, unknown>);
    assert.equal(built.success, true);
  });

  test("declare builds a validated model declaration without invoking compiler.model", (): void => {
    const modelSpy = vi.spyOn(AutoMovieCompiler.prototype, "model", "get");
    try {
      const declaration = ArchetypeRegistry.declare("createBroom", {
        width: 0.3,
        length: 1.4,
        shaftDiameter: 0.024,
        mass: 0.7,
      });
      assert.equal(declaration.type, "model");
      assert.equal(declaration.draw.unseeded, "midpoint");
      assert.equal(modelSpy.mock.calls.length, 0, "declare must not spin up a compiler session");
    } finally {
      modelSpy.mockRestore();
    }
  });
});
