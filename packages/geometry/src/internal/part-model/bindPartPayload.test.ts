import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindPartPayload } from "./bindPartPayload";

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
});
