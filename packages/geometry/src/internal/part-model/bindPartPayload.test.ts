import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindPartPayload } from "./bindPartPayload";

test("a nested quotient reads each shared division once and keeps ordinary rates distinct", () => {
  type Expression = IAutoMovieModelDeclaration.IExpression<string>;
  for (const depth of [4, 8]) {
    let divisions = 0;
    let share: Expression = { dimension: "span" };
    for (let i = 0; i < depth; ++i) {
      const prior: Expression = share;
      const divisor: Expression = { operator: "+", left: 2, right: { operator: "*", left: 0, right: prior } };
      share = {
        operator: "/",
        left: { operator: "+", left: prior, right: { operator: "*", left: 0, right: 2 } },
        get right(): Expression { ++divisions; return divisor; },
      };
    }
    const bound = bindPartPayload<{ width: number; height: number }>(
      { width: share, height: share }, { span: 4 }, { span: "m" },
    );
    assert.deepEqual(bound, { width: 4 / 2 ** depth, height: 4 / 2 ** depth });
    assert.equal(divisions, depth);
  }
  const rate = { operator: "/", left: 180, right: { dimension: "span" } } as const;
  assert.throws(() => bindPartPayload<{ value: number; width: number }>(
    { value: rate, width: rate }, { span: 4 }, { span: "m" },
  ), /Expected unit m/);
});

test("reuses unchanged subtrees without cloning and copies only ancestors of bound expressions", (): void => {
  const staticPort = Object.freeze({
    frame: Object.freeze({ xyz: Object.freeze([0.1, 0.2, 0.3]), xyzw: Object.freeze([0, 0, 0, 1]) }),
    accepts: "both" as const,
  });
  const staticList = Object.freeze([staticPort, Object.freeze({ x: 1, y: 2 })]);
  const purePayload = Object.freeze({
    port: staticPort,
    list: staticList,
    value: 42,
  });

  // Zero clones when no expression is present anywhere in the payload.
  const unchanged = bindPartPayload(purePayload, { span: 2 }, { span: "m" });
  assert.equal(unchanged, purePayload);
  assert.equal(unchanged.port, staticPort);
  assert.equal(unchanged.list, staticList);

  // Only the branch containing an expression is cloned; untouched siblings keep identity.
  const mixedPayload = {
    keep: staticPort,
    keepList: staticList,
    dynamic: {
      nested: [{ dimension: "span" } as IAutoMovieModelDeclaration.IExpression<string>, staticPort],
    },
  };
  const bound = bindPartPayload(mixedPayload, { span: 2.5 }, { span: "m" });
  assert.notEqual(bound, mixedPayload);
  assert.equal(bound.keep, staticPort);
  assert.equal(bound.keepList, staticList);
  assert.equal(bound.dynamic.nested[0], 2.5);
  assert.equal(bound.dynamic.nested[1], staticPort);

  // Validates projection expressions in metres and preserves own literal __proto__ keys without mutating prototypes.
  const projected = bindPartPayload<{ projection: number; "__proto__": number }>(
    {
      projection: { dimension: "span" } as unknown as number,
      ["__proto__"]: 7,
    },
    { span: 0.4 },
    { span: "m" },
  );
  assert.equal(projected.projection, 0.4);
  assert.equal(Object.hasOwn(projected, "__proto__"), true);
  assert.equal(projected["__proto__"], 7);
  assert.throws(
    () =>
      bindPartPayload<{ projection: number }>(
        { projection: { dimension: "angle" } as unknown as number },
        { angle: 30 },
        { angle: "deg" },
      ),
    /Expected unit m/,
  );
});
