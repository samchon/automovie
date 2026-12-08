import * as archetypes from "@automovie/archetypes";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ARCHETYPE_FAMILY_EXPORTS } from "./ArchetypeFamilyExports.generated";
import { ArchetypeRegistry } from "./ArchetypeRegistry";

/**
 * The registry's records resolve against the installed archetype package.
 *
 * Scenes name producers by stable ID, and the registry skips any family name
 * or member it cannot read, so a stale record would leave scenes without their
 * producer while nothing fails. These cases resolve each record against the
 * package's current exports.
 *
 * Scenarios:
 *
 * 1. Every family in the generated list registers at least one root. The
 *    list also names type-only namespaces, which have no runtime value and
 *    register nothing.
 * 2. Every root ID is unique, and its displayed expression reads the very
 *    function the registry calls.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two resolutions and the stale-record defect they catch.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `ArchetypeRegistry.families`, `rootIds` and `get` on the installed package.
 * @evidence contracts/development/testing.md#independent-expectations Each expected binding is read from the package's exports by name, never from the registry.
 */
describe("ArchetypeRegistry", (): void => {
  test("registers a root in every generated family", (): void => {
    const families: readonly ArchetypeRegistry.IFamily[] = ArchetypeRegistry.families();
    assert.deepEqual(
      families.map(({ id }): string => id),
      Object.keys(ARCHETYPE_FAMILY_EXPORTS),
    );
    for (const family of families)
      assert.ok(family.factories.length > 0, `${family.id} registers no root`);
  });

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
      assert.ok(typeof owner === "object" && owner !== null, `${id}: ${path[1]} is no export`);
      assert.equal(Reflect.get(owner, path[2]!), factory.call, `${id}: ${factory.expression}`);
    }
  });
});
