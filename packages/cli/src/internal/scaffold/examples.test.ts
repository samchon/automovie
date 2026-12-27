import type { IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieStagingValue } from "@automovie/interface";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { basename, resolve } from "node:path";
import { describe, test, vi } from "vitest";

import { grasps } from "../../../scaffold/production/src/examples/grasps";
import { both, lives, passing, shows } from "../../../scaffold/production/src/examples/shows";
import { type ILine, speaks } from "../../../scaffold/production/src/examples/speaks";
import { START } from "../../../scaffold/production/src/examples/stage";
import { walks } from "../../../scaffold/production/src/examples/walks";

/** The shipped folder of examples. */
const EXAMPLES: string = resolve(
  __dirname,
  "../../../scaffold/production/src/examples",
);

/** The shipped folder of the starter's own sources. */
const SOURCES: string = resolve(EXAMPLES, "..");

/** Modules that take arguments and declare no scene of their own. */
const HELPERS: readonly string[] = ["adult", "frame", "grasps", "shows", "speaks", "stage", "walks"];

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

/** What the rows of an act show, in their order. */
function shown(group: IAutoMovieStagingGroup): readonly (readonly IAutoMovieStagingValue[])[] {
  const [keys]: Statement<"keys">[] = inside(group, "keys");
  assert.ok(keys !== undefined);
  return keys.keys.map(({ values }): readonly IAutoMovieStagingValue[] => values);
}

/** The preferred seconds from the moment before to a moment of an act. */
function wanted(group: IAutoMovieStagingGroup, id: string): unknown {
  return inside(group, "instant").find((instant): boolean => instant.id === id)?.bounds?.[0]?.prefers;
}

describe("the examples of a new production", (): void => {
  test("each example declares a scene with an opening-pose suite or helps the others", (): void => {
    assert.deepStrictEqual(
      [...HELPERS, ...SCENES.map(([name]: readonly [string, string]): string => name)].sort(),
      readdirSync(EXAMPLES).map((file: string): string => basename(file, ".ts")).sort(),
    );
    for (const [name, suite] of SCENES)
      assert.ok(existsSync(resolve(__dirname, suite)), `${name} has an opening-pose suite ${suite}`);
  });

  // The commands of a production load its modules through Node, which removes
  // types and compiles nothing. The transform of this test would hide the fault.
  for (const file of readdirSync(SOURCES, {
    encoding: "utf8",
    recursive: true,
  }).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)))
    if (file.endsWith(".ts"))
      test(`Node loads ${file} by removing its types`, (): void => {
        assert.doesNotThrow((): void => {
          stripTypeScriptTypes(readFileSync(resolve(SOURCES, file), "utf8"));
        });
      });
});

