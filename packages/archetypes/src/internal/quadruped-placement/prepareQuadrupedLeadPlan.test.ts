import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedLead } from "../../animals/AutoMovieArchetypeQuadrupedLead";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IQuadrupedLeadPlan } from "./IQuadrupedLeadPlan";
import { prepareQuadrupedLeadPlan } from "./prepareQuadrupedLeadPlan";

const RIG = {
  neck: { x: 0, y: 1, z: 0.4 },
  poll: { x: 0, y: 1.6, z: 1.2 },
  neckRadius: 0.12,
} as AutoMovieArchetypeQuadrupedBody.IRig;

const TACK: AutoMovieArchetypeQuadrupedLead.IParams = {
  width: 0.05,
  thickness: 0.006,
  leadLength: 1.5,
  leadRadius: 0.007,
};

function refusal(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieArchetypeRefusal &&
    error.archetype === "dog" &&
    error.axis === axis;
}

describe("prepareQuadrupedLeadPlan", (): void => {
  test("centres the collar on the neck's midpoint along its axis, as wide as authored", (): void => {
    const plan: IQuadrupedLeadPlan = prepareQuadrupedLeadPlan(RIG, TACK, "dog");
    // The neck runs (0, 0.6, 0.8), length 1; its midpoint is (0, 1.3, 0.8).
    const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-15;
    assert.ok(near(plan.from.y, 1.3 - 0.015) && near(plan.from.z, 0.8 - 0.02));
    assert.ok(near(plan.to.y, 1.3 + 0.015) && near(plan.to.z, 0.8 + 0.02));
    assert.ok(
      near(
        Math.hypot(plan.to.x - plan.from.x, plan.to.y - plan.from.y, plan.to.z - plan.from.z),
        TACK.width,
      ),
    );
  });

  test("hangs the lead straight along +X from the collar's outer face", (): void => {
    const plan: IQuadrupedLeadPlan = prepareQuadrupedLeadPlan(RIG, TACK, "dog");
    assert.equal(plan.attached.x, 0.12 + 0.006);
    assert.equal(plan.end.x, 0.12 + 0.006 + 1.5);
    assert.equal(plan.end.y, plan.attached.y);
    assert.equal(plan.end.z, plan.attached.z);
    assert.equal(plan.radius, 0.007);
    assert.equal(plan.length, 1.5);
    assert.equal(plan.aperture, 0.014);
    // The grasp sits at the lead's middle.
    assert.equal(plan.frame.translation.x, (plan.attached.x + plan.end.x) / 2);
  });

  test("refuses each nonpositive tack length and a collar wider than the neck is long", (): void => {
    for (const key of ["width", "thickness", "leadLength", "leadRadius"] as const)
      assert.throws(
        () => prepareQuadrupedLeadPlan(RIG, { ...TACK, [key]: 0 }, "dog"),
        refusal(`collar.${key}`),
      );
    prepareQuadrupedLeadPlan(RIG, { ...TACK, width: 1 }, "dog");
    assert.throws(
      () => prepareQuadrupedLeadPlan(RIG, { ...TACK, width: 1.0000001 }, "dog"),
      refusal("collar.width"),
    );
  });

  test("refuses a lead whose diameter overflows", (): void => {
    assert.throws(
      () => prepareQuadrupedLeadPlan(RIG, { ...TACK, leadRadius: Number.MAX_VALUE }, "dog"),
      (error: unknown): boolean =>
        refusal("collar.leadRadius")(error) &&
        (error as AutoMovieArchetypeRefusal).feasible === null,
    );
  });

  test("rejects a degenerate neck", (): void => {
    assert.throws(
      () => prepareQuadrupedLeadPlan({ ...RIG, poll: RIG.neck }, TACK, "dog"),
      RangeError,
    );
    assert.throws(
      () => prepareQuadrupedLeadPlan({ ...RIG, neckRadius: 0 }, TACK, "dog"),
      RangeError,
    );
  });
});
