import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeSword } from "../../weapons/AutoMovieArchetypeSword";
import { createSwordArchetype } from "./createSwordArchetype";

const KINDS: readonly AutoMovieArchetypeSword.Kind[] = ["longsword", "armingSword", "sabre", "katana", "rapier", "dagger", "knife"];

test("balances every sword at its cited point above the guard", (): void => {
  for (const kind of KINDS)
    for (const seed of [0, 1]) {
      const sword = createSwordArchetype({ kind }, seed);
      const balance: number | undefined = sword.dimensions.balance;
      const centre = sword.body.centerOfMass;
      assert.ok(balance !== undefined && centre !== null);
      assert.ok(Math.abs(centre.y - balance) <= 1e-9, `${kind} ${seed}`);
    }
});

test("ends the point a blade length from the guard, curved or straight", (): void => {
  for (const kind of KINDS) {
    const sword = createSwordArchetype({ kind }, 2);
    const length: number | undefined = sword.dimensions.bladeLength;
    assert.ok(length !== undefined);
    assert.ok(Math.abs(AutoMovieEngineVector3.length(sword.affordance("point").frame.translation) - length) <= 1e-12, kind);
  }
  assert.ok(createSwordArchetype({ kind: "sabre" }, 2).affordance("point").frame.translation.z < 0);
  assert.equal(createSwordArchetype({ kind: "longsword" }, 2).affordance("point").frame.translation.z, 0);
});

test("ends the pommel at the hilt's length below the guard", (): void => {
  for (const kind of KINDS) {
    const sword = createSwordArchetype({ kind }, 3);
    const hilt: number | undefined = sword.dimensions.hiltLength;
    const pommel = sword.parts.find((part): boolean => part.id === "pommel");
    if (pommel?.geometry.type !== "primitive" || pommel.geometry.shape.type !== "sphere" || pommel.transform === null) assert.fail(kind);
    assert.ok(hilt !== undefined);
    assert.ok(Math.abs(pommel.transform.translation.y - pommel.geometry.shape.radius + hilt) <= 1e-15, kind);
  }
});

test("gives a false edge to double-edged blades, a reverse grip to dagger and knife, and both hands to longsword and katana", (): void => {
  const double: readonly AutoMovieArchetypeSword.Kind[] = ["longsword", "armingSword", "rapier", "dagger"];
  for (const kind of KINDS) {
    const sword = createSwordArchetype({ kind }, 4);
    const ids: string[] = sword.affordances.map((affordance): string => affordance.id);
    assert.equal(ids.includes("falseEdge"), double.includes(kind), kind);
    assert.equal(ids.includes("reverseGrip"), kind === "dagger" || kind === "knife", kind);
    assert.equal(sword.affordance("grip").grip, kind === "longsword" || kind === "katana" ? "two-hand" : "power", kind);
  }
});
