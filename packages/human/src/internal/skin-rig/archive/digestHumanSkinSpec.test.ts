import type { IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanParameterExample } from "../../test/people/createHumanParameterExample";
import type { IHumanSkinPreparationSpec } from "./IHumanSkinPreparationSpec";
import { digestHumanSkinSpec } from "./digestHumanSkinSpec";

const PARAMETERS: IAutoMovieHumanParameters = createHumanParameterExample();

const SPEC: IHumanSkinPreparationSpec = {
  revision: "specimen",
  skeletonId: "human-realistic",
  parameters: PARAMETERS,
  piecesChord: 0.001,
  contact: true,
};

describe("digestHumanSkinSpec", (): void => {
  test("keys one spec deterministically and independent of key order", (): void => {
    const identity: string = digestHumanSkinSpec(SPEC);
    assert.match(identity, /^sha256:[0-9a-f]{64}$/u);
    assert.equal(digestHumanSkinSpec({ ...SPEC }), identity);
    assert.equal(
      digestHumanSkinSpec({
        contact: true,
        piecesChord: 0.001,
        parameters: { ...PARAMETERS, head: PARAMETERS.head, body: PARAMETERS.body },
        skeletonId: "human-realistic",
        revision: "specimen",
      }),
      identity,
    );
    // Omitting includeCoordinates matches includeCoordinates: true; false partitions the cache.
    assert.equal(
      digestHumanSkinSpec({ ...SPEC, includeCoordinates: true }),
      identity,
    );
    assert.notEqual(
      digestHumanSkinSpec({ ...SPEC, includeCoordinates: false }),
      identity,
    );
  });

  test("invalidates on any parameter, chord, flag or revision change", (): void => {
    const identity: string = digestHumanSkinSpec(SPEC);
    const variants: IHumanSkinPreparationSpec[] = [
      { ...SPEC, revision: "specimen.mirror" },
      { ...SPEC, skeletonId: "another" },
      { ...SPEC, piecesChord: 0.002 },
      {
        ...SPEC,
        parameters: { ...PARAMETERS, head: { ...PARAMETERS.head, mouthOpening: 51 } },
      },
      {
        ...SPEC,
        parameters: {
          ...PARAMETERS,
          body: { anatomy: { ...PARAMETERS.body.anatomy, stature: 1701 } },
        },
      },
      { ...SPEC, contact: false },
      { ...SPEC, includeCoordinates: false },
    ];
    for (const variant of variants)
      assert.notEqual(digestHumanSkinSpec(variant), identity);
  });
});
