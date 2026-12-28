import type {
  IAutoMovieNumberTable,
  IAutoMovieStagingManner,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";

const byHaste = (least: number, most: number): IAutoMovieNumberTable => ({
  type: "table",
  by: "haste",
  rows: [{ at: 0, value: least }, { at: 1, value: most }],
});

describe("findManners target caching", (): void => {
  test("resolves each manner's of-targets once across many statements", (): void => {
    const mannersCount: number = 6;
    const targetsPerManner: number = 3;
    let ofReads: number = 0;

    const statements: IAutoMovieStagingStatement[] = [];
    for (let m: number = 0; m < mannersCount; ++m) {
      const ids: string[] = [];
      for (let t: number = 0; t < targetsPerManner; ++t) {
        const id: string = `push_${m}_${t}`;
        ids.push(id);
        statements.push({
          type: "influence",
          id,
          when: spanOf(atMoment("begin"), atMoment("end")),
          law: {
            type: "force",
            in: TRIAL_WORLD,
            at: onBody("box"),
            force: { x: byHaste(0, 10), y: 0, z: 0 },
          },
        });
      }
      const value: number = (m + 1) / mannersCount;
      const countedIds: readonly string[] = ids.map((id) => id);
      const manner: IAutoMovieStagingManner = {
        type: "manner",
        id: `m_${m}`,
        body: "box",
        during: spanOf(atMoment("begin")),
        get of(): readonly string[] {
          ++ofReads;
          return countedIds;
        },
        values: [{ name: "haste", value }],
      };
      statements.push(manner);
    }

    const resolved = acceptStaged(readStaged(createDrive(statements)));
    for (let m: number = 0; m < mannersCount; ++m) {
      const expected: number = (10 * (m + 1)) / mannersCount;
      for (let t: number = 0; t < targetsPerManner; ++t) {
        const stmt = resolved.statements.find(({ statement }) => statement.id === `push_${m}_${t}`)!.statement;
        assert.ok(stmt.type === "influence" && stmt.law.type === "force");
        near(stmt.law.force.x, expected, 1e-12, `push_${m}_${t}`);
      }
    }
    // Each manner's `of` is read once by readNumbers/nameParts/findManners resolution, never O(statements * manners).
    const maxLinearReads: number = mannersCount * 4;
    assert.ok(
      ofReads <= maxLinearReads,
      `expected linear manner.of reads (<= ${maxLinearReads}), got ${ofReads}`,
    );
  });
});
