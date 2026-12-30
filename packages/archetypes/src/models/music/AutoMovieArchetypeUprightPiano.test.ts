import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { portSites } from "../../internal/test/parts/portSites";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeUprightPiano } from "./AutoMovieArchetypeUprightPiano";

/** Whether the key, numbered 1 from the bottom A, is a black one. */
const black = (key: number): boolean =>
  [1, 3, 6, 8, 10].includes((key + 8) % 12);

describe("AutoMovieArchetypeUprightPiano", (): void => {
  it("rejects a fractional number of keys on the instrument draw", () => {
    assertArchetypeFault(AutoMovieArchetypeUprightPiano.create({
      ...AutoMovieArchetypeUprightPiano.REFERENCE,
      build: { keys: 12.5 },
    }), /whole number.*key/i);
  });

  it("lays 88 keys from the bass at -X, the white ones a seventh of an octave apart and each black one between its neighbours", (): void => {
    readObjects(
      { piano: AutoMovieArchetypeUprightPiano.part({ octave: 0.164 }) },
      ({ site }) => {
        const step = 0.164 / 7;
        const at = (key: number) => site("piano", `key${key}`).at;
        const keys = Array.from({ length: 88 }, (_, key) => key + 1);
        const whites = keys.filter((key) => !black(key));
        for (let i = 1; i < whites.length; ++i)
          assert.ok(
            Math.abs(at(whites[i]!)[0] - at(whites[i - 1]!)[0] - step) < 1e-9,
            `white ${whites[i]} a step from ${whites[i - 1]}`,
          );
        for (const key of keys.filter(black)) {
          assert.ok(
            Math.abs(at(key)[0] - (at(key - 1)[0] + at(key + 1)[0]) / 2) < 1e-9,
            `black ${key} between ${key - 1} and ${key + 1}`,
          );
          assert.ok(at(key)[1] > at(key - 1)[1], `black ${key} above its white`);
          assert.ok(at(key)[2] < at(key - 1)[2], `black ${key} nearer the case`);
        }
      },
    );
  });

  it("lays as many keys as its author states from the pitch they start at, between as many pedals", (): void => {
    readObjects(
      {
        piano: AutoMovieArchetypeUprightPiano.part({
          build: { keys: 13, lowest: 36, pedals: 3 },
        }),
      },
      ({ site, sites }) => {
        const octave = AutoMovieArchetypeUprightPiano.REFERENCE.octave;
        const at = (id: string) => site("piano", id).at;
        const steps = Array.from({ length: 13 }, (_, key) =>
          Math.round(((at(`key${key + 1}`)[0] - at("key1")[0]) / octave) * 14),
        );
        // Half steps of the white keys over one octave from C to C.
        assert.deepEqual(steps, [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 14]);
        assert.equal(sites("piano").includes("key14"), false);
        assert.ok(at("softPedal")[0] < at("middlePedal")[0]);
        assert.ok(at("middlePedal")[0] < at("damperPedal")[0]);
      },
    );
  });
});

it("moulds the case, the keys and the pedals near their cells as the lids open and a key goes down", () => {
  const piano = AutoMovieArchetypeUprightPiano.part({
    width: 1.53,
    depth: 0.61,
    build: { keys: 13, lowest: 36 },
  });
  assertPartDualDetail({ piano });
  assertPartDetail(portSites(piano), {
    ports: ["site:lidGrip", "site:topLidGrip", "site:key1"],
    state: { lid: 90, topLid: 90, key1: 0.01 },
    label: "UprightPiano",
  });
});
