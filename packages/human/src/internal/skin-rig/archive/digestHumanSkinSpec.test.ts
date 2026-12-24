import type { IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_MOUTH_PRIOR_CROWN } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";
import { HUMAN_MOUTH_PRIOR_UPPER } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_UPPER";
import { HUMAN_SKIN_ASSEMBLY } from "../../profile-loft/HUMAN_SKIN_ASSEMBLY";
import { HUMAN_LEG_FORM } from "../../profile-loft/limb/HUMAN_LEG_FORM";
import { HUMAN_TRUNK_FORM } from "../../profile-loft/limb/HUMAN_TRUNK_FORM";
import { createHumanParameterExample } from "../../test/people/createHumanParameterExample";
import type { IHumanSkinPreparationSpec } from "./IHumanSkinPreparationSpec";
import { digestHumanSkinSpec } from "./digestHumanSkinSpec";
import { digestHumanSkinTables } from "./digestHumanSkinTables";
import { digestSkinArgument } from "./digestSkinArgument";

const PARAMETERS: IAutoMovieHumanParameters = createHumanParameterExample();

const SPEC: IHumanSkinPreparationSpec = {
  revision: "specimen",
  skeletonId: "human-realistic",
  parameters: PARAMETERS,
  piecesChord: 0.001,
  contact: true,
};

describe("digestHumanSkinSpec", (): void => {
  test("keeps the forms of the body, the lining and detached crown sources in the construction key only", (): void => {
    const realized: readonly string[] = digestHumanSkinTables({
      tongueContact: true,
      contact: true,
      eyes: true,
    });
    const construction: readonly string[] = digestHumanSkinTables("construction");
    // An already-warm all-features rig must not hide construction inputs.
    for (const digest of realized) assert.ok(construction.includes(digest));
    for (const source of [HUMAN_MOUTH_PRIOR_UPPER, HUMAN_MOUTH_PRIOR_CROWN, HUMAN_SKIN_ASSEMBLY, HUMAN_TRUNK_FORM, HUMAN_LEG_FORM]) {
      const digest: string = digestSkinArgument(source);
      assert.ok(construction.includes(digest));
      assert.ok(!realized.includes(digest));
    }
  });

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
      {
        ...SPEC,
        jaw: {
          type: "central-edge-ruler-v2",
          head: { mouthOpening: 48, mandibularLaterotrusion: 9 },
          leftCondyle: [0, 1540, -45],
          rightCondyle: [0, 1540, 45],
          occlusalForward: [1, 0, 0],
          opening: { observation: "trial", source: "measured", separation: 48, slide: [8, -4] },
        },
      },
      { ...SPEC, contact: false },
      { ...SPEC, includeCoordinates: false },
    ];
    for (const variant of variants)
      assert.notEqual(digestHumanSkinSpec(variant), identity);
  });
});
