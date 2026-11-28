import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanParameters,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanStand,
  IAutoMoviePose,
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
import assert from "node:assert/strict";
import { readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";

// @ts-expect-error The installed package excludes the private workspace runtime.
export type PrivateWorkspace = typeof import("@automovie/motions/internal");

// @ts-expect-error The installed package excludes the workspace fixture runtime.
export type TestingWorkspace = typeof import("@automovie/motions/testing");

// @ts-expect-error The installed package excludes the capture runtime.
export type CaptureWorkspace =
  typeof import("@automovie/motions/executable/internal");

// @ts-expect-error Row creation belongs to AutoMovieMotionHumanActionRow.of.
export type RetiredRow = typeof import("@automovie/motions").HumanActionRow;

interface IBodyFixture {
  params: IAutoMovieHumanParameters;
  mass: number;
}

const packageFile: string = realpathSync(
  require.resolve("@automovie/motions/package.json"),
);
assert.equal(
  realpathSync(require.resolve("@automovie/motions")),
  join(dirname(packageFile), "lib", "index.js"),
);

for (const specifier of [
  "@automovie/motions/internal",
  "@automovie/motions/testing",
  "@automovie/motions/executable/internal",
  "@automovie/motions/src/index.ts",
]) {
  assert.throws((): string => require.resolve(specifier), {
    code: "ERR_PACKAGE_PATH_NOT_EXPORTED",
  });
}
const runtime: Record<string, unknown> = require("@automovie/motions");
for (const name of [
  "HumanActionRow",
  "createHumanBody",
  "compileHumanPerformanceContinuation",
  "poseBones",
  "resolveHumanPosture",
]) {
  assert.equal(Object.hasOwn(runtime, name), false, name);
}

const fixturePath: string | undefined = process.argv[2];
if (fixturePath === undefined)
  throw new Error("Supply a human body fixture with params and mass");
const fixture: IBodyFixture = JSON.parse(readFileSync(fixturePath, "utf8"));
const prepared: ReturnType<typeof AutoMovieHumanCanonicalBody.prepare> =
  AutoMovieHumanCanonicalBody.prepare(fixture.params, {
    id: "installed-motion-sdk",
    mass: fixture.mass,
  });
const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
  prepared.skeleton,
  prepared.profile,
);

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
const actor: AutoMovieMotionHumanChain =
  AutoMovieMotionHumanChain.subject("actor");
const input: IAutoMovieMotionHumanPerformance.IInput = {
  seed: "installed-motion-sdk",
  performers: [
    {
      subject: actor.subject,
      body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { level: "trained" },
    },
  ],
  laws: [still],
  composition: WithQuiet.subject(actor.subject)
    .installedQuiet({ hold: 0.6 }, "prefix")
    .stand({ hold: 0.6, sway: 0 }, "tail").node,
};
const performance: AutoMovieMotionHumanPerformance =
  new AutoMovieMotionHumanPerformance(input);
assert.equal(performance.segments(actor.subject)[0]?.name, "installedQuiet");

const result: AutoMovieMotionHumanContinuation.IResult =
  AutoMovieMotionHumanContinuation.compile(
    input,
    0.25,
    1,
    actor.stand({ hold: 0.4, sway: 0 }, "replacement").node,
  );
assert.ok(Math.abs(result.branchStart - 0.6) < 1e-12);
assert.equal(result.branch.segments(actor.subject)[0]?.name, "installedQuiet");
const sourceRoot: IAutoMoviePose["root"] = performance.pose(
  actor.subject,
  0.25,
).root;
const retainedRoot: IAutoMoviePose["root"] = result.branch.pose(
  actor.subject,
  0.25,
).root;
assert(sourceRoot !== null && retainedRoot !== null);
assert.ok(
  Math.hypot(
    sourceRoot.translation.x - retainedRoot.translation.x,
    sourceRoot.translation.y - retainedRoot.translation.y,
    sourceRoot.translation.z - retainedRoot.translation.z,
  ) < 1e-12,
);
const reader: ReturnType<typeof AutoMovieMotionHumanSignature.read> =
  AutoMovieMotionHumanSignature.read(result.branch, actor.subject, body, 0);
assert.equal(reader.subject, actor.subject);
