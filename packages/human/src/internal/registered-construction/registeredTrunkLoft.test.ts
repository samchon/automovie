import assert from "node:assert/strict";

import type { IAutoMovieHumanSharedSkeleton } from "@automovie/interface";
import { test } from "vitest";

import { humanBodyAnatomyPrepare } from "../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { registerHumanBodyFace } from "../skin-rig/registerHumanBodyFace";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { buildHumanCage } from "./buildHumanCage";
import { humanCageLids } from "./humanCageLids";
import { humanCageSurface } from "./humanCageSurface";
import { registeredHumanSources } from "./registeredHumanSources";

test("lengthening the lumbar span carries the actual loft, tapes and arm ports while keeping the neck seam", () => {
  const input = createRegisteredHumanSurvey();
  // Lift both intermediate joints 5 mm. The segment between them translates
  // rigidly, while the two end segments change length in opposite directions.
  const bind: IAutoMovieHumanSharedSkeleton.ILine[] = input.bind!.map((line) => ({
    ...line,
    stations: line.stations.map((station) =>
      station.joints.includes("spine") || station.joints.includes("chest")
        ? { ...station, position: { ...station.position, y: station.position.y + 0.005 } }
        : station),
  }));
  const definition = humanBodyAnatomyPrepare(input.parameters);
  const result = registeredHumanSources(definition, input.skeleton, bind, "human.skin");
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  const body = result.value;
  const surface = humanCageSurface(body, "trunk");
  const cage = buildHumanCage(body, humanCageLids(body), registerHumanBodyFace(body.prepared).mouth);
  // The measurement plane comes from the survey. The calibration solver
  // separately estimates a waist from the length of the curved back.
  const scale = body.prepared.limbs.legs.scale;
  const waist = definition.measures.waistHeight * scale;
  assert.ok(surface.site("waist") > waist, JSON.stringify([surface.site("waist"), waist]));
  assert.equal(surface.site("neck"), body.prepared.neckConnection.boundary.y);
  for (const [tape, site] of [
    ["hip", "buttock"], ["highHip", "topHip"], ["waist", "waist"],
    ["underbust", "underbust"], ["chest", "chest"],
  ] as const) {
    const y = surface.site(site);
    const ring = cage.tapes.get(tape)!;
    assert.equal(ring.frame.origin[1], y);
    assert.ok(ring.controls.length > 0);
    for (const index of ring.controls) {
      const vertex = cage.vertices[index]!;
      assert.equal(vertex.station, y);
      assert.deepEqual(vertex.point, surface.at(y, vertex.phase).point);
    }
  }
  const axilla = surface.site("axilla");
  assert.ok(axilla > definition.measures.axillaHeight * scale);
  for (const side of ["left", "right"]) {
    const port = cage.loops.get(`shoulder.${side}`)!;
    assert.equal(Math.min(...port.map((id) => cage.vertices[id]!.station)), axilla);
  }
});
