import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanStand,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanActionRow,
  AutoMovieMotionHumanActions,
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanContinuation,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanSignature,
  AutoMovieMotionHumanStance,
} from "@automovie/motions";
import * as motions from "@automovie/motions";
import assert from "node:assert/strict";
import { realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The ESM twin of consumer.cts: the packed CommonJS root must expose its
// canonical owners as named ESM imports, and the retired and workspace-only
// paths must stay closed to `import`.

// @ts-expect-error The installed package excludes the private workspace runtime.
export type PrivateWorkspace = typeof import("@automovie/motions/internal");

// @ts-expect-error The installed package excludes the workspace fixture runtime.
export type TestingWorkspace = typeof import("@automovie/motions/testing");

// @ts-expect-error Row creation belongs to AutoMovieMotionHumanActionRow.of.
export type RetiredRow = typeof import("@automovie/motions").HumanActionRow;

const packageFile: string = realpathSync(
  fileURLToPath(import.meta.resolve("@automovie/motions/package.json")),
);
assert.equal(
  realpathSync(fileURLToPath(import.meta.resolve("@automovie/motions"))),
  join(dirname(packageFile), "lib", "index.js"),
);

for (const specifier of [
  "@automovie/motions/internal",
  "@automovie/motions/testing",
  "@automovie/motions/executable/internal",
  "@automovie/motions/src/index.ts",
]) {
  assert.throws((): string => import.meta.resolve(specifier), {
    code: "ERR_PACKAGE_PATH_NOT_EXPORTED",
  });
  await assert.rejects(import(specifier), {
    code: "ERR_PACKAGE_PATH_NOT_EXPORTED",
  });
}
for (const name of [
  "HumanActionRow",
  "createHumanBody",
  "compileHumanPerformanceContinuation",
  "poseBones",
  "resolveHumanPosture",
]) {
  assert.equal(Object.hasOwn(motions, name), false, name);
}

// The canonical owners and their single call forms.
for (const call of [
  AutoMovieMotionHumanBody.create,
  AutoMovieMotionHumanContinuation.compile,
  AutoMovieMotionHumanSignature.read,
  AutoMovieMotionHumanChain.subject,
  AutoMovieMotionHumanChain.extend,
])
  assert.equal(typeof call, "function");
assert.equal(typeof AutoMovieMotionHumanPerformance, "function");

const still: IAutoMovieMotionHumanActionLaw<
  Omit<IAutoMovieMotionHumanStand.IParams, "sway">
> = AutoMovieMotionHumanActionRow.of(
  "installedQuiet",
  AutoMovieMotionHumanStance.stand,
  { sway: 0 },
);
assert.equal(AutoMovieMotionHumanActions.stand.name, "stand");
assert.equal(still.family, "stand");
const WithQuiet: ReturnType<
  typeof AutoMovieMotionHumanChain.extend<{ installedQuiet: typeof still }>
> = AutoMovieMotionHumanChain.extend({ installedQuiet: still });
assert.ok(
  WithQuiet.subject("actor").installedQuiet({ hold: 0.6 }, "prefix").node,
);
