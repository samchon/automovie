import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeSwitch } from "./AutoMovieArchetypeSwitch";

test("declares a rocker switch with upper and lower sites and press control", (): void => {
  readPart(AutoMovieArchetypeSwitch.part({ kind: "rocker", height: 1.0, mass: 0.08 }), (sw) => {
    assert.ok(Math.abs(sw.weigh().mass - 0.08) <= 1e-6);
    assert.deepEqual(sw.sites(), ["lower", "upper"]);
    assert.ok(Math.abs(sw.port("upper").at[1] - (1.0 + 0.105 * 0.25)) <= 1e-6);
    assert.ok(Math.abs(sw.port("lower").at[1] - (1.0 - 0.105 * 0.25)) <= 1e-6);
  });
});

test("declares a round call button with face oriented along +Z and press site", (): void => {
  const part = AutoMovieArchetypeSwitch.part({
    kind: "button",
    height: 1.1,
    size: 0.03,
    width: 0.03,
    faceDepth: 0.008,
    plateDepth: 0.004,
    travel: 0.003,
    mass: 0.075,
  });
  readPart(part, (sw) => {
    assert.ok(Math.abs(sw.weigh().mass - 0.075) <= 1e-6);
    assert.deepEqual(sw.sites(), ["press"]);
    assert.ok(Math.abs(sw.port("press").at[2] - 0.012) <= 1e-6);
  });
  readPartPieces(part, (extent) => {
    const face = extent("face");
    assert.ok(Math.abs(face.z.low - 0.004) <= 1e-6);
    assert.ok(Math.abs(face.z.high - 0.012) <= 1e-6);
  });
});

test("refuses a call button travel deeper than its face", (): void => {
  refusePart(
    AutoMovieArchetypeSwitch.part({ kind: "button", faceDepth: 0.004, travel: 0.006 }),
    /button|plate/i,
  );
});

test("keeps physical dimensions, sites and ports in high detail", (): void => {
  assertPartDetail(AutoMovieArchetypeSwitch.part({ kind: "rocker" }), {
    ports: ["upper", "lower"],
    label: "switch-rocker",
  });
  assertPartDetail(AutoMovieArchetypeSwitch.part({ kind: "button" }), {
    ports: ["press"],
    label: "switch-button",
  });
});
