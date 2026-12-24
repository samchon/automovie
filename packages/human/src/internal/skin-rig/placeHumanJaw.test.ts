import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanPreparedSkinJaw } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import type { IHumanJawRig } from "./IHumanJawRig";
import { deriveHumanJawRig } from "./deriveHumanJawRig";
import { placeHumanJaw } from "./placeHumanJaw";

const REGISTRATION: IAutoMovieHumanPreparedSkinJaw.IRegistration = {
  type: "central-edge-ruler-v2",
  head: { mouthOpening: 48, mandibularLaterotrusion: 9 },
  leftCondyle: [0, 1540, -45], rightCondyle: [0, 1540, 45], occlusalForward: [1, 0, 0],
  opening: { observation: "trial", source: "measured", separation: 48, slide: [8, -4] },
};

test("a registration that forms no hinge gives way to the jaw's law and is named", (): void => {
  const { mouth } = createHumanSkinTubeFace();
  const eye: AutoMovieVector3Tuple = createHumanSkinTubeFrames().get("eye")!.origin;
  const place = (
    registration: IAutoMovieHumanPreparedSkinJaw.IRegistration | undefined, pivot?: AutoMovieVector3Tuple,
  ): { jaw: IHumanJawRig; notes: IAutoMovieConstructionDiagnostic[] } => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    return { jaw: placeHumanJaw(mouth, eye, undefined, registration, pivot, notes), notes };
  };

  const own = place(REGISTRATION);
  assert.ok(own.jaw.registration);
  assert.deepEqual(own.notes, []);
  assert.deepEqual(place(undefined), { jaw: deriveHumanJawRig(eye, mouth), notes: [] });

  // An opening of another observation, a slide past the teeth, and the hinge of another bind.
  const pivot: AutoMovieVector3Tuple = [0, 1.54, 0];
  for (const [registration, station, reason] of [
    [{ ...REGISTRATION, opening: { ...REGISTRATION.opening, separation: 47 } }, undefined, /same observation/u],
    [{ ...REGISTRATION, opening: { ...REGISTRATION.opening, slide: [500, 0] } }, undefined, /in front/u],
    [REGISTRATION, pivot, /registered bind pivot/u],
  ] as [IAutoMovieHumanPreparedSkinJaw.IRegistration, AutoMovieVector3Tuple | undefined, RegExp][]) {
    const { jaw, notes } = place(registration, station);
    assert.deepEqual(jaw, deriveHumanJawRig(eye, mouth, undefined, station));
    assert.equal(notes.length, 1);
    assert.equal(notes[0]!.node, "jaw");
    assert.match(notes[0]!.detail, reason);
    assert.match(notes[0]!.detail, /by the jaw's law/u);
  }
});

test("the law reads the middle between two eyes", (): void => {
  const { mouth } = createHumanSkinTubeFace();
  const [x, y, z]: AutoMovieVector3Tuple = createHumanSkinTubeFrames().get("eye")!.origin;
  assert.deepEqual(
    placeHumanJaw(mouth, [x + 2, y - 1, z], [x - 2, y + 1, -z], undefined, undefined, []),
    deriveHumanJawRig([x, y, 0], mouth),
  );
});
