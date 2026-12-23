import type { IEvidenceClaim } from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createDevelopmentContractClaims } from "./createDevelopmentContractClaims";

type Props = Parameters<typeof createDevelopmentContractClaims>[0];

const create = (props: Partial<Props>): IEvidenceClaim[] =>
  createDevelopmentContractClaims({
    stages: {},
    sources: [],
    root: "docs",
    fixedScreenplay: false,
    instructions: false,
    ...props,
  });

test("selects only stages in evidence and roots their checklists in the reference folder", (): void => {
  assert.deepEqual(create({}), []);
  assert.deepEqual(
    create({
      stages: {
        entities: "complete",
        behaviors: "complete",
        composition: "complete",
        catalog: "complete",
      },
      fixedScreenplay: true,
      instructions: true,
    }),
    [],
  );
  assert.deepEqual(
    create({
      stages: { entities: "evidence", behaviors: "disabled" },
      root: "../shared",
    }),
    [
      {
        name: "entities",
        type: "typescript",
        files: ["src/entities/**/*.ts"],
        symbol: ["type", "function"],
        reference: [
          {
            type: "markdown",
            root: "../shared",
            files: ["contracts/development/entities.md"],
            symbol: "h2",
            checklist: true,
          },
        ],
      },
    ],
  );
});

test("checks a kind of source the production describes", (): void => {
  assert.deepEqual(
    create({
      sources: [
        {
          name: "vehicles",
          files: ["src/vehicles/**/*.ts"],
          symbol: ["type"],
          checklists: ["contracts/development/vehicles.md"],
          cites: [{ type: "markdown", files: ["docs/body/settings/**/*.md"], symbol: "file" }],
        },
      ],
    }),
    [
      {
        name: "vehicles",
        type: "typescript",
        files: ["src/vehicles/**/*.ts"],
        symbol: ["type"],
        reference: [
          {
            type: "markdown",
            root: "docs",
            files: ["contracts/development/vehicles.md"],
            symbol: "h2",
            checklist: true,
          },
          { type: "markdown", files: ["docs/body/settings/**/*.md"], symbol: "file" },
        ],
      },
    ],
  );
});

test("changes the evidence unit for a fixed screenplay and checks enabled instructions", (): void => {
  const references = (claims: IEvidenceClaim[], name: string): unknown =>
    claims.find((claim) => claim.name === name)?.reference;
  const authored: unknown = references(
    create({ stages: { composition: "evidence" } }),
    "scenes",
  );
  assert.ok(Array.isArray(authored));
  assert.deepEqual(authored[1], {
    type: "markdown",
    files: ["docs/body/screenplay/**/*.md"],
    symbol: ["h2", "h3"],
  });
  const fixed: IEvidenceClaim[] = create({
    stages: { composition: "evidence" },
    fixedScreenplay: true,
    instructions: true,
  });
  const scenes: unknown = references(fixed, "scenes");
  assert.ok(Array.isArray(scenes));
  assert.equal(scenes.length, 1);
  assert.deepEqual(references(fixed, "fixed screenplay sources"), {
    type: "markdown",
    files: ["docs/body/screenplay/**/*.md"],
    symbol: "file",
  });
  assert.deepEqual(references(fixed, "the code realizes every instruction section"), {
    type: "markdown",
    files: ["docs/instructions/*.md"],
    symbol: "h2",
    noEvidenceExclude: true,
  });
});
