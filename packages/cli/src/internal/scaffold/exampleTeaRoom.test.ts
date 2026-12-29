import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "vitest";

import { teaRoom } from "../../../scaffold/production/src/examples/teaRoom";
import { AutoMovieCliScaffold } from "../../scaffold/AutoMovieCliScaffold";

test("Ship one furnished example from both packages", () => {
  const files = AutoMovieCliScaffold.create({
    kind: "production", name: "tea", title: "Tea",
  });
  const source = "src/examples/teaRoom.ts";
  assert.equal(files[source], readFileSync(
    resolve(__dirname, "../../../scaffold/production", source), "utf8",
  ).replace(/\r\n/gu, "\n"));
  const { dependencies }: { dependencies: Record<string, string> } =
    JSON.parse(files["package.json"]!);
  for (const name of ["@automovie/archetypes", "@automovie/environments"])
    assert.equal(dependencies[name], "catalog:automovie");
  using compiler = new AutoMovieCompiler();
  const result = compiler.environment.compile({
    type: "environment", id: "tea",
    entries: [{ type: "place", id: "room", content: teaRoom() }],
  });
  assert.ok(result.success, JSON.stringify(!result.success && result.errors));
  assert.equal(result.value.placements.length, 5);
  assert.equal(new Set(result.value.placements.map(({ id }) => id)).size, 5);
});
