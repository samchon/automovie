import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { countRows } from "../../../internal/test/staging/countRows";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { stepped } from "./danceStepCases";

useStageCompiler();

describe("One-sided dance steps", () => {
  for (const size of [8, 16]) {
    test(`read ${size} dance steps once while the other foot stays`, () => {
      const steps = Array.from({ length: size }, (_, i) => ["left", i / 100, 0] as const);
      const counted = countRows(steps);
      const dance = stepped("repeated", steps);
      assert.equal(counted(), size);
      const group = dance.stage("f-average").statements.find((s) => s.id === "set");
      assert.ok(group?.type === "group");
      const way = findStatement(group, "way", "group");
      assert.ok(way.type === "group");
      const spans = way.statements.filter((s) => s.type === "relation").map(({ b, during }) => {
        assert.ok(b.type === "offset" && b.from.type === "body" && b.from.body === "a");
        return [b.from.frame, during.from, during.to];
      });
      // Consecutive steps of one foot meet the floor for just the landing instant.
      // Check those exact contacts as well as the foot held through every swing.
      const atBeat = (name: string) => ({ type: "instant", id: `@${group.label}/${name}` });
      const begin = atBeat("begin");
      assert.deepEqual(spans, [
        ...["leftHeel", "leftToePads"].flatMap((part) => [
          [part, begin, atBeat("loads")],
          ...Array.from({ length: size }, (_, i) => {
            const beat = atBeat(`beat${i + 1}`);
            return [part, beat, i + 1 === size ? null : beat];
          }),
        ]),
        ["rightHeel", begin, null], ["rightToePads", begin, null],
      ]);
      const beats = group.statements.filter((s) => s.type === "instant").map(({ id }) => id);
      assert.deepEqual(beats, ["begin", "still", "loads", ...Array.from({ length: size }, (_, i) => [`passes${i + 1}`, `beat${i + 1}`]).flat(), "stood", "end"]);
      assert.equal(counted(), size);
    });
  }
});
