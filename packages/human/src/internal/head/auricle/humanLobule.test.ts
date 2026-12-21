import { AutoMovieGeometrySolidVector as V, AutoMovieGeometryViewLoft } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import { HUMAN_F1_EAR_PORT } from "../../native-body/f1/HUMAN_F1_EAR_PORT";
import { HUMAN_F1_AURICLE_PARAMS } from "../HUMAN_F1_AURICLE_PARAMS";
import { buildHumanAuricleFamily } from "./buildHumanAuricleFamily";
import { buildHumanLobuleProfile } from "./buildHumanLobuleProfile";

test("the lobule profile leaves the head attachment and conchal floor fixed", () => {
  const params = HUMAN_F1_AURICLE_PARAMS;
  const original = buildHumanAuricleFamily(params);
  const raised = buildHumanAuricleFamily({
    ...params,
    heightRelief: buildHumanLobuleProfile(params.heightRelief, [30, 20], [11, 6], 1),
  });
  const [a, b] = [original, raised].map((ear) =>
    AutoMovieGeometryViewLoft.create(AutoMovieHumanConicLoft.source(ear)).surface!);
  assert.ok(a && b);
  for (const station of [HUMAN_F1_EAR_PORT.rail, params.conchaFloor.blendStartStationMm])
    for (let i = 0; i < 64; ++i) {
      const phase = i * Math.PI / 32;
      const before = a.jet(station, phase);
      const after = b.jet(station, phase);
      assert.ok(before.success && after.success);
      assert.deepEqual(after.value, before.value);
    }
});

test("the registered lobule rolls into its anterior attachment without a sharp crease", () => {
  const ear = buildHumanAuricleFamily(HUMAN_F1_AURICLE_PARAMS);
  const surface = AutoMovieGeometryViewLoft.create(AutoMovieHumanConicLoft.source(ear)).surface!;
  // A tenth of a millimetre spans approximately one draw row here.
  // Reject a normal turn over an eighth of a revolution in a single row.
  for (let j = 0; j <= 40; ++j) {
    const phase = 1 + j / 200;
    let previous: AutoMovieVector3Tuple | undefined;
    for (let i = 0; i <= 40; ++i) {
      const station = 2 + i / 10;
      const point = surface.jet(station, phase);
      assert.ok(point.success);
      const normal = V.unit(V.cross(point.value.u, point.value.v));
      assert.ok(normal);
      if (previous) {
        const cosine = V.dot(normal, previous);
        assert.ok(cosine > Math.SQRT1_2, JSON.stringify({ station, phase, cosine }));
      }
      previous = normal;
    }
  }
});
