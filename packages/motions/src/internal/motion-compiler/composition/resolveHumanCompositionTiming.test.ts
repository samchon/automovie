import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "../../../index";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionCompilerEntry } from "../../test/motions/motionCompilerEntry";
import { requireMotionValue } from "../../test/motions/requireMotionValue";

type Phase = "meet" | "part";
type Role = IAutoMovieMotionHumanAgreedRole<Phase>;

let body: IAutoMovieMotionHumanBody;
beforeAll(async (): Promise<void> => {
  body = await humanFixtureBody("m-average");
});

/** A role whose lengths are its own parameters. */
function role(blocked?: Role["blocked"]): Role {
  return {
    action: "stand",
    props: {
      phases: [
        { name: "meet", length: { type: "parameter", name: "meet" } },
        { name: "part", length: { type: "parameter", name: "part" } },
      ],
    },
    ...(blocked === undefined ? {} : { blocked }),
  };
}

function part(
  subject: string,
  other: string,
  roles: Readonly<Record<string, Role>>,
  params: Readonly<Record<Phase, number>>,
) {
  const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<Phase>> =
    AutoMovieMotionCompiler.human<Phase>({
      type: "human",
      timing: { type: "agreed", act: "together", role: subject, roles },
      base: { type: "entered", props: {} },
      parts: [],
      policy: {},
    });
  return {
    chain: AutoMovieMotionHumanChain.subject(subject),
    playing: {
      name: "stand",
      params,
      template: (
        context: IAutoMovieMotionHumanActionContext<Readonly<Record<Phase, number>>>,
      ): ReturnType<typeof prepare> =>
        prepare(context, { partners: [{ role: other, subject: other }] }),
    },
  } as const;
}

function play(parts: readonly ReturnType<typeof part>[]) {
  return AutoMovieMotionHumanPerformance.prepare({
    seed: "agreed",
    performers: ["a", "b"].map((subject: string, x: number) => ({
      subject, body, at: { x, y: 0, z: 0 }, yaw: 0,
      proficiency: { type: "level", level: "trained" } as const,
    })),
    composition: AutoMovieMotionHumanChain.together([...parts]).node,
  });
}

test("every role of a declared act passes each phase together, whichever is planned first", () => {
  // a meets in 0.5 s and parts in 0.25 s. b needs 0.75 s and 0.5 s, and cannot
  // part in any length from 0.375 s to 0.625 s.
  const roles = {
    a: role(),
    b: role({ part: [{ left: 0.375, right: 0.625 }] }),
  };
  const a = part("a", "b", roles, { meet: 0.5, part: 0.25 });
  const b = part("b", "a", roles, { meet: 0.75, part: 0.5 });
  for (const parts of [[a, b], [b, a]]) {
    const film = requireMotionValue(play(parts));
    for (const subject of ["a", "b"])
      assert.ok(nclose(film.segments(subject)[0]!.end, 0.75 + 0.625, 1e-12));
  }
});

test("an act without a common length refuses and names the limited role", () => {
  const roles = { a: role({ meet: [{ left: 0.5, right: null }] }), b: role() };
  const result = play([
    part("a", "b", roles, { meet: 0.25, part: 0.25 }),
    part("b", "a", roles, { meet: 0.75, part: 0.25 }),
  ]);
  assert.ok(!result.success);
  assert.ok(result.errors.some((error: IAutoMovieMotionError): boolean =>
    error.axis === "roles" && error.location?.subject === "a" && error.reason.includes("at most 0.5 s")));
});

test("a role without a performance keeps its own clock", async () => {
  const context: IAutoMovieMotionHumanActionContext = {
    ...(await motionCompilerEntry(8)),
    params: { meet: 0.5, part: 0.25 },
    timing: undefined,
  };
  const prepare = AutoMovieMotionCompiler.human<Phase>({
    type: "human",
    timing: { type: "agreed", act: "together", role: "a", roles: { a: role(), b: role() } },
    base: { type: "entered", props: {} },
    parts: [],
    policy: {},
  });
  assert.equal(requireMotionValue(prepare(context)).end, 0.75);
});

test("two roles may share one declaration of the act's phases", async () => {
  const context: IAutoMovieMotionHumanActionContext = {
    ...(await motionCompilerEntry(8)),
    params: { meet: 0.5, part: 0.25 },
    timing: undefined,
  };
  const shared: Role = role();
  const prepare = AutoMovieMotionCompiler.human<Phase>({
    type: "human",
    timing: { type: "agreed", act: "together", role: "b", roles: { a: shared, b: shared } },
    base: { type: "entered", props: {} },
    parts: [],
    policy: {},
  });
  assert.equal(requireMotionValue(prepare(context)).end, 0.75);
});

test("a declared clock's refusal names where the composition or binding holds it", async () => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry(8);
  const negative = { phases: [{ name: "once", length: -0.5 }] } as const;
  const sequence = AutoMovieMotionCompiler.human<"once">({
    type: "human",
    timing: { type: "sequence", props: negative },
    base: { type: "entered", props: {} },
    parts: [],
    policy: {},
  })(context);
  const input = AutoMovieMotionCompiler.human<"once">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [],
    policy: {},
  })(context, { timing: negative });
  for (const [result, path] of [
    [sequence, "timing.props.phases[0].length"],
    [input, "timing.phases[0].length"],
  ] as const) {
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map(({ axis, path }: IAutoMovieMotionError) => ({ axis, path })),
      [{ axis: "phases[0].length", path }],
    );
  }
});

test("an act refuses an unknown role, a missing phase and a misplaced gap before timing", async () => {
  const prepare = AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: {
      type: "agreed",
      act: "together",
      role: "a",
      roles: {
        a: role(),
        b: {
          action: "stand",
          props: { phases: [{ name: "part", length: 1 }] },
          blocked: { meet: [{ left: 1, right: null }] },
        },
      },
    },
    base: { type: "entered", props: {} },
    parts: [],
    policy: {},
  });
  const result = prepare(await motionCompilerEntry(8));
  assert.ok(!result.success);
  assert.deepEqual(
    result.errors.map(({ axis }: IAutoMovieMotionError): string => axis),
    ["timing.roles.b.props.phases", "timing.roles.b.blocked.meet"],
  );
});
