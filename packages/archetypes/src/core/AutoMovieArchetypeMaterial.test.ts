import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeMaterial as Material, AutoMovieArchetypeRefusal } from "../index";

describe("Archetype contact material", (): void => {
  test("requires a declared material", (): void => {
    assert.equal(Material.admit("rubber", "sample"), "rubber");
    assert.throws(() => Material.admit(undefined, "sample"), { axis: "material" });
  });

  test("takes restitution from a supplied ratio including both endpoints", (): void => {
    assert.equal(Material.restitution("rubber", undefined, "sample"), null);
    for (const ratio of [0, 0.5, 1])
      assert.equal(Material.restitution("rubber", ratio, "sample"), ratio);
    for (const ratio of [-0.5, 1.5])
      assert.throws(() => Material.restitution("rubber", ratio, "sample"), AutoMovieArchetypeRefusal);
  });

  test("uses the same measured friction in either order and refuses missing pairs", (): void => {
    const row: Material.IFriction = Material.friction("concrete", "rubber", "sample");
    assert.equal(row.static, 1);
    assert.equal(row.kinetic, 0.7);
    assert.equal(Material.friction("rubber", "concrete", "sample"), row);
    assert.throws(() => Material.friction("paper", "stone", "sample"), AutoMovieArchetypeRefusal);
  });
});
