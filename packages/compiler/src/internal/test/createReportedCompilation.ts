import type { IAutoMovieStaging, IAutoMovieStagingCompilation } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieCompiler } from "../../index";
import { createBarrierStaging } from "./createBarrierStaging";

/** The hinge leaves its flat base to open, so both optional reports have entries. */
export function createReportedCompilation(): IAutoMovieStagingCompilation {
  const stage: IAutoMovieStaging = createBarrierStaging();
  const barrier = stage.bodies[1]!;
  const rig = barrier.rig;
  assert.equal(rig.type, "rig");
  const joint = rig.joints![0]!;
  assert.equal(joint.motion.type, "axes");
  const axis = joint.motion.axes[0]!;
  const staging: IAutoMovieStaging = {
    ...stage,
    report: ["near", "effort", "comfort", "corrections", "removed"],
    bodies: [{
      ...barrier,
      rig: {
        ...rig,
        joints: [{
          ...joint,
          motion: {
            ...joint.motion,
            axes: [{ ...axis, comfort: { type: "square", below: 1, above: 1 } }],
          },
        }],
      },
    }],
    statements: [
      ...stage.statements,
      {
        type: "base", id: "flat", body: barrier.id, pace: { type: "eased" },
        during: { type: "interval", from: { type: "instant", id: "closed" }, to: { type: "instant", id: "late" } },
        keys: ["closed", "late"].map((id: string) => ({
          at: { type: "instant" as const, id },
          values: [{ of: joint.id, axis: axis.id, value: 0 }],
        })),
      },
    ],
  };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const result = compiler.staging.compile({ staging });
    assert.ok(result.success, result.success ? undefined : JSON.stringify(result.errors));
    const { corrections, comfort } = result.value.report;
    assert.ok(corrections && corrections.length > 0);
    assert.ok(comfort && comfort.length > 0);
    return result.value;
  } finally {
    compiler.close();
  }
}
