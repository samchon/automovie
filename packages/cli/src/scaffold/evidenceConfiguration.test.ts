import { AutoMovieEvidenceConfig } from "@automovie/evidence";
import {
  EvidenceChecker,
  type IEvidenceCheckAnalysis,
  type IEvidenceConfig,
} from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "vitest";

import { AutoMovieCliScaffold } from "./AutoMovieCliScaffold";

/** A scene of a film with parts and episodes, and with a four-digit number. */
const SCENE: string =
  "docs/body/screenplay/harbor/002-part/010-episode/1000-dock.md";

/** The code that stages the scene. */
const STAGE: string = "src/composition/scenes/harbor/1000-dock/dockScene.ts";

/** A film whose settings hold a folder that no instruction names. */
const FEATURE: Readonly<Record<string, string>> = {
  "docs/body/settings/outline/index.md": "# Outline\n\n## Vehicles\n",
  "docs/body/settings/vehicles/crane.md":
    "# Crane\n\n## Reach {#reach}\n\nForty metres.\n",
  "docs/body/treatments/010-lift.md":
    "# Lift\n\n## The crane lifts Mira {#e010}\n\n<!-- @evidence docs/body/settings/vehicles/crane.md#reach Within its reach. (satisfied: true) -->\n",
  "docs/body/scripts/002-part/010-episode.md":
    "# Episode\n\n## Dock {#dock}\n\n<!-- @evidence docs/body/treatments/010-lift.md#e010 Stages the lift. (satisfied: true) -->\n",
  [SCENE]:
    "# Scene\n\n## The hook drops {#s01}\n\n<!-- @evidence docs/body/scripts/002-part/010-episode.md#dock Plays it. (satisfied: true) -->\n",
  [STAGE]: `/** @evidence ${SCENE} Stages this scene. (satisfied: true) */\nexport function dockScene(): void {}\n`,
  "src/entities/props/crane/Crane.ts":
    "/** @evidence docs/body/settings/vehicles/crane.md Builds it. (satisfied: true) */\nexport class Crane {}\n",
};

test("the starter's table finds every layer of a film with parts and episodes and an unnamed settings folder", async (): Promise<void> => {
  assert.deepEqual(await check(FEATURE), { active: 5, missing: [] });
});

test("the starter's table reports the unit whose citation is missing", async (): Promise<void> => {
  const cases: readonly [citing: string, missing: string][] = [
    [
      "docs/body/treatments/010-lift.md",
      "docs/body/settings/vehicles/crane.md#reach",
    ],
    [SCENE, "docs/body/scripts/002-part/010-episode.md#dock"],
    [STAGE, SCENE],
  ];
  for (const [citing, missing] of cases)
    assert.deepEqual(
      await check({
        ...FEATURE,
        [citing]: FEATURE[citing]!.replaceAll("@evidence ", "Uses "),
      }),
      { active: 5, missing: [missing] },
    );
});

test("the starter's table holds for a short with a brief and for a new production", async (): Promise<void> => {
  assert.deepEqual(
    await check({
      "docs/body/brief/animals/horse.md":
        "# Horse\n\n## Gait {#gait}\n\nIt trots.\n",
      "docs/body/screenplay/spot/010-open.md":
        "# Open\n\n## It trots in {#s01}\n\n<!-- @evidence docs/body/brief/animals/horse.md#gait Shows it. (satisfied: true) -->\n",
    }),
    { active: 1, missing: [] },
  );
  assert.deepEqual(await check({}), { active: 0, missing: [] });
});

/** One screenplay heading cites both script headings. The unused setting is excluded. */
const GROUPED: Readonly<Record<string, string>> = {
  "docs/body/settings/vehicles/crane.md":
    "# Crane\n\n## Reach {#reach}\n\nForty metres.\n\n## Load {#load}\n\nTen tonnes.\n",
  "docs/body/settings/vehicles/unused.md":
    "# Unused\n\n## Note {#note}\n\nBackground only.\n",
  "docs/body/treatments/010-lift.md":
    "# Lift\n\n## The crane lifts Mira {#e010}\n\n<!-- @evidence docs/body/settings/vehicles/crane.md Covers reach and load together. (satisfied: true) -->\n<!-- @evidenceExclude docs/body/settings/vehicles/unused.md Not staged in this treatment. -->\n",
  "docs/body/scripts/002-part/010-episode.md":
    "# Episode\n\n## Dock {#dock}\n\n<!-- @evidence docs/body/treatments/010-lift.md#e010 Stages the lift. (satisfied: true) -->\n\n## Pier {#pier}\n\nFollow-through.\n",
  [SCENE]:
    "# Scene\n\n## Full dock sequence {#s01}\n\n<!-- @evidence docs/body/scripts/002-part/010-episode.md Realizes the whole episode sequence as one grouped unit. (satisfied: true) -->\n",
  [STAGE]:
    `/** @evidence ${SCENE} Stages the whole dock scene. (satisfied: true) */\nexport function dockScene(): void {}\n`,
  "src/entities/props/crane/Crane.ts":
    "/**\n * @evidence docs/body/settings/vehicles/crane.md Builds crane. (satisfied: true)\n * @evidenceExclude docs/body/settings/vehicles/unused.md Unused background note.\n */\nexport class Crane {}\n",
};

test("the starter's table enforces satisfaction on grouped broad units and allows exclusions", async (): Promise<void> => {
  const valid: ICheckDetail = await analyze(GROUPED);
  assert.equal(valid.exitCode, 0, JSON.stringify(valid.entries));
  assert.deepEqual(valid.entries, []);
});

