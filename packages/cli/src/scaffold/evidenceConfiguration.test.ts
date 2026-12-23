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
    "# Lift\n\n## The crane lifts Mira {#e010}\n\n<!-- @evidence docs/body/settings/vehicles/crane.md#reach Within its reach. -->\n",
  "docs/body/scripts/002-part/010-episode.md":
    "# Episode\n\n## Dock {#dock}\n\n<!-- @evidence docs/body/treatments/010-lift.md#e010 Stages the lift. -->\n",
  [SCENE]:
    "# Scene\n\n## The hook drops {#s01}\n\n<!-- @evidence docs/body/scripts/002-part/010-episode.md#dock Plays it. -->\n",
  [STAGE]: `/** @evidence ${SCENE} Stages this scene. */\nexport function dockScene(): void {}\n`,
  "src/entities/props/crane/Crane.ts":
    "/** @evidence docs/body/settings/vehicles/crane.md Builds it. */\nexport class Crane {}\n",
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
        "# Open\n\n## It trots in {#s01}\n\n<!-- @evidence docs/body/brief/animals/horse.md#gait Shows it. -->\n",
    }),
    { active: 1, missing: [] },
  );
  assert.deepEqual(await check({}), { active: 0, missing: [] });
});

/** What the checker found in one production. */
interface IOutcome {
  /** Claims whose citing files exist. */
  active: number;

  /** Units without a citation, from the production's folder. */
  missing: string[];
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

/** Run the checker with the starter's own table over a production's files. */
async function check(files: Readonly<Record<string, string>>): Promise<IOutcome> {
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
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
