import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeClayWorkpiece } from "./AutoMovieArchetypeClayWorkpiece";

test("declares profiled floor and wall leaves with all six clay contact sites", () => {
  const part = AutoMovieArchetypeClayWorkpiece.part({ kind: "vessel" });
  assert.equal(part.type, "assembly");
  assert.equal(part.base, "rig");
  assert.equal(part.totalKg, AutoMovieArchetypeClayWorkpiece.REFERENCE.vessel.mass);
  assert.ok(part.uses.floor && part.uses.wall);
  assert.ok(
    part.sites?.mount &&
      part.sites.inside &&
      part.sites.leftOuterWall &&
      part.sites.rightOuterWall &&
      part.sites.innerEdge &&
      part.sites.rimTop,
  );
  assert.equal(part.draw, undefined);
});

test("emits stretch solve laws, morph forms and coupled worked channels for later stages", () => {
  const part = AutoMovieArchetypeClayWorkpiece.part({
    kind: "cylinder",
    later: [{ stretchTo: 0.22 }],
  });
  assert.ok(part.draw?.laws && Object.keys(part.draw.laws).length > 0);
  assert.ok(part.controls?.worked && part.controls.floorWorked);
  assert.equal(part.rig?.couplings?.length, 1);
  const wall = part.uses.wall?.part;
  assert.ok(wall && typeof wall === "object" && "type" in wall && wall.type === "leaf");
  assert.equal(wall.form?.control, "worked");
  assert.deepEqual(wall.form?.follows, { solid: true, ports: true, mass: "kept" });
});
