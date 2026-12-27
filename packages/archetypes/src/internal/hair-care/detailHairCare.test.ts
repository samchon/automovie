import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

type Points = readonly IAutoMovieVector3[];

const { REFERENCE } = AutoMovieArchetypeHairCare;
const reach = (points: Points, axis: "x" | "y" | "z"): number =>
  Math.max(...points.map((point) => point[axis])) - Math.min(...points.map((point) => point[axis]));

test("high detail rounds a paddle over its whole edge and narrows its handle", () => {
  const { handleWidth, headWidth, headLength, headThickness } = REFERENCE.hairbrush;
  const points = assertDetailNear(
    (options) => AutoMovieArchetypeHairCare.create({ kind: "hairbrush", ...REFERENCE.hairbrush, ...options }),
    ["handle", "head"],
    0.4 * headThickness,
  );
  const head = points("head");
  assert.ok(Math.abs(reach(head, "x") - headWidth) <= 1e-9 && Math.abs(reach(head, "z") - headLength) <= 1e-9);
  const upper = Math.max(...head.map(({ y }) => y));
  assert.ok(Math.abs(reach(head.filter(({ y }) => y >= upper - 1e-9), "x") - 0.88 * headWidth) <= 1e-9);
  const handle = points("handle");
  const last = Math.max(...handle.map(({ z }) => z));
  assert.ok(Math.abs(reach(handle, "x") - handleWidth) <= 1e-9);
  assert.ok(reach(handle.filter(({ z }) => z >= last - 1e-9), "x") < 0.8 * handleWidth);
});

for (const headWidth of [0.025, 0.06])
  test(`high detail caps both ends of a barrel ${headWidth} m wide`, () => {
    const barrel = assertDetailNear(
      (options) => AutoMovieArchetypeHairCare.create({ kind: "hairbrush", ...REFERENCE.round, headWidth, ...options }),
      ["handle", "barrel"],
      0.2 * Math.max(headWidth, REFERENCE.round.handleWidth),
    )("barrel");
    assert.ok(Math.abs(reach(barrel, "x") - headWidth) <= 1e-9);
  });

test("high detail shows a dryer's seam, its nozzle's collar and the ribs of its switch", () => {
  const { bodyDiameter, nozzleDiameter, handleWidth, bodyLength } = REFERENCE.hairdryer;
  const points = assertDetailNear(
    (options) => AutoMovieArchetypeHairCare.create({ kind: "hairdryer", ...REFERENCE.hairdryer, ...options }),
    ["housing", "nozzle", "handle", "powerSwitch"],
    0.1 * bodyDiameter,
    [{ powerSwitch: [REFERENCE.hairdryer.switchTravel] }],
  );
  const housing = points("housing");
  const back = Math.min(...housing.map(({ z }) => z));
  // The seam is halfway between the shoulder at 0.15 and the narrowing at 0.8 of the length.
  const seam = housing.filter(({ z }) => Math.abs(z - back - (0.475 + 0.004) * bodyLength) <= 1e-9);
  assert.ok(Math.abs(reach(seam, "x") - 0.98 * bodyDiameter) <= 1e-9);
  assert.ok(Math.abs(reach(points("nozzle"), "x") - (1 + 0.4 * 0.15) * nozzleDiameter) <= 1e-9);
  assert.ok(Math.abs(reach(points("handle"), "x") - handleWidth) <= 1e-9);
});
