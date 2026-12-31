import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeMirror } from "./AutoMovieArchetypeMirror";

test("builds a fixed cheval mirror with the specified pins, rail and frame finishes", () => {
  const colors = { wood: "#553e26", iron: "#49535e", glass: "#d6e4ff" };
  const params = {
    kind: "cheval", post: 0.04, foot: 0.05, panel: 0.03, mass: 14, colors,
    build: { play: 0.007, pin: 0.4, rail: 0.6 },
  } as const;
  const ordinary = prepareArchetype(AutoMovieArchetypeMirror.create(params, 12));
  const { model, reader, site } = prepareArchetype(
    AutoMovieArchetypeMirror.create({ ...params, detail: "high" }, 12), { tables: ["extent", "pose"] },
  );
  assert.equal(reader.joints.length, 0);
  assert.deepEqual(site("face"), ordinary.site("face"));
  assertNear(archetypeExtent(reader, "x", ["glass"]).size, 0.426, "between the posts");
  assertNear(archetypeExtent(reader, "y", ["rail"]).size, 0.03, "rail diameter");
  for (const side of ["left", "right"]) {
    assertNear(archetypeExtent(reader, "x", ["post-" + side]).size, 0.04, "post");
    assertNear(archetypeExtent(reader, "y", ["pin-" + side]).size, 0.012, "pin diameter");
    assertNear(archetypeExtent(reader, "x", ["pin-" + side]).size, 0.027, "pin from post centre");
  }
  for (const [name, finish] of [["panel", colors.wood], ["pin-left", colors.iron], ["glass", colors.glass]]) {
    const part = model.parts.find(({ id }) => id === name);
    assert.ok(part);
    assert.equal(model.materials.find(({ id }) => id === part.material)?.baseColor.hex, finish);
  }
  const panel = model.parts.find(({ id }) => id === "panel");
  const flat = ordinary.model.parts.find(({ id }) => id === "panel");
  assert.ok(panel && flat);
  assert.notDeepEqual(panel.geometry, flat.geometry);
});

test("clears both posts, feet and the lower rail at each limit of the tilting panel", () => {
  const { reader } = prepareArchetype(AutoMovieArchetypeMirror.create({
    kind: "cheval", panel: 0.03, foot: 0.04, mass: 10, tilt: 20,
    build: { play: 0.007 },
  }, 12), { tables: ["gap"], sites: [] });
  for (const angle of [-20, 20]) {
    const { metres } = requireArchetypeFixture(reader.read({
      type: "gap", from: ["panel", "glass"], state: { tilt: [angle] },
      to: ["post-left", "post-right", "foot-left", "foot-right", "rail"],
    }));
    assertNear(metres, 0.007, "panel clearance");
  }
});
