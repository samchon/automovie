import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { standBodies } from "../internal/test/standBodies";
import { AutoMovieKinematicsLoadReading } from "./AutoMovieKinematicsLoadReading";
import { AutoMovieKinematicsMotionWriting } from "./AutoMovieKinematicsMotionWriting";

const ORIGIN: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const ZERO: IAutoMovieVector3 = ORIGIN.position;

/** Where each bearing end of the rig stands below its root, metres, in the order of its sites. */
const FEET: readonly (readonly [x: number, z: number])[] = [[0.2, 1.3], [-0.2, 1.3], [0.2, -0.3], [-0.2, -0.3]];

/** The rig with another mass of its chest. */
const loaded = (chest: number): IAutoMovieRig => ({
  ...FOUR_LEGGED_RIG,
  links: FOUR_LEGGED_RIG.links.map((link) => (link.id === "chest" ? { ...link, mass: { ...link.mass!, mass: chest } } : link)),
});

/** The loads of the first `count` feet of a rig that stands still at its rest pose. */
function stand(rig: IAutoMovieRig, count: number): readonly (AutoMovieKinematicsLoadReading.Load | null)[] {
  const related: relateBodies.IRelated = relateBodies({
    end: 1,
    bodies: [{ rig: GROUND_RIG, fixed: true }, { rig }],
    relations: FEET.slice(0, count).map((_, site) => ({
      id: `foot-${site}`,
      a: { type: "fixed", body: 0, link: 0, site: 0, transform: ORIGIN },
      b: foot(rig, site),
    })),
  });
  const statements = related.staging.statements.map((one, index) => {
    const [x, z] = FEET[index]!;
    const hold = { x: { type: "held", value: x }, z: { type: "held", value: z }, turnX: { type: "held", value: 180 } };
    return { ...one, statement: { ...one.statement, hold } as typeof one.statement };
  });
  const staging = { ...related.staging, statements };
  const { schedule } = related;
  const motion: IAutoMovieStagedMotion = acceptStaged(AutoMovieKinematicsMotionWriting.write({
    staging,
    schedule,
    // The hip, the knee and the lower part of a leg are 1.6 metres together.
    pieces: standBodies({ staging, schedule }, [ORIGIN, { ...ORIGIN, position: { x: 0, y: 1.6, z: 0 } }]),
    loose: [],
    events: [],
  }));
  return AutoMovieKinematicsLoadReading.read({ staging, schedule, motion, second: 0.5, side: "right" });
}

function foot(rig: IAutoMovieRig, site: number): IAutoMovieResolvedFrame {
  const { on } = rig.sites![site]!;
  assert.equal(on.type, "link");
  // Each leg is an upper and a lower link, behind the three links of the trunk.
  return { type: "fixed", body: 1, link: 4 + 2 * site, site, transform: on.frame };
}

describe("Load of the contacts of a body that stands still on several feet", (): void => {
  // Moments of mass about the root along z: croup 180 kg at 0, loin 40 kg at 0.5 m, the chest at 1 m,
  // two legs of 25 kg each at 1.3 m and two at -0.3 m.
  test.each([160, 320, 20])("four forces bear the weight and its moment, with a chest of %s kg", (chest): void => {
    const mass: number = 180 + 40 + chest + 4 * 25;
    const centre: IAutoMovieVector3 = { x: 0, y: 1, z: (40 * 0.5 + chest + 50 * 1.3 - 50 * 0.3) / mass };
    const weight: number = mass * 9.81;
    const loads = stand(loaded(chest), 4);
    assert.equal(loads.length, 4);
    let [force, moment]: [IAutoMovieVector3, IAutoMovieVector3] = [ZERO, ZERO];
    for (const load of loads) {
      assert.ok(load?.type === "loaded");
      // The ground pushes and never pulls.
      assert.ok(load.force.y > 0);
      force = AutoMovieGeometryVector3.add(force, load.force);
      moment = AutoMovieGeometryVector3.add(moment, AutoMovieGeometryVector3.add(load.moment, AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(load.point, centre), load.force)));
    }
    // Statics of a body at rest: the forces add to its weight, and turn it about no axis.
    assert.ok(Math.abs(force.y - weight) < 0.01 * weight);
    assert.ok(Math.hypot(force.x, force.z) < 0.01 * weight);
    // One hundredth of the weight on a lever of the 1.6 metres between the feet.
    assert.ok(AutoMovieGeometryVector3.length(moment) < 0.01 * weight * 1.6);
  });

  test("both sides of a body that is its own mirror image bear the same", (): void => {
    const up: readonly number[] = stand(FOUR_LEGGED_RIG, 4).map((load) => {
      assert.ok(load?.type === "loaded");
      return load.force.y;
    });
    assert.ok(Math.abs(up[0]! - up[1]!) < 1e-6 * up[0]!);
    assert.ok(Math.abs(up[2]! - up[3]!) < 1e-6 * up[2]!);
  });

  test("two feet behind which the centre lies bear it in no way, and say so", (): void => {
    assert.deepEqual(stand(FOUR_LEGGED_RIG, 2).map((load) => load?.type), ["unknown", "unknown"]);
  });
});
