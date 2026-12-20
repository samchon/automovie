import type { IAutoMovieCompilerSelection } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieCompilerStorage } from "../../session";
import { createDatabase, type IDatabase } from "../database";
import { program } from "../test/program";
import { query } from "../test/query";
import { archive } from "./archive";

const target: IAutoMovieCompilerSelection<"performance"> = { target: "performance", id: "a" };
const identity: IAutoMovieCompilerStorage.IIdentity = {
  compilerDigest: "sdk", productionDigest: "production", runtime: "node", platform: "win32", architecture: "x64",
};

test("adopt verified data in a fresh session, rebuild corrupt or mismatched bytes", async () => {
  const files: Map<string, IAutoMovieCompilerStorage.IStored> = new Map();
  let calls: number = 0;
  const storage: IAutoMovieCompilerStorage = {
    async read(address) { return files.get(address) ?? null; },
    async store(request) {
      assert.equal(request.expected, files.get(request.address)?.generation ?? null);
      files.set(request.address, { bytes: request.bytes, size: request.bytes.length, generation: String(calls) });
      return true;
    },
  };
  async function use(compilerDigest: string): Promise<string> {
    const bundle = (): IAutoMovieCompilerStorage.IIdentity => ({ ...identity, compilerDigest });
    const db: IDatabase = createDatabase({ identity: bundle });
    db.submit("", [program("a", "left")]);
    const operation = query(db, "projection", (ctx, id) => {
      ++calls;
      return [new Float64Array([-0, NaN]), ctx.member("program", id)?.field("name")?.value];
    });
    const result = await archive(db, "", bundle, target, storage, () => db.bind("", [])({}, (ctx) =>
      ({ success: true, value: operation(ctx, "a") })));
    assert.ok(result.success);
    const read = db.bind("", [])({}, (ctx) => ({ success: true, value: operation(ctx, "a") }));
    assert.deepEqual(read.value, [new Float64Array([-0, NaN]), "left"]);
    return result.value.type;
  }
  assert.equal(await use("one"), "rebuilt");
  assert.equal(await use("one"), "restored");
  assert.equal(calls, 1);
  files.values().next().value!.bytes[0] ^= 1;
  assert.equal(await use("one"), "rebuilt");
  assert.equal(await use("two"), "rebuilt");
  assert.equal(calls, 3);
});

test("reject stale, closed, conflicting and failed asynchronous publication", async () => {
  for (const condition of ["edit", "close", "swap", "conflict", "io"]) {
    let current: IAutoMovieCompilerStorage.IIdentity = identity;
    const db: IDatabase = createDatabase({ identity: () => current });
    const operation = query(db, "test", () => 42);
    const result = await archive(db, "", () => current, target, {
      async read() { return null; },
      async store() {
        if (condition === "edit") db.submit("", [program("new")]);
        if (condition === "close") db.close();
        if (condition === "swap") current = { ...identity, compilerDigest: "other" };
        if (condition === "io") throw new Error("disk full");
        return condition !== "conflict";
      },
    }, () => db.bind("", [])({}, (ctx) => ({ success: true, value: operation(ctx, "a") })));
    assert.ok(!result.success);
    assert.equal(result.errors[0].kind, condition === "io" ? "storage" : "stale");
  }
});
