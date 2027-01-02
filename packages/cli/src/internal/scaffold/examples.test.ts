import type { IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { basename, resolve } from "node:path";
import { describe, test, vi } from "vitest";

import { lives } from "../../../scaffold/production/src/examples/lives";
import { both, passing, rest } from "../../../scaffold/production/src/examples/postures";
import { type ILine, prepareSpeech, speaks } from "../../../scaffold/production/src/examples/speaks";
import { START } from "../../../scaffold/production/src/examples/stage";
import { walks } from "../../../scaffold/production/src/examples/walks";
import { AutoMovieCliScaffold } from "../../scaffold/AutoMovieCliScaffold";

/** The shipped folder of examples. */
const EXAMPLES: string = resolve(
  __dirname,
  "../../../scaffold/production/src/examples",
);

/** The shipped folder of the starter's own sources. */
const SOURCES: string = resolve(EXAMPLES, "..");

/** Modules that take arguments and declare no scene of their own. */
const HELPERS: readonly string[] = ["adult", "holds", "lives", "postures", "speaks", "stage", "walks"];

/** Examples that declare a scene, and the suite that checks each opening pose. */
const SCENES: readonly (readonly [string, string])[] = [
  ["dialogueShot", "exampleDialogueShot.test.ts"],
  ["greetingBeat", "exampleGreetingBeat.test.ts"],
  ["livingBeat", "exampleLivingBeat.test.ts"],
  ["mugBeat", "exampleMugBeat.test.ts"],
  ["socialDuet", "exampleSocialDuet.test.ts"],
];

type Statement<Type extends IAutoMovieStagingStatement["type"]> = Extract<IAutoMovieStagingStatement, { type: Type }>;

/** The statements of one kind in an act, wherever they stand in it. */
function inside<Type extends IAutoMovieStagingStatement["type"]>(group: IAutoMovieStagingGroup, type: Type): Statement<Type>[] {
  return group.statements.flatMap((statement: IAutoMovieStagingStatement): Statement<Type>[] => [
    ...(statement.type === type ? [statement as Statement<Type>] : []),
    ...(statement.type === "group" ? inside(statement, type) : []),
  ]);
}

describe("the examples of a new production", (): void => {
  test("each example declares a tested scene or place or helps the others", (): void => {
    assert.deepStrictEqual(
      [...HELPERS, "teaRoom", ...SCENES.map(([name]: readonly [string, string]): string => name)]
        .sort((a, b) => a < b ? -1 : a > b ? 1 : 0),
      readdirSync(EXAMPLES).map((file: string): string => basename(file, ".ts")).sort(),
    );
    for (const [name, suite] of SCENES)
      assert.ok(existsSync(resolve(__dirname, suite)), `${name} has an opening-pose suite ${suite}`);
  });

  // The commands of a production load its modules through Node, which removes
  // types and compiles nothing. The transform of this test would hide the fault.
  test("Node loads every source file by removing its types", (): void => {
    const sources: string[] = readdirSync(SOURCES, { encoding: "utf8", recursive: true })
      .filter((file: string): boolean => file.endsWith(".ts"))
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    for (const [name] of SCENES)
      assert.ok(sources.some((file) => resolve(SOURCES, file) === resolve(EXAMPLES, name + ".ts")), name);
    const failures: string[] = sources
      .flatMap((file: string): string[] => {
        try {
          stripTypeScriptTypes(readFileSync(resolve(SOURCES, file), "utf8"));
          return [];
        } catch (error) {
          return [`${file}: ${error instanceof Error ? error.message : String(error)}`];
        }
      });
    assert.deepEqual(failures, []);
  });
});

describe("the helpers of the examples", (): void => {
  test("a posture at rest names all its channels and joints at 0", (): void => {
    assert.deepEqual(rest({ jawOpen: 0.5, "head.flexion": -6 }), { jawOpen: 0, "head.flexion": 0 });
  });

  test("a passing posture comes, stays and goes on both sides of the face", (): void => {
    assert.deepEqual(
      passing(both({ mouthSmile: 0.4 }), [0.3, 1.5, 0.5]),
      [[0, 0], [0.3, 0.4], [1.5, 0.4], [0.5, 0]].map(([when, weight]): object =>
        ({ when, shows: { mouthSmileLeft: weight, mouthSmileRight: weight } })),
    );
  });

  test("the lids begin to shut at the seconds that are given, once each", (): void => {
    const [breath, ...blinks] = lives("ana", [0.5, 1.8]);
    assert.deepEqual(inside(breath!, "addition").map(({ law }): unknown => law.type === "wave" && law.period), [4]);
    assert.equal(blinks.length, 2);
    for (const [index, second] of [0.5, 1.8].entries()) {
      const blink: IAutoMovieStagingGroup = blinks[index]!;
      const from = inside(blink, "instant").find(({ id }): boolean => id === "begin")?.bounds?.[0]?.after;
      assert.ok(from?.type === "instant" && typeof from.offset === "number");
      assert.equal(from.offset, second);
      assert.deepEqual(inside(blink, "cycle").map(({ until }): unknown => until), [{ type: "passes", count: 1 }]);
    }
  });

  test("the feet of a walk take turns, and the other foot closes up at the last place", (): void => {
    const act: IAutoMovieStagingGroup = walks({
      id: "comes",
      person: "ana",
      from: START,
      places: [{ z: 0.5 }, { z: 1 }, { z: 1.5 }],
      seconds: 0.6,
      first: "right",
      arms: null,
    });
    const phasePose = act.phasePose;
    assert.ok(phasePose !== undefined, "walks lowers to a declarative phasePose");
    assert.equal(phasePose.repeat.count, 4);
    assert.equal(phasePose.travel, 1.5);
    assert.equal(inside(act, "goal").length, 0);
    const landings: string[] = [];
    for (let i: number = 0; i < phasePose.repeat.count; ++i) {
      const beat = i === phasePose.repeat.count - 1 && phasePose.repeat.last?.length
        ? phasePose.repeat.last[i % phasePose.repeat.last.length]!
        : phasePose.repeat.cycle[i % phasePose.repeat.cycle.length]!;
      const landKey = beat.keys.find((key): boolean => key.name === "land");
      assert.ok(landKey !== undefined, `step ${i + 1} declares a land key`);
      const landed = landKey.targets?.find((target): boolean => target.progress !== undefined);
      assert.ok(landed !== undefined, `step ${i + 1} advances a landing sole`);
      landings.push(`${i + 1} ${landed.site.startsWith("left") ? "left" : "right"}`);
    }
    assert.deepEqual(landings, ["1 right", "2 left", "3 right", "4 left"]);
  });

  /** Half a second of `ma` at 24,000 samples a second, and a quarter of `u` after a pause. */
  const line: ILine = {
    speaker: "ana",
    line: "greets",
    language: "en",
    from: { ...START, offset: 1.5 },
    words: [
      { text: "ma", phonemes: "ma", startSample: 0, endSample: 12_000 },
      { text: "oo", phonemes: "u", startSample: 18_000, endSample: 24_000 },
    ],
  };

  test("dialogue cue gives each sound its share of the word", (): void => {
    const act: IAutoMovieStagingGroup = speaks(line);
    const { tracks } = act;
    assert.ok(tracks?.source.type === "intervals");
    assert.deepEqual(
      tracks.source.cues.map(({ shape, begin, end }): unknown => [shape, begin, end]),
      // The mouth rests in the pause between the words.
      [["PP", 0, 0.25], ["aa", 0.25, 0.5], ["sil", 0.5, 0.75], ["U", 0.75, 1]],
    );
    assert.equal(tracks.body, "ana");
    const from = inside(act, "instant").find(({ id }): boolean => id === "begin")?.bounds?.[0]?.after;
    assert.deepEqual(from, { ...START, offset: 1.5 });
    assert.equal(tracks.end, "end");
  });

  test("dialogue cue refuses an empty recording by name before reading its timing", (): void => {
    const files = AutoMovieCliScaffold.create({ kind: "production", name: "speech", title: "Speech" });
    for (const name of ["speaks", "dialogueShot"])
      assert.equal(files[`src/examples/${name}.ts`], readFileSync(resolve(EXAMPLES, `${name}.ts`), "utf8").replace(/\r\n/gu, "\n"));
    assert.throws(() => speaks({ ...line, words: [] }), /"greets" has no words/u);
  });

  test("dialogue cue keeps the readable sounds and reports a line without a sound", (): void => {
    const cue = (phonemes: string) => prepareSpeech({ ...line, words: [{ ...line.words[0]!, phonemes }] });
    const mixed = cue("7a");
    assert.ok(!mixed.success && mixed.value !== null);
    assert.deepEqual(mixed.errors.map(({ path }) => path), ["$input.chunks[0].phonemes"]);
    const refused = cue("7");
    assert.ok(!refused.success && refused.value === null);
    assert.deepEqual(refused.errors.map(({ path }) => path), ["$input.chunks[0].phonemes", "$input.words"]);
    assert.deepEqual(refused.warnings?.map(({ path }) => path), ["$input.visemes"]);
    assert.deepEqual(cue("7a"), mixed);
    const warn = vi.spyOn(console, "warn").mockImplementation((): void => {});
    try {
      const { tracks } = speaks({ ...line, words: [{ ...line.words[0]!, phonemes: "7a" }] });
      assert.ok(tracks?.source.type === "intervals");
      assert.deepEqual(tracks.source.cues.map(({ shape, begin, end }): unknown => [shape, begin, end]), [["aa", 0, 0.5]]);
      assert.match(String(warn.mock.calls[0]?.[0]), /^greets: .*"7"/u);
      assert.equal(warn.mock.calls.length, 1);
      assert.throws((): void => void speaks({ ...line, words: [{ ...line.words[0]!, phonemes: "7" }] }), /"greets" has no sounds/u);
      assert.match(String(warn.mock.calls[1]?.[0]), /error \$input\.chunks\[0\]\.phonemes/u);
      assert.match(String(warn.mock.calls[2]?.[0]), /warning \$input\.visemes/u);
      assert.equal(warn.mock.calls.length, 3);
    } finally {
      warn.mockRestore();
    }
  });
});
