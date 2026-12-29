import assert from "node:assert/strict";
import { test } from "vitest";

import { resolveJointName } from "./resolveJointName";

test("resolveJointName reads the joints of any body without stripping tool prefixes globally", (): void => {
  const horse: (name: string) => string | undefined = resolveJointName(
    ["withers", "cannonLeft"],
    (name: string): string | undefined => (name === "T3" ? "withers" : name === "poll" ? "head" : undefined),
  );
  assert.deepEqual(
    ["Withers", "T3", "cannon_left", "mixamorig:Withers", "poll", "hips"].map(horse),
    ["withers", "withers", "cannonLeft", undefined, undefined, undefined],
  );
});

test("resolveJointName puts a requested name before a caller alias", (): void => {
  const stripPrefix = (name: string): string =>
    name.toLowerCase().replace(/^tool:/u, "").replace(/[\s_.:|-]/gu, "");
  const aliases: ReadonlyMap<string, string> = new Map<string, string>([
    ["root", "base"],
    ["base", "base"],
    ["mid1", "middle"],
  ]);
  const resolve: (name: string) => string | undefined = resolveJointName(
    ["base", "root", "middle"],
    (name: string): string | undefined => aliases.get(stripPrefix(name)),
    stripPrefix,
  );
  assert.deepEqual(
    ["tool:Base", "Root", "Mid1", "Unrequested"].map(resolve),
    ["base", "root", "middle", undefined],
  );
});
