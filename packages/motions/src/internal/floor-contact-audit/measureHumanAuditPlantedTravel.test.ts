import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieVector3,
} from "@automovie/interface";

import { auditStanceMotion } from "../../../../../tooling/test-runner/src/support/motions/auditStanceMotion";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureHumanAuditPlantedTravel } from "./measureHumanAuditPlantedTravel";

describe("measureHumanAuditPlantedTravel", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The quiet stance, both feet planted for 1 s, read at 4 Hz.
  const measure = (
    metric: "slip" | "lift",
    options: auditStanceMotion.IOptions,
  ): IAutoMovieMotionHumanAuditMeasure =>
    measureHumanAuditPlantedTravel(metric, auditStanceMotion(body, options), "a", body, 4);
  const raised = (y: number): ((t: number) => IAutoMovieVector3) => () => ({ x: 0, y, z: 0 });
  const plants = auditStanceMotion.plants;

  describe("lift", () => {
    const lift = (y: number, contacts: IAutoMovieMotionHumanContactWindow[]): number =>
      measure("lift", { shift: raised(y), contacts }).value;

    test("grows with the body's rise above the stationary surface", () => {
      assert.ok(nclose(lift(0.03, plants()) - lift(0.01, plants()), 0.02, 1e-9));
    });

    test("measures from the declared tread height", () => {
      const tread = plants({ kind: "ground", height: 0.1 });
      assert.ok(nclose(lift(0.1, tread), lift(0, plants()), 1e-9));
    });

    test("reads nothing of a foot planted on a prop", () => {
      assert.equal(lift(0.1, plants({ kind: "prop", subject: "board" })), 0);
    });
  });

  describe("slip", () => {
    test("reads nothing of a still plant", () => {
      assert.equal(measure("slip", { contacts: plants() }).value, 0);
    });

    test("reads the horizontal travel from the first contact, not the sinking", () => {
      const slid = measure("slip", {
        shift: (t: number) => ({ x: 0.2 * t, y: -0.01 * t, z: 0 }),
        contacts: plants(),
      });
      // Both feet slip alike; the left, read first, holds the worst.
      assert.ok(nclose(slid.value, 0.2, 1e-9));
      assert.deepEqual([slid.time, slid.where], [1, "stand leftFoot"]);
    });

    test("holds the contact in a moving support's frame", () => {
      // A deck travelling 1 m/s along +Z under a quarter-turned heading, so a
      // reading that left its rotation out would not hold the foot.
      const rotation = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
      const deck = (speed: number, framed: boolean): number =>
        measure("slip", {
          shift: (t: number) => ({ x: 0, y: 0, z: speed * t }),
          contacts: plants({ kind: "prop", subject: "deck" }),
          ...(framed ? { support: (_: unknown, t: number) => ({ position: { x: 0, y: 0, z: t }, rotation }) } : {}),
        }).value;
      assert.ok(nclose(deck(1, true), 0, 1e-9));
      assert.ok(nclose(deck(1.1, true), 0.1, 1e-9));
      // Read without the deck's frame, the carried feet slip its 1 m.
      assert.ok(nclose(deck(1, false), 1, 1e-9));
    });

    test("prepares each window's support frame once and samples it per instant", () => {
      const motion: IAutoMovieMotionHumanAuditMotion = auditStanceMotion(body, {
        contacts: plants({ kind: "prop", subject: "deck" }),
        support: () => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
      });
      let prepared: number = 0;
      let reads: number = 0;
      measureHumanAuditPlantedTravel(
        "slip",
        {
          ...motion,
          support: (support) => {
            ++prepared;
            const at = motion.support!(support);
            return (t: number) => (++reads, at(t));
          },
        },
        "a",
        body,
        4,
      );
      // Two plant windows over five instants each.
      assert.deepEqual([prepared, reads], [2, 10]);
    });
  });
});
