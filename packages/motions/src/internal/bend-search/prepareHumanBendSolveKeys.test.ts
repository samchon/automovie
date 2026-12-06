import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanBendSolve } from "./prepareHumanBendSolve";
import { prepareHumanBendSolveKeys } from "./prepareHumanBendSolveKeys";

test("fits fixed wrist keys against one shared posture and returns independent sampled hints", async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  const shoulder: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!;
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
  const firstHint: IAutoMovieVector3 = live({ posture, point: first });
  const readsForOnePosture: number = postureReads;
  const nextHint: IAutoMovieVector3 = live({ posture, point: next });
  assert.ok(readsForOnePosture > 0);
  postureReads = 0;
  const read = prepareHumanBendSolveKeys(
    fixed,
    [key(0.25, first), key(0.75, next)],
    AutoMovieMotionHumanBend.prepareArm,
  );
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
    assert.throws(
      () => prepareHumanBendSolveKeys(
        noBody(),
        [key(0.25), key(second)],
        noPreset,
      ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "keys[1].time",
      String(second),
    );
  }
});

test("an empty key list returns no hints without preparing a body or fallback", (): void => {
  const read = prepareHumanBendSolveKeys(noBody(), [], noPreset);
  assert.deepStrictEqual([-10, 0, 0.5, 100].map(read), [
    undefined, undefined, undefined, undefined,
  ]);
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
