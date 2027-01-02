import type { IAutoMovieRig, IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { relateBodies } from "../test/relateBodies";
import { standBodies } from "../test/standBodies";
import { createBlockRig } from "../test/trial/createBlockRig";
import { prepareRelationLoads } from "./prepareRelationLoads";

const TWO_KG_RIG: IAutoMovieRig = createBlockRig({
  id: "weight",
  mass: 2,
  half: { x: 0.1, y: 0.1, z: 0.1 },
  sites: [],
});

function buildDisjointMotion(count: number) {
  const groundAt = (x: number) => ({
    type: "fixed" as const,
    body: 0,
    link: 0,
    site: -1,
    transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const boxFrame = {
    type: "fixed" as const,
    body: 1,
    link: 0,
    site: -1,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const relations = Array.from({ length: count }, (_, i) => ({
    id: `hold-${i}`,
    a: groundAt(i),
    b: boxFrame,
    lead: 1,
    from: 2 * i,
    to: 2 * i + 1,
  }));
  const { staging, schedule } = relateBodies({
    end: 2 * count + 1,
    bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: TWO_KG_RIG }],
    relations,
  });
  const motion: IAutoMovieStagedMotion = acceptStaged(
    AutoMovieKinematicsMotionWriting.write({
      staging,
      schedule,
      pieces: standBodies({ staging, schedule }),
      loose: [],
      events: [],
    }),
  );
  return { staging, schedule, motion };
}

test("prepareRelationLoads returns null outside active holds and unknown inside active holds", () => {
  const props = buildDisjointMotion(2);
  const reader = prepareRelationLoads(props);
  assert.deepEqual(reader.read(0.5, "right").map((entry) => entry?.type ?? null), ["unknown", null]);
  assert.deepEqual(reader.read(1.5, "right"), [null, null]);
  assert.deepEqual(reader.read(2.5, "right").map((entry) => entry?.type ?? null), [null, "unknown"]);
  assert.deepEqual(reader.read(0.5, "right"), AutoMovieKinematicsLoadReading.read({ ...props, second: 0.5, side: "right" }));

  const occurrences = prepareRelationLoads(props, "occurrences");
  assert.ok(occurrences.index instanceof Int32Array);
  assert.deepEqual(occurrences.read(0.5, "right"), reader.read(0.5, "right"));
});

test("prepareRelationLoads.over reports missing on active overlap and null outside", () => {
  const props = buildDisjointMotion(1);
  const reader = prepareRelationLoads(props);
  assert.deepEqual(reader.over({ relation: 0, interval: { start: 1.5, end: 2.5 }, most: 100 }), { second: null, missing: null });
  const inside = reader.over({ relation: 0, interval: { start: 0, end: 1 }, most: 100 });
  assert.equal(inside.second, null);
  assert.ok(typeof inside.missing === "string" && inside.missing.length > 0);
});
