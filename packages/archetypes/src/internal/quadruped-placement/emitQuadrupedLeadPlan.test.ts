import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { emitQuadrupedLeadPlan } from "./emitQuadrupedLeadPlan";
import { prepareQuadrupedLeadPlan } from "./prepareQuadrupedLeadPlan";

describe("emitQuadrupedLeadPlan", (): void => {
  test("emits the collar cells, the lead rod and a rein grasp sized to the lead", (): void => {
    const plan = prepareQuadrupedLeadPlan(
      {
        neck: { x: 0, y: 1, z: 0.4 },
        poll: { x: 0, y: 1.6, z: 1.2 },
        neckRadius: 0.12,
      } as AutoMovieArchetypeQuadrupedBody.IRig,
      { width: 0.05, thickness: 0.006, leadLength: 1.5, leadRadius: 0.007 },
      "dog",
    );
    const builder = new AutoMovieArchetypeBuilder<"lead", never>({
      material: "leather",
      name: "lead",
      draw: new AutoMovieArchetypeDrawSession<never>("lead", {}, undefined),
    });
    emitQuadrupedLeadPlan(plan, builder, "lead");
    const model = builder.build(0.3);
    const ids: string[] = model.parts.map((part: { id: string }): string => part.id);
    assert.ok(ids.includes("lead"));
    assert.ok(ids.some((id: string): boolean => id.startsWith("collar")));
    const rein = model.affordance("lead");
    assert.equal(rein.kind, "rein");
    assert.deepEqual(rein.frame.translation, plan.frame.translation);
    // The emitted frame is a copy: changing the plan leaves the model alone.
    plan.frame.translation.x = 99;
    assert.notEqual(model.affordance("lead").frame.translation.x, 99);
  });
});
