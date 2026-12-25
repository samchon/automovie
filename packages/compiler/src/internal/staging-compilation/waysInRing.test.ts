import type {
  IAutoMovieStaging,
  IAutoMovieStagingPath,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";

describe("Bodies whose ways follow each other", (): void => {
  test("are drawn, and the ring is told at the way that goes first", (): void => {
    const way = (id: string, body: string, other: string): IAutoMovieStagingPath => ({
      type: "path", id, during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "eased" },
      course: {
        type: "points", frame: onBody(body), in: onBody(other), attitude: { type: "free" },
        points: [{ place: { x: 1, y: 0, z: 0 } }, { place: { x: 1, y: 0, z: 1 } }],
      },
    });
    const drive: IAutoMovieStaging = createDrive([]);
    const staging: IAutoMovieStaging = {
      ...drive,
      statements: [...drive.statements.filter(({ type }) => type !== "path"), way("one", "cart", "box"), way("other", "box", "cart")],
    };
    const db = createDatabase();
    const run = AutoMovieCompilerStagingCompilation.install({
      records: AutoMovieCompilerRecording.create({ registry: db }),
      rig: () => { throw new Error("Every body states its rig in place."); },
    });
    const compiled = read(db, (context) => run(context, { staging }));
    db.close();
    assert.ok(compiled.value !== null && !compiled.success);
    assert.ok(compiled.errors.some(({ kind, segments }) => kind === "cycle" && segments[0] === "statements" && segments[1] === 3));
  });
});
