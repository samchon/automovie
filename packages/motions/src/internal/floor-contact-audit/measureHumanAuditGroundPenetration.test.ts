import type {
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { auditStanceMotion } from "../../../../../tooling/test-runner/src/support/motions/auditStanceMotion";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureHumanAuditGroundPenetration } from "./measureHumanAuditGroundPenetration";

describe("measureHumanAuditGroundPenetration", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The quiet stance held 1 s, both feet planted, displaced as a whole.
  const stance = (y: number, bank: number = 0): IAutoMovieMotionHumanAuditMotion =>
    auditStanceMotion(body, {
      shift: () => ({ x: 0, y, z: 0 }),
      contacts: auditStanceMotion.plants({ kind: "ground", height: bank }),
    });
  const read = (y: number, bank?: number): IAutoMovieMotionHumanAuditMeasure =>
    measureHumanAuditGroundPenetration(stance(y, bank), "a", body, 4);

  test("reads nothing where no collider sinks", () => {
    assert.deepEqual(read(0.5), { value: 0, time: 0, where: "none" });
  });

  test("moves the deepest collider's depth with a uniform translation", () => {
    const deep: IAutoMovieMotionHumanAuditMeasure = read(-0.2);
    const shallow: IAutoMovieMotionHumanAuditMeasure = read(-0.1);
    assert.equal(deep.where, shallow.where);
    assert.ok(nclose(deep.value - shallow.value, 0.1, 1e-9));
  });

  test("measures against the declared bank under the feet", () => {
    assert.ok(nclose(read(-0.1, 0.3).value - read(-0.1).value, 0.3, 1e-9));
  });

  test("reads the displayed bones once per sampled instant", () => {
    const motion: IAutoMovieMotionHumanAuditMotion = stance(-0.1);
    let prepared: number = 0;
    let reads: number = 0;
    measureHumanAuditGroundPenetration(
      {
        ...motion,
        bones: (subject: string) => {
          ++prepared;
          const at = motion.bones(subject);
          return (t: number) => (++reads, at(t));
        },
      },
      "a",
      body,
      4,
    );
    // Five instants at 4 Hz over 1 s.
    assert.deepEqual([prepared, reads], [1, 5]);
  });
});
