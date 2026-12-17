import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_MOUTH_PRIOR_CROWN } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";
import { HUMAN_MOUTH_PRIOR_SAC } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_SAC";
import type { IHumanBodyConstructionParams } from "../../native-body/construction-params/IHumanBodyConstructionParams";
import { createSyntheticHumanConstructionParams } from "../../test/skin-rig/createSyntheticHumanConstructionParams";
import type { IHumanSkinPreparationSpec } from "./IHumanSkinPreparationSpec";
import { digestHumanSkinSpec } from "./digestHumanSkinSpec";
import { digestHumanSkinTables } from "./digestHumanSkinTables";
import { digestSkinArgument } from "./digestSkinArgument";

const PARAMS: IHumanBodyConstructionParams =
  createSyntheticHumanConstructionParams();

const SPEC: IHumanSkinPreparationSpec = {
  revision: "specimen",
  skeletonId: "human-realistic",
  chord: 0.001,
  chords: { trunk: 0.004, arm: 0.003 },
  grid: { trunk: { phases: 48, stationChord: 0.004 } },
  piecesChord: 0.001,
  eyeGrid: { "eye.globe": { phases: 48, stationChord: 0.0002 } },
  mouthLod: {
    chord: 0.0002,
    collarColumns: 24,
    collarRows: 4,
    crownGrid: { phases: 24, stationChord: 0.0002 },
  },
  method: "linear",
  correctives: true,
  contact: true,
  bodyRig: true,
  specimenDigest: "sha256:" + "1".repeat(64),
  construction: PARAMS,
};

