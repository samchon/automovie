import type {
  IAutoMovieActionTarget,
  IAutoMovieActorContext,
  IAutoMovieActorWorldFrame,
  IAutoMovieGestureAction,
  IAutoMovieReachAction,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { synthesizeActorReach } from "./synthesizeActorReach";

const frame: IAutoMovieActorWorldFrame = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  facingDeg: 0,
};
const unrigged = { skeleton: "rig" } as IAutoMovieActorContext;

/** A target preparer that counts its preparations and resolves to `point`. */
function targets(point: IAutoMovieVector3 | null, prepared: IAutoMovieActionTarget[]) {
  return (target: IAutoMovieActionTarget) => {
    prepared.push(target);
    return (): IAutoMovieVector3 | null => point;
  };
}

describe("synthesizeActorReach", (): void => {
  test("a reach without a rig has no motion and prepares no target", (): void => {
    const prepared: IAutoMovieActionTarget[] = [];
    const action = { verb: "reach", to: { kind: "node", node: "cup" }, start: 0, duration: "auto", hand: "right" } as unknown as IAutoMovieReachAction;
    assert.equal(
      synthesizeActorReach({ kind: "reach", action, actor: "a", ctx: unrigged, staticFrame: frame, prepareTarget: targets({ x: 0, y: 1, z: 1 }, prepared), frame: () => frame }),
      null,
    );
    assert.equal(prepared.length, 0);
  });

  test("a gesture without an aim has no motion", (): void => {
    const prepared: IAutoMovieActionTarget[] = [];
    const action = { verb: "gesture", start: 0 } as unknown as IAutoMovieGestureAction;
    assert.equal(
      synthesizeActorReach({ kind: "point", action, duration: 1, actor: "a", ctx: unrigged, staticFrame: frame, prepareTarget: targets(null, prepared), frame: () => frame }),
      null,
    );
    assert.equal(prepared.length, 0);
  });

  test("an aim that resolves to no point at the start has no motion", (): void => {
    const prepared: IAutoMovieActionTarget[] = [];
    const at: IAutoMovieActionTarget = { kind: "node", node: "door" } as IAutoMovieActionTarget;
    const action = { verb: "gesture", start: 2, at } as unknown as IAutoMovieGestureAction;
    assert.equal(
      synthesizeActorReach({ kind: "strike", action, duration: 1, actor: "a", ctx: unrigged, staticFrame: frame, prepareTarget: targets(null, prepared), frame: () => frame }),
      null,
    );
    assert.deepEqual(prepared, [at]);
  });
});
