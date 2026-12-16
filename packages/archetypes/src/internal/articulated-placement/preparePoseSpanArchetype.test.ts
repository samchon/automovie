import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { preparePoseSpanArchetype } from "./preparePoseSpanArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { assertArchetypeRefused } from "../test/archetypes/assertArchetypeRefused";

const ROUNDING: number = 128 * Number.EPSILON;
const HAND: IAutoMovieAffordance = {
  id: "hand",
  kind: "rein",
  length: 1,
  frame: AutoMovieArchetypeFrame.upright({ x: 0, y: 1, z: 0 }),
  extent: null,
};
const PIN: IAutoMovieAffordance = {
  id: "pin",
  kind: "handle",
  frame: AutoMovieArchetypeFrame.upright({ x: 0, y: 1, z: 3 }),
  extent: null,
};
const LINE: IAutoMovieModelPart = {
  id: "run",
  name: null,
  attachedBone: null,
  material: null,
  transform: null,
  geometry: { type: "primitive", shape: { type: "cylinder", radius: 0.1, height: 1 } },
};

test("holds the grip in place along the line and centres the line between its ends", (): void => {
  const posed: AutoMovieArchetypeSpan.IPose = requireArchetypeFixture(pose(0.5));
  near(posed.affordances[0]!.frame.translation, HAND.frame.translation);
  near(AutoMovieArchetypeFrame.axis(posed.affordances[0]!.frame, "x"), { x: 0, y: 0, z: 1 });
  // The line runs from z = -0.5 to z = 3.25.
  near(posed.parts[0]!.transform!.translation, { x: 0, y: 1, z: 1.375 });
});

test("refuses an overhang shorter than half the held grip", (): void => {
  assertArchetypeRefused(pose(0.25), { domain: "archetype", archetype: "line" });
});

test("a prepared pose owns the endpoint bindings, including local anchors and grip extensions", (): void => {
  const carrier: IAutoMovieModelPart = { ...LINE, id: "post" };
  const parts: IAutoMovieModelPart[] = [carrier, LINE];
  const span: AutoMovieArchetypeSpan.ISpan = {
    id: "run", radius: 0.01, length: null,
    from: { type: "affordance", affordance: "hand", overhang: 0.5 },
    to: { type: "part", part: "post", at: { x: 0, y: 1, z: 3 } },
  };
  const declarations: AutoMovieArchetypeSpan.ISpan[] = [span];
  const read: AutoMovieArchetypeSpan.Pose = preparePoseSpanArchetype("line", declarations, parts);
  assert.ok(span.to.type === "part" && span.from.type === "affordance");
  span.to.at.z = -3;
  span.from.overhang = 0;
  span.radius = 4;
  declarations.length = 0;
  const posed: AutoMovieArchetypeSpan.IPose = requireArchetypeFixture(read(parts, [HAND]));
  // The admitted segment still runs from -0.5 to 3 m along Z.
  near(posed.parts[1]!.transform!.translation, { x: 0, y: 1, z: 1.25 });
  near(AutoMovieArchetypeFrame.axis(posed.affordances[0]!.frame, "x"), { x: 0, y: 0, z: 1 });
  const geometry: IAutoMovieModelPart["geometry"] = posed.parts[1]!.geometry;
  assert.ok(geometry.type === "primitive" && geometry.shape.type === "cylinder");
  assert.ok(Object.is(geometry.shape.radius, 0.01));
});

function pose(overhang: number): ReturnType<AutoMovieArchetypeSpan.Pose> {
  const span: AutoMovieArchetypeSpan.ISpan = {
    id: "run",
    from: { type: "affordance", affordance: "hand", overhang },
    to: { type: "affordance", affordance: "pin", overhang: 0.25 },
    radius: 0.01,
    length: 4,
  };
  return preparePoseSpanArchetype("line", [span], [LINE])([LINE], [HAND, PIN]);
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    vclose(actual, expected, ROUNDING),
    `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );
}