describe("digestHumanSkinSpec", (): void => {
  test("keeps the lining and detached crown sources in the construction key only", (): void => {
    const realized: readonly string[] = digestHumanSkinTables({
      tongueContact: true,
      contact: true,
      eyes: true,
      bodyRig: true,
    });
    const construction: readonly string[] = digestHumanSkinTables("construction");
    // An already-warm all-features rig must not hide construction inputs.
    for (const digest of realized) assert.ok(construction.includes(digest));
    for (const source of [HUMAN_MOUTH_PRIOR_SAC, HUMAN_MOUTH_PRIOR_CROWN]) {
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
        construction: PARAMS,
        specimenDigest: "sha256:" + "1".repeat(64),
        bodyRig: true,
        contact: true,
        correctives: true,
        method: "linear",
        mouthLod: {
          crownGrid: { stationChord: 0.0002, phases: 24 },
          collarRows: 4,
          collarColumns: 24,
          chord: 0.0002,
        },
        eyeGrid: { "eye.globe": { stationChord: 0.0002, phases: 48 } },
        piecesChord: 0.001,
        grid: { trunk: { stationChord: 0.004, phases: 48 } },
        chords: { arm: 0.003, trunk: 0.004 },
        chord: 0.001,
        skeletonId: "human-realistic",
        revision: "specimen",
      }),
      identity,
    );
    // A false flag prepares the same skin as an absent flag: both normalize
    // out of the digest, while a true flag names the driven rig.
    const untrue: IHumanSkinPreparationSpec = { ...SPEC, bodyRig: false };
    assert.equal(
      digestHumanSkinSpec(untrue),
      digestHumanSkinSpec({ ...untrue, bodyRig: undefined }),
    );
    assert.notEqual(digestHumanSkinSpec(untrue), identity);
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

  test("invalidates on any parameter, chord, grid, flag, specimen or revision change", (): void => {
    const identity: string = digestHumanSkinSpec(SPEC);
    function withMouth(
      fields: Partial<IHumanBodyConstructionParams["head"]["mouth"]>,
    ): IHumanSkinPreparationSpec {
      return {
        ...SPEC,
        construction: {
          ...PARAMS,
          head: {
            ...PARAMS.head,
            mouth: { ...PARAMS.head.mouth, ...fields },
          },
        },
      };
    }
    const variants: IHumanSkinPreparationSpec[] = [
      { ...SPEC, revision: "specimen.mirror" },
      withMouth({ partStepMm: PARAMS.head.mouth.partStepMm / 2 }),
      withMouth({ jawOffsetMm: [-70, 20] }),
      withMouth({ gonionOffsetMm: -55 }),
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          head: {
            ...PARAMS.head,
            eye: {
              ...PARAMS.head.eye,
              eyelidPort: {
                ...PARAMS.head.eye.eyelidPort,
                referenceCanthalSpanMm:
                  PARAMS.head.eye.eyelidPort.referenceCanthalSpanMm + 1,
              },
            },
          },
        },
      },
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          nails: {
            ...PARAMS.nails,
            rows: [{ ...PARAMS.nails.rows[0]!, segment: "adjacent" }],
          },
        },
      },
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          nails: { ...PARAMS.nails, chordMm: PARAMS.nails.chordMm / 2 },
        },
      },
      { ...SPEC, skeletonId: "another" },
      { ...SPEC, chord: 0.002 },
      { ...SPEC, chords: { trunk: 0.005, arm: 0.003 } },
      { ...SPEC, chords: undefined },
      { ...SPEC, grid: { trunk: { phases: 64, stationChord: 0.004 } } },
      { ...SPEC, grid: undefined },
      { ...SPEC, piecesChord: 0.002 },
      { ...SPEC, eyeGrid: { "eye.globe": { phases: 32, stationChord: 0.0002 } } },
      { ...SPEC, eyeGrid: undefined },
      { ...SPEC, mouthLod: { ...SPEC.mouthLod!, chord: 0.0003 } },
      { ...SPEC, mouthLod: { ...SPEC.mouthLod!, collarColumns: 16 } },
      { ...SPEC, mouthLod: undefined },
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
      { ...SPEC, method: "dual-quaternion" },
      { ...SPEC, correctives: false },
      { ...SPEC, contact: false },
      { ...SPEC, bodyRig: false },
      { ...SPEC, includeCoordinates: false },
      { ...SPEC, specimenDigest: "sha256:" + "2".repeat(64) },
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          thighSeparation: {
            ...PARAMS.thighSeparation,
            clearanceMm: PARAMS.thighSeparation.clearanceMm + 1,
          },
        },
      },
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          armRoot: {
            ...PARAMS.armRoot,
            foldFill: {
              ...PARAMS.armRoot.foldFill,
              radiusMm: PARAMS.armRoot.foldFill.radiusMm + 1,
            },
          },
        },
      },
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          digitRoots: {
            arm: [],
            leg: [{ ...PARAMS.digitRoots.leg[0]!, chords: [1, 2, 3, 5] }],
          },
        },
      },
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          nails: { ...PARAMS.nails, chordMm: PARAMS.nails.chordMm * 2 },
        },
      },
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          sampling: { ...PARAMS.sampling, layerMm: PARAMS.sampling.layerMm * 2 },
        },
      },
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          crotch: { ...PARAMS.crotch, thighColumns: PARAMS.crotch.thighColumns + 1 },
        },
      },
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          bands: {
            ...PARAMS.bands,
            railMm: { ...PARAMS.bands.railMm, arm: PARAMS.bands.railMm.arm + 1 },
          },
        },
      },
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          nostril: { ...PARAMS.nostril, rimMm: PARAMS.nostril.rimMm + 0.1 },
        },
      },
      {
        ...SPEC,
        construction: {
          ...PARAMS,
          legacyPorts: {
            ...PARAMS.legacyPorts,
            armpitDropMm: PARAMS.legacyPorts.armpitDropMm + 1,
          },
        },
      },
    ];
    for (const variant of variants)
      assert.notEqual(digestHumanSkinSpec(variant), identity);
  });

  test("requires an assembly identity before a wire document can key an archive", () => {
    const missing: IHumanSkinPreparationSpec = JSON.parse(
      JSON.stringify({ ...SPEC, specimenDigest: undefined }),
    );
    assert.throws(() => digestHumanSkinSpec(missing), /assembly source digest/u);
    assert.throws(() => digestHumanSkinSpec({ ...SPEC, specimenDigest: "bad" }), /assembly source digest/u);
  });
});
