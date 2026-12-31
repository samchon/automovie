import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartFrame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeDraw, AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypeSpanLine } from "./index";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function end(x: number, y = 0): IAutoMoviePartFrame {
  return { xyz: [x, y, 0], xyzw: [0, 0, 0, 1] };
}

function ports(): ReturnType<typeof AutoMovieArchetypePart.frame> {
  return AutoMovieArchetypePart.frame({
    start: { frame: end(-0.5, 0), accepts: "both" },
    finish: { frame: end(0.5, 0), accepts: "both" },
  });
}

test("span line taut routes between ports without slack length", () => {
  const line = AutoMovieArchetypeSpanLine.taut({
    from: { at: AutoMovieArchetypePart.ref("rail", "start") },
    to: { at: AutoMovieArchetypePart.ref("rail", "finish") },
    radius: 0.006,
    color: "#202020",
  });
  assert.equal("length" in line, false);
  assert.equal("hangs" in line, false);
  const result = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "rail",
      uses: { rail: AutoMovieArchetypePart.use(ports()) },
      joins: {},
      lines: { span: line },
    }),
  );
  assert.deepEqual(result.errors, []);
  assert.equal(result.lines?.length, 1);
  assert.equal(result.lines?.[0]?.id, "span");
  assert.equal(result.lines?.[0]?.radius, 0.006);
});

test("span line hanging carries its rest length and free stretches", () => {
  const line = AutoMovieArchetypeSpanLine.hanging({
    from: { at: AutoMovieArchetypePart.ref("rail", "start") },
    to: { at: AutoMovieArchetypePart.ref("rail", "finish") },
    through: [{ at: { at: AutoMovieArchetypePart.ref("rail", "start") } }],
    length: 1.4,
    hangs: [0],
    radius: 0.004,
    matter: {
      stretch: null,
      bend: 0,
      twist: 0,
      damping: 0.05,
      source: "test",
    },
  });
  assert.equal(line.length, 1.4);
  assert.deepEqual(line.hangs, [0]);
  const result = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "rail",
      uses: { rail: AutoMovieArchetypePart.use(ports()) },
      joins: {},
      lines: { span: line },
    }),
  );
  assert.deepEqual(result.errors, []);
  assert.equal(result.lines?.length, 1);
  assert.equal(result.lines?.[0]?.length, 1.4);
  assert.deepEqual(result.lines?.[0]?.hangs, [0]);
});

test("span line follows mirrored supported ends", () => {
  const result = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "rail",
      uses: {
        rail: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.frame({
            start: { frame: end(0.2, 0), accepts: "both" },
            finish: { frame: end(0.5, 0), accepts: "both" },
          }),
          { mirror: "x" },
        ),
      },
      joins: {},
      lines: {
        span: AutoMovieArchetypeSpanLine.taut({
          from: { at: AutoMovieArchetypePart.ref("rail", "start") },
          to: { at: AutoMovieArchetypePart.ref("rail", "finish") },
          radius: 0.005,
        }),
      },
    }),
  );
  assert.deepEqual(result.errors, []);
  assert.equal(result.lines?.length, 1);
});

test("span line resolves symbolic length and follows rotated supported ends", () => {
  const length: IAutoMovieModelDeclaration.IExpression<string> = { dimension: "span" };
  const line = AutoMovieArchetypeSpanLine.hanging({
    from: { at: AutoMovieArchetypePart.ref("rail", "start") },
    to: { at: AutoMovieArchetypePart.ref("rail", "finish") },
    length,
    radius: 0.005,
  });
  const result = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.assemble({
        base: "rail",
        uses: { rail: AutoMovieArchetypePart.use(ports()) },
        joins: {},
        lines: { span: line },
      }),
      {
        draw: AutoMovieArchetypeDraw.draw<"span">({
          family: "span-line-symbolic",
          units: { span: "m" },
          fixed: { span: 1.2 },
        }),
      },
    ),
  );
  assert.deepEqual(result.errors, []);
  assert.equal(result.lines?.[0]?.length, 1.2);

  const rotated = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "root",
      uses: {
        root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
          mount: {
            frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "z", degrees: 90 }] },
            accepts: "both",
          },
          top: { frame: end(0), accepts: "both" },
        })),
        rail: AutoMovieArchetypePart.use(ports()),
      },
      joins: {
        rail: AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("root", "mount"),
          AutoMovieArchetypePart.ref("rail", "start"),
        ),
      },
      lines: {
        span: AutoMovieArchetypeSpanLine.taut({
          from: { at: AutoMovieArchetypePart.ref("rail", "start") },
          to: { at: AutoMovieArchetypePart.ref("rail", "finish") },
          radius: 0.005,
        }),
      },
    }),
  );
  assert.deepEqual(rotated.errors, []);
  assert.equal(rotated.lines?.length, 1);
});

test("span line preserves faulty length, radius and stretch for compiler findings", () => {
  const line = AutoMovieArchetypeSpanLine.hanging({
    from: { at: AutoMovieArchetypePart.ref("rail", "start") },
    to: { at: AutoMovieArchetypePart.ref("rail", "finish") },
    length: -0.2,
    radius: -0.005,
    matter: {
      stretch: -1,
      bend: -1,
      twist: -1,
      damping: -1,
      source: "test",
    },
  });
  const result = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "rail",
      uses: { rail: AutoMovieArchetypePart.use(ports()) },
      joins: {},
      lines: { span: line },
    }),
  );
  assert.equal(line.length, -0.2);
  assert.equal(line.radius, -0.005);
  assert.ok(result.errors.some(({ kind }) => kind === "range"));
  assert.ok(result.errors.some(({ path }) => path.includes("length")));
  assert.ok(result.errors.some(({ path }) => path.includes("radius")));
});