test("the starter's table rejects a missing verdict on a grouped screenplay citation", async (): Promise<void> => {
  const missing = await analyze({
    ...GROUPED,
    [SCENE]: GROUPED[SCENE]!.replace(" (satisfied: true)", ""),
  });
  assert.equal(missing.exitCode, 1);
  assert.deepEqual(missing.entries, [[SCENE, "graph-missing-satisfaction"]]);
});

test("the starter's table distinguishes a false grouped screenplay verdict from an omitted code verdict", async (): Promise<void> => {
  const groupedFailed: ICheckDetail = await analyze({
    ...GROUPED,
    [SCENE]: GROUPED[SCENE]!.replace("(satisfied: true)", "(satisfied: false)"),
    [STAGE]: GROUPED[STAGE]!.replace(" (satisfied: true)", ""),
  });
  assert.equal(groupedFailed.exitCode, 1);
  assert.deepEqual(groupedFailed.entries, [
    [SCENE, "graph-unsatisfied"],
    [STAGE, "graph-missing-satisfaction"],
  ]);
});

test("the starter's table distinguishes false and missing verdicts across story, screenplay and code", async (): Promise<void> => {
  const verdictsFailed: ICheckDetail = await analyze({
    ...FEATURE,
    "docs/body/treatments/010-lift.md": FEATURE["docs/body/treatments/010-lift.md"]!.replace(
      "(satisfied: true)",
      "(satisfied: false)",
    ),
    [SCENE]: FEATURE[SCENE]!.replace(" (satisfied: true)", ""),
    [STAGE]: FEATURE[STAGE]!.replace("(satisfied: true)", "(satisfied: false)"),
    "src/entities/props/crane/Crane.ts": FEATURE["src/entities/props/crane/Crane.ts"]!.replace(
      " (satisfied: true)",
      "",
    ),
  });
  assert.equal(verdictsFailed.exitCode, 1);
  assert.deepEqual(verdictsFailed.entries, [
    ["docs/body/treatments/010-lift.md", "graph-unsatisfied"],
    [SCENE, "graph-missing-satisfaction"],
    [STAGE, "graph-unsatisfied"],
    ["src/entities/props/crane/Crane.ts", "graph-missing-satisfaction"],
  ]);
});

test("the starter's table rejects a repeated satisfaction marker", async (): Promise<void> => {
  const malformed: ICheckDetail = await analyze({
    ...FEATURE,
    [SCENE]: FEATURE[SCENE]!.replace(
      "(satisfied: true)",
      "(satisfied: true) (satisfied: true)",
    ),
  });
  assert.equal(malformed.exitCode, 1);
  assert.deepEqual(malformed.entries, [[SCENE, "graph-malformed-satisfaction"]]);
});

/** What the checker found in one production. */
interface IOutcome {
  /** Claims whose citing files exist. */
  active: number;

  /** Units without a citation, from the production's folder. */
  missing: string[];
}

/** Exit status and (file, code) diagnostics from one real checker run. */
interface ICheckDetail {
  exitCode: number;
  entries: [file: string, code: string][];
}

/** Build the configuration the starter's own table gives at a folder. */
function readTable(location: string): IEvidenceConfig {
  const text: string = AutoMovieCliScaffold.create({
    kind: "production",
    name: "citations",
    title: "citations",
  })["evidence.config.ts"]!;
  const body: string = text
    .replace('import { AutoMovieEvidenceConfig } from "@automovie/evidence";', "")
    .replace("export default ", "return ")
    .replace("import.meta.dirname", "location");
  return new Function("AutoMovieEvidenceConfig", "location", body)(
    AutoMovieEvidenceConfig,
    location,
  );
}

/** Run the real Evidence checker with the starter's own table and return its full analysis. */
async function runChecker(
  files: Readonly<Record<string, string>>,
): Promise<{ root: string; analysis: IEvidenceCheckAnalysis }> {
  const root: string = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), "automovie-citations-")),
  );
  try {
    for (const [file, text] of Object.entries(files)) {
      const location: string = path.join(root, file);
      fs.mkdirSync(path.dirname(location), { recursive: true });
      fs.writeFileSync(location, text);
    }
    const config: string = path.join(root, "evidence.config.json");
    fs.writeFileSync(config, JSON.stringify(readTable(root)));
    const analysis: IEvidenceCheckAnalysis =
      await EvidenceChecker.analyze(config);
    return { root, analysis };
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

/** Run the checker with the starter's own table over a production's files. */
async function check(files: Readonly<Record<string, string>>): Promise<IOutcome> {
  const { root, analysis } = await runChecker(files);
  const text: string = JSON.stringify(analysis.report);
  assert.ok(analysis.report.exitCode < 2, text);
  return {
    active: analysis.report.counts.activeClaims,
    missing: [
      ...new Set(
        analysis.report.diagnostics.map(
          ({ message }): string =>
            /Missing acknowledgement for '([^']+)'/u
              .exec(message)?.[1]
              ?.slice(root.length + 1) ?? message,
        ),
      ),
    ],
  };
}

/** Run the checker and return its exit code and (file, code) diagnostics. */
async function analyze(
  files: Readonly<Record<string, string>>,
): Promise<ICheckDetail> {
  const { root, analysis } = await runChecker(files);
  return {
    exitCode: analysis.report.exitCode,
    entries: analysis.report.diagnostics.map(({ code, location }): [string, string] => [
      location === undefined
        ? ""
        : path.relative(root, location.file).replaceAll(path.sep, "/"),
      code,
    ]),
  };
}
