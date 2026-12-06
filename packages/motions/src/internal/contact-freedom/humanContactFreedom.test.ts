import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieAffordanceKind,
  AutoMovieGripKind,
  IAutoMovieAffordance,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { halfBreadth } from "../hand-placement/human-hand/halfBreadth";
import { HUMAN_CONTACT_HOOK_DIAGONAL } from "../touch-placement/HUMAN_CONTACT_HOOK_DIAGONAL";
import { humanContactFreedom } from "./humanContactFreedom";

describe("humanContactFreedom", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // A hand turned a quarter about +X holds a bar along world +Z, its own +Y.
  const hand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
  const axis: IAutoMovieVector3 = { x: 0, y: 0, z: 2 };
  const affordance = (
    kind: AutoMovieAffordanceKind,
    extra: Partial<IAutoMovieAffordance> = {},
  ): IAutoMovieAffordance => ({
    id: "held",
    kind,
    frame: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
    ...extra,
  });
  const freedom = (held: IAutoMovieAffordance, grip: AutoMovieGripKind): IAutoMovieMotionContactFreedom =>
    humanContactFreedom({ body, side: "right", affordance: held, grip, axis, hand });

  test("lets a power grip on a round handle of unknown length roll about the handle's axis in the hand's frame", (): void => {
    const free = freedom(affordance("handle", { symmetry: "round" }), "power");
    assert.equal(free.type, "cylinder");
    if (free.type !== "cylinder") return;
    assert.ok(vclose(free.axis, { x: 0, y: 1, z: 0 }, 1e-12));
    assert.equal(free.slide, undefined);
  });

  test("lets the grip slide equally each way over the length its hand's breadth leaves free", (): void => {
    const breadth: number = halfBreadth(body, "right")!;
    const free = freedom(affordance("bar", { symmetry: "round", length: 1 }), "power");
    if (free.type !== "cylinder") return assert.fail(free.type);
    // The hand's span 2b sits on the bar; the rest, 1 - 2b, splits in two.
    assert.ok(Math.abs(free.slide!.back - (1 - 2 * breadth) / 2) < 1e-12);
    assert.equal(free.slide!.ahead, free.slide!.back);
    // A bar no longer than the hand's span leaves no slide.
    const tight = freedom(affordance("bar", { symmetry: "round", length: 2 * breadth }), "power");
    assert.deepEqual(tight, { type: "cylinder", axis: free.axis });
  });

  test("hooks a round handle across the relaxed palm on the hook's diagonal", (): void => {
    const free = freedom(affordance("handle", { symmetry: "round", length: 0.3 }), "hook");
    if (free.type !== "hook") return assert.fail(free.type);
    assert.ok(vclose(free.axis, { x: 0, y: 1, z: 0 }, 1e-12));
    assert.ok(Math.abs(AutoMovieEngineVector3.length(free.across) - 1) < 1e-12);
    assert.equal(free.diagonal, HUMAN_CONTACT_HOOK_DIAGONAL);
  });

  test("lays a hand without a grip flat on a surface, a ledge or a stack's top", (): void => {
    for (const kind of ["surface", "ledge", "stack-top"] as const) {
      const free = freedom(affordance(kind), "power");
      if (free.type !== "slab") return assert.fail(free.type);
      assert.ok(Math.abs(AutoMovieEngineVector3.length(free.normal) - 1) < 1e-12);
    }
  });

  test("fixes every other hold", (): void => {
    assert.deepEqual(freedom(affordance("handle", { symmetry: "round" }), "precision"), { type: "fixed" });
    assert.deepEqual(freedom(affordance("handle", { symmetry: "half" }), "power"), { type: "fixed" });
    assert.deepEqual(freedom(affordance("surface", { grip: "power" }), "power"), { type: "fixed" });
    assert.deepEqual(freedom(affordance("knob"), "power"), { type: "fixed" });
  });
});
