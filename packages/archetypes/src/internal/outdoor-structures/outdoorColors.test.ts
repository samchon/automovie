import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";
import { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";

/** The color of every part, by its name. */
const colorsOf = (
  { parts }: Pick<ReturnType<typeof AutoMovieArchetypeTent.create>, "parts">,
): Readonly<Record<string, unknown>> =>
  Object.fromEntries(parts.map(({ id, color }) => [String(id), color]));

test("a fire ring wears its author's color", (): void => {
  const [stock] = AutoMovieArchetypeFireRing.create({ kind: "campground" }).parts;
  const [own] = AutoMovieArchetypeFireRing.create({
    kind: "campground",
    colors: { wall: "#7a3b20" },
  }).parts;
  assert.equal(stock?.color, AutoMovieArchetypeFireRing.COLORS.wall);
  assert.equal(own?.color, "#7a3b20");
});

test("each color of a tent reaches its own parts and no other", (): void => {
  const stock = colorsOf(AutoMovieArchetypeTent.create({ kind: "reliefFamily" }));
  const told: string[] = [];
  for (const [colored, part] of [
    ["outer", "roofLeft"],
    ["inner", "innerRoofLeft"],
    ["groundsheet", "groundsheet"],
    ["poles", "poleRidge"],
    ["lines", "lineFrontLeft"],
    ["pegs", "pegFrontLeft"],
  ] as const) {
    const own = colorsOf(
      AutoMovieArchetypeTent.create({
        kind: "reliefFamily",
        colors: { [colored]: "#010203" },
      }),
    );
    const changed = Object.keys(own).filter((id) => own[id] !== stock[id]);
    assert.ok(changed.includes(part), colored);
    for (const id of changed) assert.equal(own[id], "#010203", id);
    told.push(...changed);
  }
  // Every part has one color of the six.
  assert.deepEqual(told.sort(), Object.keys(stock).sort());
});

test("a tent is made to its author's poles, lines and pegs", (): void => {
  const { parts } = AutoMovieArchetypeTent.create({
    kind: "reliefFamily",
    build: { pole: 0.02, line: 0.005, peg: { radius: 0.008, stands: 0.1 } },
  });
  const radius = (id: string): unknown => {
    const shape = parts.find((part) => part.id === id)?.shape;
    assert.ok(typeof shape === "object" && "type" in shape && shape.type === "strut");
    return shape.radius;
  };
  assert.equal(radius("poleMiddle"), 0.02);
  assert.equal(radius("poleFrontLeft"), 0.02);
  assert.equal(radius("lineMiddleRight"), 0.005);
  assert.equal(radius("pegMiddleRight"), 0.008);
});
