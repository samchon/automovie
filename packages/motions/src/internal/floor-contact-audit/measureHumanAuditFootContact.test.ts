import type {
  IAutoMovieMotionHumanAuditContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { auditStanceMotion } from "../../../../../tooling/test-runner/src/support/motions/auditStanceMotion";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_AUDIT_PLANT_SPEED } from "./HUMAN_AUDIT_PLANT_SPEED";
import { measureHumanAuditFootContact } from "./measureHumanAuditFootContact";
import { prepareHumanAuditHeldSole } from "./prepareHumanAuditHeldSole";

describe("measureHumanAuditFootContact", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The quiet stance for 1 s read at 4 Hz; the slide is four rest speeds.
  const measure = (options: auditStanceMotion.IOptions): IAutoMovieMotionHumanAuditContact.IResult =>
    measureHumanAuditFootContact(auditStanceMotion(body, options), "a", body, 4);
  const slide = (t: number): IAutoMovieVector3 => ({ x: 0.2 * t, y: 0, z: 0 });

  test("reads an undeclared slide on the floor as a skate in every step", () => {
    assert.equal(HUMAN_AUDIT_PLANT_SPEED, 0.05);
    const skated = measure({ shift: slide });
    assert.ok(nclose(skated.skate.value, 0.2, 1e-9));
    assert.deepEqual([skated.share, skated.loose.value], [1, 0]);
  });

  test("reads no skate in water, which puts no floor under the feet", () => {
    assert.equal(measure({ shift: slide, water: () => true }).skate.value, 0);
  });

  test("reads a foot past its plant window on the support that carried it", () => {
    // An escalator tread carries the body at 0.5 m/s; the right foot is
    // planted on it to 0.5 s and the left on the ground throughout.
    const riding = (framed: boolean): number =>
      measure({
        shift: (t: number) => ({ x: 0, y: 0, z: 0.5 * t }),
        contacts: [
          { part: "rightFoot", kind: "plant", start: 0, end: 0.5, support: { kind: "prop", subject: "tread" } },
          { part: "leftFoot", kind: "plant", start: 0, end: 1, support: { kind: "ground" } },
        ],
        ...(framed
          ? {
              support: (_: unknown, t: number) => ({
                position: { x: 0, y: 0, z: 0.5 * t },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              }),
            }
          : {}),
      }).skate.value;
    assert.ok(nclose(riding(true), 0, 1e-9));
    assert.ok(nclose(riding(false), 0.5, 1e-9));
  });

  test("reads a planted slide as loose, the tie naming the earliest step and the left foot", () => {
    const loose = measure({ shift: slide, contacts: auditStanceMotion.plants() });
    assert.ok(nclose(loose.loose.value, 0.2, 1e-9));
    assert.deepEqual(
      [loose.loose.where, loose.loose.time, loose.skate.value, loose.share],
      ["stand leftFoot", 0.25, 0, 0],
    );
  });

  test("reads a raised plant's height as afloat, with nothing loose", () => {
    const still = auditStanceMotion(body).bones("a")(0);
    const quiet: number = Math.max(
      ...(["left", "right"] as const).map(
        (side) => prepareHumanAuditHeldSole(body, side, undefined)(still).point.y,
      ),
    );
    const raised = measure({
      shift: () => ({ x: 0, y: 0.02, z: 0 }),
      contacts: auditStanceMotion.plants(),
    });
    assert.deepEqual([raised.skate.value, raised.loose.value], [0, 0]);
    assert.ok(nclose(raised.afloat.value, quiet + 0.02, 1e-6));
  });
});
