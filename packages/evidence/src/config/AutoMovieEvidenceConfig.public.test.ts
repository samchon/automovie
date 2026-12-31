import type { IEvidenceClaim, IEvidenceConfig } from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, test } from "vitest";

import {
  AutoMovieEvidenceConfig,
  type AutoMovieEvidenceNarrativeScope,
  type AutoMovieEvidenceProductionStage,
  type IAutoMovieEvidenceConfigProps,
  type IAutoMovieEvidenceLayer,
} from "../index";

/** Create an isolated production directory for public API verification. */
function withWorkspace(run: (root: string) => void): void {
  const root: string = fs.mkdtempSync(
    path.join(os.tmpdir(), "automovie-evidence-public-"),
  );
  try {
    run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

/** Write a UTF-8 file inside a temporary workspace, creating parent folders. */
function write(root: string, relative: string, content: string): void {
  const target: string = path.join(root, ...relative.split("/"));
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, "utf8");
}

/** Find one claim by exact name. */
function findClaim(
  config: IEvidenceConfig,
  name: string,
): IEvidenceClaim | undefined {
  return config.claims.find((claim: IEvidenceClaim): boolean => claim.name === name);
}

describe("AutoMovieEvidenceConfig public surface", (): void => {
  test("selects the highest exact legacy round before switching to current reviews", (): void => {
    withWorkspace((root: string): void => {
      write(root, "docs/contracts/story/principles/review.md", "# Review\n\n## Scope\n");
      const base: string = "docs/review/draft/atlas";
      const rounds: string[] = ["0", "9007199254740992", "9007199254740993"];
      for (const round of rounds)
        write(root, `${base}/round-${round}/entry.md`, "# Entry\n");
      function review(): IEvidenceClaim | undefined {
        return findClaim(AutoMovieEvidenceConfig.create({
          location: root,
          engineering: "disabled",
          narrative: { mode: "layers", layers: [{ name: "atlas" }] },
        }), "atlas construction review H2 units keep a current review of their body H2");
      }
      assert.equal(review()?.root, `${base}/round-9007199254740993`);
      rounds.push("09007199254740993");
      write(root, `${base}/round-09007199254740993/entry.md`, "# Same round\n");
      assert.equal(review()?.root, `${base}/round-09007199254740993`);
      write(root, `${base}/entry.md`, "# Current\n");
      const current: IEvidenceClaim | undefined = review();
      assert.equal(current?.root, base);
      for (const round of rounds) assert.ok(current?.files.includes(`!round-${round}/**`));
    });
  });

  test("refuses relative location and retired .agents/skills contract layouts, while allowing explicit skills", (): void => {
    for (const location of ["relative/dir", "./prod", ""])
      assert.throws(
        () => AutoMovieEvidenceConfig.create({ location }),
        /Evidence location must be an absolute project directory/u,
      );

    withWorkspace((root: string): void => {
      write(
        root,
        ".agents/skills/contracts/story/principles/common.md",
        "# Common\n\n## Rule {#rule}\n",
      );
      write(
        root,
        ".agents/skills/contracts/development/entities.md",
        "# Entities\n\n## Rule {#rule}\n",
      );
      assert.throws(
        () => AutoMovieEvidenceConfig.create({ location: root }),
        /\.agents\/skills\/contracts\/development -> docs\/contracts\/development, \.agents\/skills\/contracts\/story -> docs\/contracts\/story/u,
      );

      // Explicit skills opt-in reads shared contracts from the named folder.
      const explicit: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: root,
        skills: ".agents/skills",
        development: { entities: "evidence" },
      });
      assert.deepEqual(findClaim(explicit, "entities")?.reference, [
        {
          type: "markdown",
          root: ".agents/skills",
          files: ["contracts/development/entities.md"],
          symbol: "h2",
          checklist: true,
        },
      ]);

      // Production-owned work/language contracts are still refused under .agents/skills.
      write(
        root,
        ".agents/skills/contracts/story/work/principles/tone.md",
        "# Tone\n",
      );
      assert.throws(
        () =>
          AutoMovieEvidenceConfig.create({
            location: root,
            skills: ".agents/skills",
          }),
        /\.agents\/skills\/contracts\/story\/work -> docs\/contracts\/work/u,
      );
    });
  });

  test("resolves shared external skills, engineering stages, research stages, and clones extra claims", (): void => {
    withWorkspace((outer: string): void => {
      const shared: string = path.join(outer, "shared-contracts");
      const prod: string = path.join(outer, "productions", "harbor");
      fs.mkdirSync(prod, { recursive: true });
      write(
        shared,
        "contracts/development/entities.md",
        "# Entities\n\n## Rule {#rule}\n",
      );
      write(
        prod,
        "docs/research/001-optics.md",
        "# Optics\n\n## Lens {#lens}\n",
      );

      const extraClaim: IEvidenceClaim = {
        name: "custom check",
        type: "markdown",
        files: ["notes/**/*.md"],
        symbol: "h2",
        reference: { type: "markdown", files: ["spec.md"], symbol: "h2" },
      };
      const extraList: IEvidenceClaim[] = [extraClaim];

      const relativeSkills: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: prod,
        skills: "../../shared-contracts",
        engineering: "evidence",
        development: { entities: "evidence" },
        research: "evidence",
        claims: extraList,
      });
      const absoluteSkills: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: prod,
        skills: shared,
        engineering: "evidence",
        development: { entities: "evidence" },
        research: "evidence",
        claims: extraList,
      });
      assert.deepEqual(absoluteSkills, relativeSkills);
      assert.deepEqual(findClaim(relativeSkills, "entities")?.reference, [
        {
          type: "markdown",
          root: "../../shared-contracts",
          files: ["contracts/development/entities.md"],
          symbol: "h2",
          checklist: true,
        },
      ]);
      assert.ok(findClaim(relativeSkills, "research studies") !== undefined);

      // Mutating caller input does not mutate returned config.
      extraList.push({
        name: "mutated",
        type: "markdown",
        files: ["x.md"],
        symbol: "h2",
        reference: { type: "markdown", files: ["y.md"], symbol: "h2" },
      });
      extraClaim.name = "changed";
      assert.equal(findClaim(relativeSkills, "custom check")?.name, "custom check");
      assert.equal(findClaim(relativeSkills, "mutated"), undefined);

      // Engineering and research complete/disabled states behave identically.
      const disabled: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: prod,
        engineering: "disabled",
        research: "disabled",
      });
      const complete: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: prod,
        engineering: "complete",
        research: "complete",
      });
      assert.deepEqual(complete, disabled);
      assert.deepEqual(disabled, { severity: "error", claims: [] });

      // Unknown runtime stage values are refused on every stage property.
      const badStage = "draft" as AutoMovieEvidenceProductionStage;
      assert.throws(
        () =>
          AutoMovieEvidenceConfig.create({
            location: prod,
            engineering: badStage,
          }),
        /Unknown stage of engineering/u,
      );
      assert.throws(
        () =>
          AutoMovieEvidenceConfig.create({
            location: prod,
            research: badStage,
          }),
        /Unknown stage of research/u,
      );
      for (const field of [
        "entities",
        "behaviors",
        "composition",
        "catalog",
      ] as const)
        assert.throws(
          () =>
            AutoMovieEvidenceConfig.create({
              location: prod,
              development: { [field]: badStage },
            }),
          new RegExp(`Unknown stage of development\\.${field}`, "u"),
        );
    });
  });

  test("covers development stages, catalog checks, custom sources, and described-layer screenplay paths", (): void => {
    withWorkspace((root: string): void => {
      write(root, "docs/drama/script/001-open.md", "# Open\n\n## Beat {#b1}\n");
      write(root, "docs/bible/props/lantern.md", "# Lantern\n\n## Flame {#f}\n");

      // Explicit catalog: "evidence" fails when catalog files or acceptance are missing.
      assert.throws(
        () =>
          AutoMovieEvidenceConfig.create({
            location: root,
            engineering: "disabled",
            development: { catalog: "evidence" },
          }),
        /review catalog/iu,
      );

      write(
        root,
        "src/composition/scenes/catalog/lantern.ts",
        "export function lanternCase(): void {}\n",
      );
      write(
        root,
        "src/composition/films/catalog.ts",
        "export function catalogFilm(): void {}\n",
      );
      write(root, "docs/acceptance/catalog.md", "# Accepted\n");

      // Described layers with custom screenplay root drive composition claims.
      const customScreenplay: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: root,
        engineering: "disabled",
        narrative: {
          mode: "layers",
          layers: [
            { name: "bible", root: "docs/bible" },
            {
              name: "screenplay",
              root: "docs/drama/script",
              cites: [{ layer: "bible" }],
            },
          ],
        },
        development: {
          entities: "evidence",
          behaviors: "evidence",
          composition: "evidence",
          sources: [
            {
              name: "props",
              files: ["src/props/**/*.ts"],
              symbol: "type",
              checklists: ["contracts/development/props.md"],
              cites: [{ layer: "bible", units: "file" }],
            },
          ],
        },
      });
      assert.deepEqual(findClaim(customScreenplay, "scenes")?.reference, [
        {
          type: "markdown",
          root: "docs",
          files: ["contracts/development/composition.md"],
          symbol: "h2",
          checklist: true,
        },
        {
          type: "markdown",
          files: ["docs/drama/script/**/*.md", "!docs/drama/script/**/index.md"],
          symbol: ["h2", "h3"],
        },
      ]);
      assert.deepEqual(findClaim(customScreenplay, "films")?.reference, [
        {
          type: "markdown",
          root: "docs",
          files: ["contracts/development/films.md"],
          symbol: "h2",
          checklist: true,
        },
        {
          type: "markdown",
          files: ["docs/drama/script/**/*.md", "!docs/drama/script/**/index.md"],
          symbol: "file",
        },
      ]);
      assert.ok(findClaim(customScreenplay, "behaviors") !== undefined);
      assert.ok(findClaim(customScreenplay, "review catalog") !== undefined);
      assert.deepEqual(findClaim(customScreenplay, "props"), {
        name: "props",
        type: "typescript",
        files: ["src/props/**/*.ts"],
        symbol: ["type"],
        reference: [
          {
            type: "markdown",
            root: "docs",
            files: ["contracts/development/props.md"],
            symbol: "h2",
            checklist: true,
          },
          {
            type: "markdown",
            files: ["docs/bible/**/*.md", "!docs/bible/**/index.md"],
            symbol: "file",
          },
        ],
      });

      // Described layers with NO screenplay layer do not hardcode a missing docs/body/screenplay path.
      const noScreenplayLayer: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: root,
        engineering: "disabled",
        narrative: {
          mode: "layers",
          layers: [{ name: "bible", root: "docs/bible" }],
        },
        development: { composition: "evidence", catalog: "disabled" },
      });
      assert.deepEqual(findClaim(noScreenplayLayer, "scenes")?.reference, [
        {
          type: "markdown",
          root: "docs",
          files: ["contracts/development/composition.md"],
          symbol: "h2",
          checklist: true,
        },
      ]);
      assert.deepEqual(findClaim(noScreenplayLayer, "films")?.reference, [
        {
          type: "markdown",
          root: "docs",
          files: ["contracts/development/films.md"],
          symbol: "h2",
          checklist: true,
        },
      ]);

      // Any described layer marked realized drives composition claims, even with a leftover docs/body/screenplay folder.
      write(root, "docs/drama/shooting/001-open.md", "# Open\n\n## Shot {#s1}\n");
      write(root, "docs/body/screenplay/stale.md", "# Stale\n\n## Old {#old}\n");
      const realizedCustomLayer: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: root,
        engineering: "disabled",
        narrative: {
          mode: "layers",
          layers: [
            { name: "bible", root: "docs/bible" },
            {
              name: "shooting-script",
              root: "docs/drama/shooting",
              cites: [{ layer: "bible" }],
              realized: true,
            },
          ],
        },
        development: { composition: "evidence", catalog: "disabled" },
      });
      assert.deepEqual(findClaim(realizedCustomLayer, "scenes")?.reference, [
        {
          type: "markdown",
          root: "docs",
          files: ["contracts/development/composition.md"],
          symbol: "h2",
          checklist: true,
        },
        {
          type: "markdown",
          files: [
            "docs/drama/shooting/**/*.md",
            "!docs/drama/shooting/**/index.md",
          ],
          symbol: ["h2", "h3"],
        },
      ]);
      assert.deepEqual(findClaim(realizedCustomLayer, "films")?.reference, [
        {
          type: "markdown",
          root: "docs",
          files: ["contracts/development/films.md"],
          symbol: "h2",
          checklist: true,
        },
        {
          type: "markdown",
          files: [
            "docs/drama/shooting/**/*.md",
            "!docs/drama/shooting/**/index.md",
          ],
          symbol: "file",
        },
      ]);

      // Explicitly opting a screenplay layer out with realized: false leaves composition without a screenplay citation.
      const optedOutScreenplay: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: root,
        engineering: "disabled",
        narrative: {
          mode: "layers",
          layers: [
            { name: "screenplay", root: "docs/drama/script", realized: false },
          ],
        },
        development: { composition: "evidence", catalog: "disabled" },
      });
      assert.deepEqual(findClaim(optedOutScreenplay, "scenes")?.reference, [
        {
          type: "markdown",
          root: "docs",
          files: ["contracts/development/composition.md"],
          symbol: "h2",
          checklist: true,
        },
      ]);
      assert.deepEqual(findClaim(optedOutScreenplay, "films")?.reference, [
        {
          type: "markdown",
          root: "docs",
          files: ["contracts/development/films.md"],
          symbol: "h2",
          checklist: true,
        },
      ]);

      // Marking more than one layer as realized is refused.
      assert.throws(
        () =>
          AutoMovieEvidenceConfig.create({
            location: root,
            engineering: "disabled",
            narrative: {
              mode: "layers",
              layers: [
                { name: "shooting-script", realized: true },
                { name: "boards", realized: true },
              ],
            },
          }),
        /At most one layer may be marked realized/u,
      );

      // Invalid sources are refused through AutoMovieEvidenceConfig.create.
      assert.throws(
        () =>
          AutoMovieEvidenceConfig.create({
            location: root,
            engineering: "disabled",
            development: {
              sources: [{ name: "empty", files: ["src/empty/**/*.ts"] }],
            },
          }),
        /empty needs a checklist or a story layer/u,
      );
      assert.throws(
        () =>
          AutoMovieEvidenceConfig.create({
            location: root,
            engineering: "disabled",
            narrative: { mode: "none" },
            development: {
              sources: [
                {
                  name: "orphan",
                  files: ["src/orphan/**/*.ts"],
                  cites: [{ layer: "bible" }],
                },
              ],
            },
          }),
        /selects no narrative layers/u,
      );
    });
  });

  test("covers described layers: citations, single without hosts, instructions, contracts, outline pair, colliding anchors, and errors", (): void => {
    withWorkspace((root: string): void => {
      write(root, "docs/instructions/deep/001-rule.md", "# Rule\n\n## Tone {#tone}\n");
      write(root, "docs/contracts/story/principles/world.md", "# World\n\n## Consistency {#c}\n");
      write(root, "docs/contracts/story/obligations/world.md", "# World\n\n## Coverage {#cov}\n");
      write(root, "docs/bible/cast/hero.md", "# Hero\n\n## Arc {#arc}\n");
      write(root, "docs/bible/outline/index.md", "# Outline\n\n## Cast {#cast}\n\n### Hero {#cast--hero}\n");
      write(root, "docs/boards/001-panel.md", "# Panel\n\n## Shot {#shot}\n");

      // Without principles/index.md + obligations/index.md pair, existing outline emits part coverage only.
      const withoutPair: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: root,
        engineering: "disabled",
        narrative: {
          mode: "layers",
          layers: [
            {
              name: "bible",
              root: "docs/bible",
              files: ["**/*.md", "!outline/index.md", "!**/index.md"],
              outline: "outline/index.md",
              instructions: "every",
              contracts: ["world"],
            },
            {
              name: "boards",
              root: "docs/boards",
              instructions: "selected",
              cites: [
                // single: true without hosts defaults to "file" (both separate and joined)
                { layer: "bible", units: "h2", single: true },
                {
                  layer: "bible",
                  units: "file",
                  single: true,
                  exclusion: false,
                },
                {
                  layer: "bible",
                  hosts: "h2",
                  except: ["cast/**"],
                  exclusion: false,
                },
              ],
            },
          ],
          claims: [
            {
              name: "layers extra",
              type: "markdown",
              files: ["docs/boards/**/*.md"],
              symbol: "file",
              reference: { type: "markdown", files: ["docs/bible/**/*.md"], symbol: "file" },
            },
          ],
        },
      });
      assert.ok(
        findClaim(
          withoutPair,
          "each bible file belongs to exactly one part of the outline",
        ) !== undefined,
      );
      assert.ok(
        findClaim(withoutPair, "the bible canon realizes every user instruction") !==
          undefined,
      );
      const bibleH2: IEvidenceClaim | undefined = findClaim(
        withoutPair,
        "bible H2 units answer their principle checklists",
      );
      assert.deepEqual(bibleH2?.reference, [
        {
          type: "markdown",
          root: "docs/contracts/story",
          files: ["principles/world.md"],
          symbol: "h2",
          checklist: true,
          noEvidenceExclude: true,
        },
      ]);
      assert.ok(
        withoutPair.claims.some(
          (claim: IEvidenceClaim): boolean =>
            JSON.stringify(claim.reference).includes("obligations/world.md"),
        ),
      );
      const boardInstruction: IEvidenceClaim | undefined = findClaim(
        withoutPair,
        "the boards canon realizes every user instruction",
      );
      assert.deepEqual(boardInstruction?.reference, {
        type: "markdown",
        files: ["docs/instructions/**/*.md"],
        symbol: "h2",
        noEvidenceExclude: false,
      });

      // single: true without hosts sets symbol: "file" rather than leaving symbol undefined.
      const singleSeparate: IEvidenceClaim | undefined = findClaim(
        withoutPair,
        "boards file consumers cite their bible dependencies",
      );
      assert.equal(singleSeparate?.symbol, "file");
      assert.deepEqual(singleSeparate?.reference, {
        type: "markdown",
        files: [
          "docs/bible/**/*.md",
          "!docs/bible/outline/index.md",
          "!docs/bible/**/index.md",
        ],
        symbol: "h2",
        uniqueEvidence: true,
        singleEvidencePerSymbol: true,
      });

      // single: true with exclusion: false and omitted hosts joins the file-host claim.
      const boardsUnitFiles: IEvidenceClaim | undefined = findClaim(
        withoutPair,
        "boards unit files account for the layers they inherit",
      );
      assert.equal(boardsUnitFiles?.symbol, "file");
      assert.deepEqual(boardsUnitFiles?.reference, [
        {
          type: "markdown",
          files: [
            "docs/bible/**/*.md",
            "!docs/bible/outline/index.md",
            "!docs/bible/**/index.md",
          ],
          symbol: "file",
          noEvidenceExclude: true,
          uniqueEvidence: true,
          singleEvidencePerSymbol: true,
        },
      ]);

      // hosts: "h2" with exclusion: false joins the H2 unit claim with except applied.
      const boardsH2: IEvidenceClaim | undefined = findClaim(
        withoutPair,
        "boards H2 units answer their principle checklists, and account for the layers they inherit",
      );
      assert.ok(Array.isArray(boardsH2?.reference));
      assert.deepEqual(boardsH2.reference, [
        {
          type: "markdown",
          files: [
            "docs/bible/**/*.md",
            "!docs/bible/outline/index.md",
            "!docs/bible/**/index.md",
            "!docs/bible/cast/**",
          ],
          symbol: "h2",
          noEvidenceExclude: true,
        },
      ]);
      assert.ok(findClaim(withoutPair, "layers extra") !== undefined);

      // Partial outline contract pair throws.
      write(root, "docs/contracts/story/principles/index.md", "# P\n\n## Part {#p}\n");
      assert.throws(
        () =>
          AutoMovieEvidenceConfig.create({
            location: root,
            engineering: "disabled",
            narrative: {
              mode: "layers",
              layers: [
                {
                  name: "bible",
                  root: "docs/bible",
                  files: ["**/*.md", "!outline/index.md", "!**/index.md"],
                  outline: "outline/index.md",
                },
              ],
            },
          }),
        /must be installed as a pair/u,
      );

      // Full outline contract pair activates the 3 outline claims & validation.
      write(root, "docs/contracts/story/obligations/index.md", "# O\n\n## Order {#o}\n");
      const withPair: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: root,
        engineering: "disabled",
        narrative: {
          mode: "layers",
          layers: [
            {
              name: "bible",
              root: "docs/bible",
              files: ["**/*.md", "!outline/index.md", "!**/index.md"],
              outline: "outline/index.md",
              stage: "evidence",
            },
          ],
        },
      });
      assert.ok(
        findClaim(
          withPair,
          "each bible file corresponds to exactly one outline entry",
        ) !== undefined,
      );

      // Colliding outline anchors (a/b.md and a--b.md) are refused explicitly.
      write(root, "docs/bible/cast--hero.md", "# Duplicate Anchor\n");
      assert.throws(
        () =>
          AutoMovieEvidenceConfig.create({
            location: root,
            engineering: "disabled",
            narrative: {
              mode: "layers",
              layers: [
                {
                  name: "bible",
                  root: "docs/bible",
                  files: ["**/*.md", "!outline/index.md", "!**/index.md"],
                  outline: "outline/index.md",
                },
              ],
            },
          }),
        /share the outline anchor #cast--hero/u,
      );

      // Layer definition errors are refused through AutoMovieEvidenceConfig.create.
      const badLayers: readonly [IAutoMovieEvidenceLayer[], RegExp][] = [
        [[{ name: "a/b" }], /one folder name/u],
        [[{ name: "same" }, { name: "same" }], /Two layers are named/u],
        [[{ name: "a", cites: [{ layer: "missing" }] }], /no other listed layer/u],
        [[{ name: "a", cites: [{ layer: "a" }] }], /no other listed layer/u],
        [[{ name: "a", root: "../outside" }], /relative folder path/u],
        [
          [{ name: "a", stage: "draft" as AutoMovieEvidenceProductionStage }],
          /Unknown stage of a/u,
        ],
      ];
      for (const [layers, pattern] of badLayers)
        assert.throws(
          () =>
            AutoMovieEvidenceConfig.create({
              location: root,
              engineering: "disabled",
              narrative: { mode: "layers", layers },
            }),
          pattern,
        );
    });
  });

  test("covers short and long routes, scopes, missing pilot folder, construction index fallback, and mode none", (): void => {
    withWorkspace((root: string): void => {
      write(root, "docs/instructions/001-tone.md", "# Tone\n\n## Voice {#voice}\n");
      write(root, "docs/contracts/story/principles/index.md", "# P\n\n## Part {#p}\n");
      write(root, "docs/contracts/story/obligations/index.md", "# O\n\n## Order {#o}\n");
      write(root, "docs/body/brief/cast/mira.md", "# Mira\n\n## Trait {#t}\n");
      write(root, "docs/body/settings/cast/mira.md", "# Mira\n\n## Trait {#t}\n");
      write(
        root,
        "docs/body/settings/outline/index.md",
        "# Outline\n\n## Cast {#c}\n\n### Mira {#cast--mira}\n",
      );
      write(root, "docs/body/treatments/001-open.md", "# Open\n\n## Beat {#b}\n");
      write(root, "docs/body/scripts/001-opening/001-ep.md", "# Ep\n\n## Scene {#s}\n");
      write(root, "docs/body/screenplay/001-opening/001-ep/001-s.md", "# S\n\n## Shot {#sh}\n");

      // Short route: omitted scope equals explicit complete-work, auto-research activates with a study, and handover keeps earlier work discovery active.
      write(root, "docs/research/001-study.md", "# Study\n\n## Fact {#fact}\n");
      write(
        root,
        "docs/contracts/work/discovery/results.md",
        "# Results\n",
      );
      const shortDefault: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: root,
        engineering: "disabled",
        narrative: {
          mode: "short",
          construction: { brief: "evidence", screenplay: "disabled" },
        },
      });
      const shortCompleteWork: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: root,
        engineering: "disabled",
        narrative: {
          mode: "short",
          scope: { mode: "complete-work" },
          construction: { brief: "evidence", screenplay: "disabled" },
        },
      });
      assert.deepEqual(shortCompleteWork, shortDefault);
      assert.ok(findClaim(shortDefault, "research studies") !== undefined);
      assert.deepEqual(
        findClaim(
          shortDefault,
          "the screenplay canon realizes every user instruction",
        )?.reference,
        {
          type: "markdown",
          root: "docs",
          files: ["instructions/*.md"],
          symbol: "h2",
          noEvidenceExclude: true,
        },
      );
      const shortHandover: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: root,
        engineering: "disabled",
        research: "complete",
        narrative: {
          mode: "short",
          construction: { brief: "complete", screenplay: "evidence" },
        },
      });
      assert.equal(
        findClaim(shortHandover, "brief H2 units answer their principle checklists")
          ?.disabled,
        true,
      );
      assert.equal(
        findClaim(
          shortHandover,
          "screenplay H2 units answer their principle checklists, and account for the layers they inherit",
        )?.disabled,
        false,
      );
      assert.equal(findClaim(shortHandover, "research studies"), undefined);

      // Long route: omitted index follows settings; explicit index overrides settings; all stages wire cleanly.
      const longIndexFollows: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: root,
        engineering: "disabled",
        narrative: {
          mode: "long",
          construction: { settings: "evidence", treatments: "evidence" },
        },
      });
      assert.equal(
        findClaim(
          longIndexFollows,
          "treatments H2 units answer their principle checklists, and account for the layers they inherit",
        )?.disabled,
        false,
      );
      assert.equal(
        findClaim(
          longIndexFollows,
          "settings outline parts answer their own principle checklist",
        )?.disabled,
        false,
      );
      const longIndexOverride: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: root,
        engineering: "disabled",
        narrative: {
          mode: "long",
          construction: { settings: "complete", index: "evidence" },
        },
      });
      assert.equal(
        findClaim(
          longIndexOverride,
          "settings H2 units answer their principle checklists",
        )?.disabled,
        true,
      );
      assert.equal(
        findClaim(
          longIndexOverride,
          "settings outline parts answer their own principle checklist",
        )?.disabled,
        false,
      );

      // Long route: first-part-pilot scopes partitioned layers and refuses missing pilot part.
      const pilot: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: root,
        engineering: "disabled",
        narrative: {
          mode: "long",
          scope: { mode: "first-part-pilot", part: "001-opening" },
          construction: { scripts: "evidence", screenplay: "evidence" },
        },
      });
      assert.deepEqual(
        findClaim(
          pilot,
          "scripts unit files account for the layers they inherit",
        )?.files,
        ["scripts/**/001-opening/**/*.md", "!scripts/**/index.md"],
      );
      assert.throws(
        () =>
          AutoMovieEvidenceConfig.create({
            location: root,
            engineering: "disabled",
            narrative: {
              mode: "long",
              scope: { mode: "first-part-pilot", part: "999-missing" },
              construction: { scripts: "evidence" },
            },
          }),
        /First-part pilot folder "999-missing" matches no files/u,
      );
      assert.throws(
        () =>
          AutoMovieEvidenceConfig.create({
            location: root,
            engineering: "disabled",
            narrative: {
              mode: "short",
              scope: {
                mode: "first-part-pilot",
                part: "001-opening",
              } as AutoMovieEvidenceNarrativeScope as { mode: "complete-work" },
            },
          }),
        /Only partitioned production routes support a first-part pilot/u,
      );

      // Out-of-route construction stages are refused for both evidence and complete.
      const routeRefusals: readonly [IAutoMovieEvidenceConfigProps, RegExp][] = [
        [
          {
            location: root,
            engineering: "disabled",
            narrative: { mode: "short", construction: { settings: "evidence" } },
          },
          /must stay disabled: settings/u,
        ],
        [
          {
            location: root,
            engineering: "disabled",
            narrative: { mode: "short", construction: { index: "complete" } },
          },
          /Only long productions author a settings outline/u,
        ],
        [
          {
            location: root,
            engineering: "disabled",
            narrative: { mode: "long", construction: { brief: "complete" } },
          },
          /must stay disabled: brief/u,
        ],
      ];
      for (const [props, pattern] of routeRefusals)
        assert.throws(() => AutoMovieEvidenceConfig.create(props), pattern);

      // mode: "none" with fixed screenplay, top-level instructions, and extra claims.
      const noneFixed: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        location: root,
        engineering: "disabled",
        narrative: {
          mode: "none",
          screenplay: "fixed",
          claims: [
            {
              name: "none extra",
              type: "markdown",
              files: ["docs/body/screenplay/**/*.md"],
              symbol: "file",
              reference: {
                type: "markdown",
                files: ["docs/instructions/*.md"],
                symbol: "h2",
              },
            },
          ],
        },
        development: { composition: "evidence", catalog: "disabled" },
      });
      assert.equal(noneFixed.severity, "error");
      assert.deepEqual(
        noneFixed.claims.map((claim: IEvidenceClaim): string => claim.name ?? ""),
        [
          "scenes",
          "films",
          "fixed screenplay sources",
          "the code realizes every instruction section",
          "none extra",
        ],
      );
      assert.deepEqual(
        findClaim(noneFixed, "the code realizes every instruction section")
          ?.reference,
        {
          type: "markdown",
          files: ["docs/instructions/*.md"],
          symbol: "h2",
          noEvidenceExclude: true,
        },
      );
    });
  });

  test("enables requireSatisfied on all assembled story, screenplay, review, engineering, development and research references while preserving grouped symbols and custom claims", (): void => {
    withWorkspace((root: string): void => {
      write(root, "docs/instructions/001-tone.md", "# Tone\n\n## Voice {#voice}\n");
      write(root, "docs/contracts/story/principles/index.md", "# P\n\n## Part {#p}\n");
      write(root, "docs/contracts/story/obligations/index.md", "# O\n\n## Order {#o}\n");
      write(root, "docs/contracts/story/principles/review.md", "# R\n\n## Check {#c}\n");
      write(root, "docs/contracts/story/obligations/review.md", "# RV\n\n## Verdict {#v}\n");
      write(root, "docs/body/settings/cast/mira.md", "# Mira\n\n## Trait {#t}\n");
      write(
        root,
        "docs/body/settings/outline/index.md",
        "# Outline\n\n## Cast {#c}\n\n### Mira {#cast--mira}\n",
      );
      write(root, "docs/body/treatments/001-open.md", "# Open\n\n## Beat {#b}\n");
      write(root, "docs/body/scripts/001-opening/001-ep.md", "# Ep\n\n## Scene {#s}\n");
      write(root, "docs/body/screenplay/001-opening/001-ep/001-s.md", "# S\n\n## Shot {#sh}\n");
      write(root, "docs/review/draft/screenplay/001-opening/001-ep/001-s.md", "# Review\n");
      write(root, "docs/research/001-study.md", "# Study\n\n## Fact {#f}\n");
      write(root, "src/composition/scenes/catalog/mira.ts", "export function miraCase(): void {}\n");
      write(root, "src/composition/films/catalog.ts", "export function catalogFilm(): void {}\n");
      write(root, "docs/acceptance/catalog.md", "# Accepted\n");

      const customClaim: IEvidenceClaim = {
        name: "custom native",
        type: "markdown",
        files: ["docs/notes/**/*.md"],
        symbol: "file",
        reference: { type: "markdown", files: ["docs/spec.md"], symbol: "file" },
      };
      const narrativeCustomClaim: IEvidenceClaim = {
        name: "narrative custom native",
        type: "markdown",
        files: ["docs/notes/**/*.md"],
        symbol: "h2",
        reference: {
          type: "markdown",
          files: ["docs/spec.md"],
          symbol: "h2",
          requireSatisfied: false,
        },
      };
      const baseProps: IAutoMovieEvidenceConfigProps = {
        location: root,
        engineering: "evidence",
        research: "evidence",
        claims: [customClaim],
        narrative: {
          mode: "long",
          construction: {
            settings: "evidence",
            treatments: "evidence",
            scripts: "evidence",
            screenplay: "evidence",
          },
          claims: [narrativeCustomClaim],
        },
        development: {
          entities: "evidence",
          behaviors: "evidence",
          composition: "evidence",
          catalog: "evidence",
          sources: [
            {
              name: "custom source",
              files: ["src/props/**/*.ts"],
              checklists: ["contracts/development/props.md"],
              cites: [{ layer: "screenplay", units: "file" }],
            },
          ],
        },
      };
      const withoutFlag: IEvidenceConfig = AutoMovieEvidenceConfig.create(baseProps);
      const withFlag: IEvidenceConfig = AutoMovieEvidenceConfig.create({
        ...baseProps,
        requireSatisfied: true,
      });

      assert.equal(withFlag.claims.length, withoutFlag.claims.length);
      for (const [index, claim] of withFlag.claims.entries()) {
        const baseline: IEvidenceClaim = withoutFlag.claims[index]!;
        assert.equal(claim.name, baseline.name);
        assert.deepEqual(claim.symbol, baseline.symbol);
        const refs = Array.isArray(claim.reference)
          ? claim.reference
          : [claim.reference];
        const baseRefs = Array.isArray(baseline.reference)
          ? baseline.reference
          : [baseline.reference];
        assert.equal(refs.length, baseRefs.length, claim.name);
        if (claim.name === "custom native" || claim.name === "narrative custom native") {
          assert.deepEqual(claim, baseline);
          continue;
        }
        for (const [refIndex, ref] of refs.entries()) {
          assert.equal(baseRefs[refIndex]!.requireSatisfied, undefined, claim.name);
          assert.equal(ref.requireSatisfied, true, claim.name);
          assert.deepEqual(
            { ...baseRefs[refIndex]!, requireSatisfied: true },
            ref,
            claim.name,
          );
        }
      }
    });
  });
});
