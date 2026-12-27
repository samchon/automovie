import { AutoMovieGeometryArrayArchiveOperations, AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type { IAutoMovieHumanError, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { resolveHumanDesign } from "../parameter-resolution/resolveHumanDesign";
import { decodeHumanSkin } from "../skin-rig/archive/decodeHumanSkin";
import { skinArchiveMetadata } from "../skin-rig/archive/skinArchiveMetadata";
import { humanSkinIdentity } from "./humanSkinIdentity";
import { verifyHumanArchive } from "./verifyHumanArchive";

const identity: string = "sha256:" + "1".repeat(64);

/** The envelope alone, with one eyelid chart and one triangle. */
function envelope(draw: boolean, stationSpans?: Float64Array | Float32Array, revision: string = identity): Uint8Array {
  return AutoMovieGeometryArrayArchiveOperations.writeArrayArchive({
    metadata: skinArchiveMetadata(revision),
    maximumBytes: 65536,
    document: {
      revision,
      owners: ["eyelid.left"],
      coordinates: new Float64Array(draw ? 0 : 9),
      ...(stationSpans && { stationSpans }),
      bodyMesh: { positions: new Float32Array(9), indices: Uint32Array.of(0, 1, 2) },
      restBones: [],
      model: { parts: [] },
    },
  });
}

test("omitting the head and right forearm edits refuses the same detached archive", (): void => {
  const { parameters } = AutoMovieHumanParameters.fromRecord({ sex: "male", measures: { stature: 1790 } });
  const findings: IAutoMovieHumanError[] = [];
  const edited = resolveHumanDesign({
    ...parameters, design: { targets: [
      { name: "headHeight", reference: "stature", ratio: 0.14 },
      { name: "forearmLength", side: "right", mm: 281 },
    ] },
  }, findings);
  assert.deepEqual(findings, []);
  assert.equal(edited.parameters.head.height, 1790 * 0.14);
  assert.equal(edited.parameters.extremities?.arms?.right.forearmLength, 281);
  const construction = { detail: "coordinates", accuracy: 0.001 } as const;
  // Hold the skeleton constant so the change must come from the edited measurements.
  const key = (shape: IAutoMovieHumanParameters): string => humanSkinIdentity(
    { digest: AutoMovieGeometryPlainContentOperations.digestPlainContent },
    { construction, parameters: shape, skeleton: { bones: [], centerlines: [], helpers: [] } },
  );
  const saved: string = key(edited.parameters);
  const omitted: string = key(parameters);
  assert.notEqual(saved, omitted);
  const bytes: Uint8Array = envelope(false, Float64Array.of(3, 40), saved);
  assert.ok(verifyHumanArchive({ identity: saved, construction }, bytes));
  assert.equal(verifyHumanArchive({ identity: omitted, construction }, bytes), false);
});

test.each([false, true])("an old chart without its original station span requires rebuilding, draw %s", (draw): void => {
  const construction = { accuracy: 0.0001, detail: draw ? "draw" as const : "coordinates" as const };
  const valid: Uint8Array = envelope(draw, Float64Array.of(3, 40));
  assert.ok(verifyHumanArchive({ identity, construction }, valid));
  for (const spans of [undefined, Float64Array.of(3), Float32Array.of(3, 40)]) {
    const bytes: Uint8Array = envelope(draw, spans);
    assert.equal(verifyHumanArchive({ identity, construction }, bytes), false);
    assert.equal(verifyHumanArchive({ identity }, bytes), false);
    assert.throws(() => decodeHumanSkin(bytes, identity, bytes.length), /station spans/u);
  }
});
