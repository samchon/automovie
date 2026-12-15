import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanBendSolveFixture } from "../test/motions/HumanBendSolveFixture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { prepareHumanBendSolve } from "./prepareHumanBendSolve";
import { prepareHumanBendSolveKeys } from "./prepareHumanBendSolveKeys";

test("fits fixed wrist keys against one shared posture and returns independent sampled hints", async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  const shoulder: IAutoMovieVector3 =
    body.rest[AutoMovieCoreBoneIndex.leftUpperArm]!;
  const first: IAutoMovieVector3 = {
    x: shoulder.x + 0.2,
    y: shoulder.y - 0.3,
    z: shoulder.z + 0.25,
  };
  const next: IAutoMovieVector3 = { ...first, z: first.z + 0.01 };
  let postureReads = 0;
  let wristReads = 0;
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    get joints(): IAutoMovieMotionHumanPosture["joints"] {
      ++postureReads;
      return {};
    },
    limbs: {},
  };
  function key(
    time: number,
    point: IAutoMovieVector3,
  ): AutoMovieMotionHumanBend.ISolveKey {
    return {
      time,
      posture,
      get point(): IAutoMovieVector3 {
        ++wristReads;
        return point;
      },
    };
  }

  const fixed = { body, side: "left" } as const;
  const live = prepareHumanBendSolve(fixed, AutoMovieMotionHumanBend.prepareArm);
  const firstResult: ReturnType<typeof live> = live({ posture, point: first });
  assert.ok(firstResult.success);
  const firstHint: IAutoMovieVector3 = firstResult.value;
  const readsForOnePosture: number = postureReads;
  const nextResult: ReturnType<typeof live> = live({ posture, point: next });
  assert.ok(nextResult.success);
  const nextHint: IAutoMovieVector3 = nextResult.value;
  assert.ok(readsForOnePosture > 0);
  postureReads = 0;
  const prepared: ReturnType<typeof prepareHumanBendSolveKeys> = prepareHumanBendSolveKeys(
    fixed,
    [key(0.25, first), key(0.75, next)],
    AutoMovieMotionHumanBend.prepareArm,
  );
  assert.ok(prepared.success);
  const read: typeof prepared.value = prepared.value;
  assert.equal(wristReads, 2);
  assert.equal(postureReads, readsForOnePosture);

  const own = read(0.25)!;
  own.x += 7;
  for (const time of [0.75, 0.25, 0.25, 0.75]) {
    const hint = read(time);
    assert.ok(hint && vclose(hint, time === 0.25 ? firstHint : nextHint, 1e-9));
  }
  assert.equal(read(0.5), undefined);
  assert.equal(wristReads, 2);
  assert.equal(postureReads, readsForOnePosture);
});

test("rejects a repeated or descending second before reading a wrist or pose", (): void => {
  function key(time: number): AutoMovieMotionHumanBend.ISolveKey {
    return {
      time,
      get posture(): IAutoMovieMotionHumanPosture {
        throw new Error("A refused key cannot read posture");
      },
      get point(): IAutoMovieVector3 {
        throw new Error("A refused key cannot read a wrist");
      },
    };
  }
  for (const second of [0.25, 0.1, -Infinity]) {
    const result: ReturnType<typeof prepareHumanBendSolveKeys> = prepareHumanBendSolveKeys(
        noBody(),
        [key(0.25), key(second)],
        noPreset,
      );
    assert.ok(!result.success, String(second));
    assert.equal(result.value, null);
    assert.equal(result.errors[0]!.kind, "parameter");
    assert.equal(result.errors[0]!.axis, "keys[1].time");
  }
});

test("an empty key list returns no hints without preparing a body or fallback", (): void => {
  const prepared: ReturnType<typeof prepareHumanBendSolveKeys> = prepareHumanBendSolveKeys(noBody(), [], noPreset);
  assert.ok(prepared.success);
  const read: typeof prepared.value = prepared.value;
  assert.deepStrictEqual([-10, 0, 0.5, 100].map(read), [
    undefined, undefined, undefined, undefined,
  ]);
});

test("fits translated and mirrored key postures eagerly and replays only exact seconds", async (): Promise<void> => {
  const { accepted, bendFixture, mirror, preparePreset } = HumanBendSolveFixture;
  const { body, posture, point } = await bendFixture();
  const shift: IAutoMovieVector3 = { x: 0.4, y: -0.2, z: 0.56 };
  let wristReads = 0;
  const read: (t: number) => IAutoMovieVector3 | undefined = accepted(prepareHumanBendSolveKeys(
    { body, side: "left" },
    [
      {
        time: 0.25,
        posture,
        get point(): IAutoMovieVector3 {
          ++wristReads;
          return point;
        },
      },
      {
        time: 0.75,
        posture: { ...posture, root: shift },
        get point(): IAutoMovieVector3 {
          ++wristReads;
          return AutoMovieCoreVector3.add(point, shift);
        },
      },
    ],
    preparePreset,
  ));
  const mirrorRead: (t: number) => IAutoMovieVector3 | undefined = accepted(prepareHumanBendSolveKeys(
    { body, side: "right" },
    [{ time: 0.25, posture, point: mirror(point) }],
    preparePreset,
  ));
  assert.equal(wristReads, 2);
  const reference: IAutoMovieVector3 = read(0.25)!;
  assert.ok(vclose(mirrorRead(0.25)!, mirror(reference), 1e-4));
  for (const time of [0.75, 0.25, 0.25, 0.75, 0.25]) {
    const expected: IAutoMovieVector3 = time === 0.25
      ? reference
      : AutoMovieCoreVector3.add(reference, shift);
    assert.ok(vclose(read(time)!, expected, 1e-6));
  }
  assert.equal(read(0.5), undefined);
  assert.equal(wristReads, 2);
});

/** A typed body inlet that can only be used when no solver should be prepared. */
function noBody(): { readonly body: IAutoMovieMotionHumanBody; readonly side: "left" } {
  return {
    side: "left",
    get body(): IAutoMovieMotionHumanBody {
      throw new Error("No body should be prepared for these keys");
    },
  };
}

/** A sentinel for a fallback that the tested keys must never prepare. */
function noPreset(): never {
  throw new Error("No fallback should be prepared for these keys");
}