describe("the helpers of the examples", (): void => {
  test("what one row shows and another does not name is zero in the other", (): void => {
    const act: IAutoMovieStagingGroup = shows({
      id: "reacts",
      person: "ana",
      from: START,
      rows: [
        { after: 0, wears: { jawOpen: 0.5 } },
        { after: 0.25, wears: { "head.flexion": -6 } },
      ],
    });
    assert.deepEqual(shown(act), [
      [{ of: "jawOpen", value: 0.5 }, { of: "head", axis: "flexion", value: 0 }],
      [{ of: "jawOpen", value: 0 }, { of: "head", axis: "flexion", value: -6 }],
    ]);
    assert.deepEqual(inside(act, "keys").map(({ body }): string => body), ["ana"]);
    assert.equal(wanted(act, "key1"), 0.25);
  });

  test("a passing posture comes, stays and goes on both sides of the face", (): void => {
    const act: IAutoMovieStagingGroup = shows({
      id: "smiles",
      person: "ana",
      from: START,
      rows: passing(both({ mouthSmile: 0.4 }), [0.3, 1.5, 0.5]),
    });
    assert.deepEqual(
      shown(act).map((values): unknown => Object.fromEntries(values.map(({ of, value }): [string, unknown] => [of, value]))),
      [0, 0.4, 0.4, 0].map((weight: number): object => ({ mouthSmileLeft: weight, mouthSmileRight: weight })),
    );
    assert.deepEqual(["key1", "key2", "key3"].map((id: string): unknown => wanted(act, id)), [0.3, 1.5, 0.5]);
  });

  test("the lids begin to shut at the seconds that are given", (): void => {
    const [breath, ...blinks] = lives("ana", [0.5, 1.8]);
    assert.deepEqual(inside(breath!, "addition").map(({ law }): unknown => law.type === "wave" && law.period), [4]);
    assert.equal(blinks.length, 2);
    for (const [index, second] of [0.5, 1.8].entries()) {
      const blink: IAutoMovieStagingGroup = blinks[index]!;
      const from = inside(blink, "instant").find(({ id }): boolean => id === "begin")?.bounds?.[0]?.after;
      assert.ok(from?.type === "instant" && typeof from.offset === "number");
      assert.equal(from.offset, second);
      assert.deepEqual(["key1", "key2", "key3"].map((id: string): unknown => wanted(blink, id)), [0.08, 0.05, 0.15]);
      assert.deepEqual(shown(blink).map(([left]): unknown => left?.value), [0, 1, 1, 0]);
    }
  });

  test("each segment of a digit closes by the joints that lead to it", (): void => {
    const { opens, members, on } = grasps("ana", "left", "mug", ["Thumb", "Index"]);
    assert.deepEqual(on, { bodies: ["mug"] });
    assert.deepEqual(
      opens.map(({ coordinate }): string => (coordinate as { of: string }).of),
      ["leftThumbMetacarpal", "leftThumbProximal", "leftThumbDistal", "leftIndexProximal", "leftIndexIntermediate", "leftIndexDistal"],
    );
    assert.deepEqual(
      members.map(({ solid, by }): unknown => [solid.part, by.map((coordinate): string => (coordinate as { of: string }).of)]),
      [
        ["leftThumbProximal", ["leftThumbMetacarpal", "leftThumbProximal"]],
        ["leftThumbDistal", ["leftThumbDistal"]],
        ["leftIndexIntermediate", ["leftIndexProximal", "leftIndexIntermediate"]],
        ["leftIndexDistal", ["leftIndexDistal"]],
      ],
    );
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
    const landings: Set<string> = new Set(
      inside(act, "relation").flatMap(({ b, during: { from } }): string[] => {
        const step: string | undefined = from.type === "instant" ? /land(\d+)$/u.exec(from.id)?.[1] : undefined;
        // A sole meets the ground face to face, so its site stands inside a turned frame.
        const sole = b.type === "offset" ? b.from : b;
        return step === undefined || sole.type !== "body" ? [] : [`${step} ${sole.frame?.startsWith("left") ? "left" : "right"}`];
      }),
    );
    assert.deepEqual([...landings].sort(), ["1 right", "2 left", "3 right", "4 left"]);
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

  test("the mouth takes the shape of each sound for its share of the word", (): void => {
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
    assert.ok(from?.type === "instant");
    // The moment stands outside the act, whose group may name it with or without the step out.
    assert.match(from.id, new RegExp(`^(?:\\.\\./)?${START.id}$`, "u"));
    assert.equal(from.offset, 1.5);
    assert.equal(tracks.end, "end");
  });

  test("a letter that is no sound is told and passed over, and a line without a sound is refused", (): void => {
    const warn = vi.spyOn(console, "warn").mockImplementation((): void => {});
    try {
      const { tracks } = speaks({ ...line, words: [{ ...line.words[0]!, phonemes: "7a" }] });
      assert.ok(tracks?.source.type === "intervals");
      assert.deepEqual(tracks.source.cues.map(({ shape, begin, end }): unknown => [shape, begin, end]), [["aa", 0, 0.5]]);
      assert.match(String(warn.mock.calls[0]?.[0]), /^greets: .*"7"/u);
      assert.throws((): void => void speaks({ ...line, words: [{ ...line.words[0]!, phonemes: "7" }] }), /"greets" has no sounds/u);
    } finally {
      warn.mockRestore();
    }
  });
});
