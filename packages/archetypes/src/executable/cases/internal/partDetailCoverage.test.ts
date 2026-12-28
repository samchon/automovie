import type { IAutoMoviePart } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import { checkPartDetailCoverage } from "./checkPartDetailCoverage";
import { collectCommittedPartFamilies } from "./collectCommittedPartFamilies";
import type { IPartDetailCheck } from "./IPartDetailCheck";

const BASE_PORT = {
  frame: { xyz: [0, 0, 0] as const, xyzw: [0, 0, 0, 1] as const },
  accepts: "base" as const,
};

function plainBox(): IAutoMoviePart {
  return A.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.1, depth: 0.1 },
      weight: { type: "density", kgPerM3: 500 },
    },
    ports: { base: BASE_PORT },
  });
}

function detailedBox(): IAutoMoviePart {
  return A.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.1, depth: 0.1 },
      weight: { type: "density", kgPerM3: 500 },
    },
    ports: { base: BASE_PORT },
    drawing: {
      type: "revolve",
      profile: [
        { x: 0.05, y: -0.05 },
        { x: 0.08, y: 0 },
        { x: 0.05, y: 0.05 },
      ],
    },
  });
}

describe("part low-vs-high detail inventory coverage", (): void => {
  test("rejects equal low and high detail surfaces unless justified in inventory", (): void => {
    const report: IPartDetailCheck.IReport = checkPartDetailCoverage([
      {
        key: "models/test/PlainUnjustified.ts#PlainUnjustified.part",
        owner: "AC36",
        target: "AC36:PlainUnjustified",
        build: plainBox,
      },
      {
        key: "models/test/PlainJustified.ts#PlainJustified.part",
        owner: "AC36",
        target: "AC36:PlainJustified",
        sameDetailReason: "Simple rectangular block has no finer geometric detail.",
        build: plainBox,
      },
      {
        key: "models/test/DetailedPart.ts#DetailedPart.part",
        owner: "AC36",
        target: "AC36:DetailedPart",
        build: detailedBox,
      },
      {
        key: "models/test/StaleReason.ts#StaleReason.part",
        owner: "AC36",
        target: "AC36:StaleReason",
        sameDetailReason: "Stale excuse even though high drawing exists.",
        build: detailedBox,
      },
    ]);

    assert.equal(report.checked, 4);
    assert.equal(report.differing, 2);
    assert.equal(report.justifiedEqual, 1);
    assert.equal(report.unjustifiedEqual, 1);
    assert.deepEqual(
      report.findings.map(({ kind, key }) => ({ kind, key })),
      [
        {
          kind: "equal-detail",
          key: "models/test/PlainUnjustified.ts#PlainUnjustified.part",
        },
        {
          kind: "stale-same-detail-reason",
          key: "models/test/StaleReason.ts#StaleReason.part",
        },
      ],
    );
  });

  test.each([
    "AC31",
    "AC32",
    "AC33",
    "AC34",
    "AC35",
    "AC36",
    "AC37",
    "AC38",
    "AC39",
  ] as const)(
    "verifies low and high detail surfaces and physical invariance for %s part families",
    (owner): void => {
      const subjects: readonly IPartDetailCheck.ISubject[] =
        collectCommittedPartFamilies().filter((s) => s.owner === owner);
      assert.ok(subjects.length > 0, `Expected committed part families for ${owner}`);

      const report: IPartDetailCheck.IReport = checkPartDetailCoverage(subjects);
      assert.deepEqual(
        report.findings,
        [],
        `${owner}: checked=${report.checked} differing=${report.differing} justifiedEqual=${report.justifiedEqual} unjustifiedEqual=${report.unjustifiedEqual} findings=${report.findings.length}`,
      );
    },
  );
});
