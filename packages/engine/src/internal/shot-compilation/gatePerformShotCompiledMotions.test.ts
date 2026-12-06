import type {
  IAutoMovieCompiledPerformance,
  IAutoMovieConstraintViolation,
  IAutoMovieViolationAppendItemsSink,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { gatePerformShotCompiledMotions } from "./gatePerformShotCompiledMotions";

function sink() {
  const items: IAutoMovieConstraintViolation[] = [];
  const pushed: unknown[][] = [];
  return {
    items,
    pushed,
    push: (...args: unknown[]): void => void pushed.push(args),
  };
}

describe("gatePerformShotCompiledMotions", (): void => {
  test("names each masked drop at its stage action, listing what the region drops", (): void => {
    const out = sink();
    const compiled = {
      performances: {},
      masked: [
        { action: 1, actor: "ada", region: "upperBody", bones: ["leftFoot", "rightFoot"], root: true, expression: false },
        { action: 0, actor: "bo", region: "leftArm", bones: [], root: false, expression: true },
      ],
    } as unknown as IAutoMovieCompiledPerformance;
    gatePerformShotCompiledMotions(
      out as unknown as IAutoMovieViolationAppendItemsSink,
      compiled,
      ["$a[0]", "$a[1]"],
      () => null,
    );
    assert.deepEqual(
      out.pushed.map((args) => [args[1], args[3]]),
      [
        ["$a[1]", "upperBody"],
        ["$a[0]", "leftArm"],
      ],
    );
    assert.match(String(out.pushed[0]![2]), /authors the bones leftFoot, rightFoot and a root displacement, which the "upperBody"/);
    assert.match(String(out.pushed[1]![2]), /authors an expression, which the "leftArm"/);
  });

  test("an actor without a rig is not motion-validated", (): void => {
    const out = sink();
    const compiled = {
      performances: { prop: { id: "p", duration: -1, channels: [] } },
      masked: [],
    } as unknown as IAutoMovieCompiledPerformance;
    gatePerformShotCompiledMotions(out as unknown as IAutoMovieViolationAppendItemsSink, compiled, [], () => null);
    assert.deepEqual(out.items, []);
    assert.deepEqual(out.pushed, []);
  });
});
