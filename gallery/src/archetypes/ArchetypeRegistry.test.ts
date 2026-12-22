import * as archetypes from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { ARCHETYPE_FAMILY_EXPORTS } from "./ArchetypeFamilyExports.generated";
import { ArchetypeRegistry } from "./ArchetypeRegistry";

describe("ArchetypeRegistry", (): void => {
  /**
   * Owners whose `create` the gallery cannot place: each yields a scene
   * environment rather than a model.
   */
  const COMPOSERS: ReadonlySet<string> = new Set([
    "AutoMovieArchetypeEnvironment",
  ]);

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

  test("registers every exported owner whose create produces a model", (): void => {
    const registered: Set<string> = new Set(
      ArchetypeRegistry.rootIds().map(
        (id: string): string => ArchetypeRegistry.get(id)!.expression,
      ),
    );
    const unregistered: string[] = Object.values(ARCHETYPE_FAMILY_EXPORTS)
      .flat()
      .filter((name: string): boolean => {
        const owner: unknown = Reflect.get(archetypes, name);
        return (
          typeof owner === "object" &&
          owner !== null &&
          typeof Reflect.get(owner, "create") === "function" &&
          !COMPOSERS.has(name) &&
          !registered.has(`archetypes.${name}.create`)
        );
      });
    assert.deepEqual(unregistered, [], "each producer has a stable ID");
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
