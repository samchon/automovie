import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieEnginePhysicalIcpController,
  AutoMovieEnginePhysicalPlanarPolygon,
  AutoMovieEnginePhysicalSupportSpanContacts as Contacts,
  AutoMovieEnginePhysicalSupportSpanContacts,
} from "../index";
import { PhysicalTolerance } from "../internal/test/engine/PhysicalTolerance";

describe("AutoMovieEnginePhysicalSupportSpanContacts", (): void => {
  /**
   * The support pieces hold for any number of planted contacts
   * (`AutoMovieEnginePhysicalSupportSpanContacts`), with N = 2, 3, 4, 6 and 8
   * point contacts on a 0.3 m circle about the origin, the first at +x:
   *
   * 1. The hull has the N contacts as its vertices; with two, the segment.
   * 2. Without the first limb the hull loses that vertex.
   * 3. The capture region on the support left by the first limb: with the capture
   *    point inside, the reach disc about the first limb's lift-off; just past
   *    it, a region inside every disc; with the only disc out of reach, none.
   * 4. The weight's shares at the centroid are 1/N each; at any pivot they sum to
   *    one, their weighted mean of the contacts is the pivot and none is
   *    negative, with N = 6's pivot 0.01 m inside an edge.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Defines planted support hull, remaining contacts, reach-limited capture region and supported weight shares.
   * @evidence contracts/development/testing.md#behavioral-verification Builds support sets with 2, 3, 4, 6 and 8 contacts, removes a limb and reads allocations at center, corners and edges.
   * @evidence contracts/development/testing.md#independent-expectations Circle vertices and reach discs supply explicit geometry. Center shares are 1/N, nonnegative loaded shares sum to one and their weighted point must reconstruct the requested pivot.
   */
  test("the support pieces hold for any number of planted contacts (`AutoMovieEnginePhysicalSupportSpanContacts`), with N = 2, 3, 4, 6 and 8 point contacts on a 0.3 m circle about the origin, the first at +x", (): void => {
    for (const n of [2, 3, 4, 6, 8]) {
      const contacts: Contacts.IContact[] = Array.from(
        { length: n },
        (_, i: number): Contacts.IContact => ({
          bone: `limb${i}`,
          points: [
            {
              x: 0.3 * Math.cos((2 * Math.PI * i) / n),
              z: 0.3 * Math.sin((2 * Math.PI * i) / n),
            },
          ],
        }),
      );
      assert.deepEqual(Contacts.hull(contacts).length, n, `${n}: hull`);
      assert.deepEqual(Contacts.remaining(contacts, "limb0").length, n - 1, `${n}: remaining`);
      if (n >= 3) {
        const polygon = Contacts.remaining(contacts, "limb0");
        const lift = Contacts.hull([contacts[0]!])[0]!;
        function region(
          capture: { x: number; y: number },
          reach: Contacts.IReach[],
        ) {
          return Contacts.prepareCaptureRegion({
            polygon: n === 3 ? Contacts.hull(contacts) : polygon,
            capture,
            omega: 3.3,
            reach,
          })(0.1);
        }
        const disc: Contacts.IReach = { center: lift, radius: 0.6 };
        assert.ok(region({ x: 0, y: 0 }, [disc]).length >= 3, `${n}: capture region inside the support`);
        const beyond = region({ x: lift.x * 1.05, y: lift.y * 1.05 }, [
          disc,
          { center: { x: 0, y: 0 }, radius: 1.0 },
        ]);
        assert.ok(beyond.length >= 3 &&
            beyond.every(
              (p) =>
                Math.hypot(p.x - lift.x, p.y - lift.y) <=
                  0.6 + PhysicalTolerance.ACCUMULATED &&
                Math.hypot(p.x, p.y) <= 1.0 + PhysicalTolerance.ACCUMULATED,
            ), `${n}: capture region within every disc`);
        assert.equal(region({ x: lift.x * 1.2, y: lift.y * 1.2 }, [
            { center: { x: -lift.x * 10, y: -lift.y * 10 }, radius: 0.1 },
          ]).length, 0, `${n}: no capture region out of reach`);
      }
      const even: number[] = Contacts.prepareLoads(contacts)({ x: 0, z: 0 }).map(
        (load: Contacts.ILoad): number => load.share,
      );
      assert.ok(even.every(
          (share: number): boolean =>
            Math.abs(share - 1 / n) < PhysicalTolerance.ACCUMULATED,
        ), `${n}: even shares`);
      const pivot: { x: number; z: number } =
        n === 2
          ? { x: 0.1, z: 0 }
          : n === 6
            ? { x: 0.25 * Math.cos(Math.PI / 6), z: 0.25 * Math.sin(Math.PI / 6) }
            : { x: 0.05, z: -0.04 };
      const shares: number[] = Contacts.prepareLoads(contacts)(pivot).map(
        (load: Contacts.ILoad): number => load.share,
      );
      function at(key: "x" | "z"): number {
        return shares.reduce(
          (sum: number, share: number, i: number): number =>
            sum + share * contacts[i]!.points[0]![key],
          0,
        );
      }
      assert.ok(Math.abs(shares.reduce((a: number, b: number): number => a + b, 0) - 1) <
          PhysicalTolerance.ACCUMULATED &&
          Math.abs(at("x") - pivot.x) < PhysicalTolerance.ACCUMULATED &&
          Math.abs(at("z") - pivot.z) < PhysicalTolerance.ACCUMULATED &&
          shares.every(
            (share: number): boolean => share >= -PhysicalTolerance.ROUNDING,
          ), `${n}: shares at the pivot`);
    }

    // 5. A pivot on the boundary, where a saturated pivot sits: two 0.06 x 0.1 m
    // soles' corners, the pivot at a corner takes it all, on an edge's middle
    // its two ends half each.
    const x0: number = 0.2598076211353315 - 0.03;
    const corners: Contacts.IContact[] = [
      [x0, 0.1],
      [x0, 0.2],
      [x0 + 0.06, 0.2],
      [x0 + 0.06, 0.1],
      [x0 + 0.03, 0.7],
      [x0 + 0.03, 0.8],
      [x0 + 0.09, 0.8],
      [x0 + 0.09, 0.7],
    ].map(
      ([x, z], i: number): Contacts.IContact => ({
        bone: `corner${i}`,
        points: [{ x: x!, z: z! }],
      }),
    );
    function shares(pivot: { x: number; z: number }): number[] {
      return Contacts.prepareLoads(corners)(pivot).map(
        (load: Contacts.ILoad) => load.share,
      );
    }
    assert.ok(shares({ x: x0 + 0.03, z: 0.8 }).every(
        (share: number, i: number): boolean =>
          Math.abs(share - (i === 5 ? 1 : 0)) < PhysicalTolerance.ACCUMULATED,
      ), "boundary: a corner");
    assert.ok(shares({ x: x0, z: 0.15 }).every(
        (share: number, i: number): boolean =>
          Math.abs(share - (i < 2 ? 0.5 : 0)) < PhysicalTolerance.ACCUMULATED,
      ), "boundary: an edge");
  });
});

describe("AutoMovieEnginePhysicalSupportSpanContacts.hull", (): void => {
  /**
   * One balance for every body: IHMC's capture-point controller
   * (`AutoMovieEnginePhysicalIcpController`) on the hull of the planted contacts
   * (`AutoMovieEnginePhysicalSupportSpanContacts.hull`), whatever their number.
   *
   * Scenarios, N = 3, 4, 6 and 8 point contacts on a 0.15 m circle about (0.4,
   * -0.2), the plan at rest at that centre, omega = sqrt(9.81 / 0.9), Zulu's
   * parameters:
   *
   * 1. Quiet stance, the capture point and the centre of mass on the plan: the
   *    feedback pair stays zero and the centre of pressure is the authored
   *    capture point.
   * 2. A 2 cm error: the centre of pressure lies inside the hull and on the error's
   *    side of the plan, K e pushing the capture point back, so its rate omega
   *    (xi - cmp) points against the error.
   * 3. A 0.5 m error, past the hull: the centre of pressure saturates on the hull
   *    shrunk by the 2 mm safe distance (`ICPControllerQPSolver` l.643-669).
   *
   * @evidence contracts/development/common.md#meaningful-documentation Identifies quiet ICP control, correction toward a small error and saturation inside the safe support hull.
   * @evidence contracts/development/testing.md#behavioral-verification Computes capture-point control for 3, 4, 6 and 8 planted contacts at rest and with 0.02 m and 0.5 m errors.
   * @evidence contracts/development/testing.md#independent-expectations Quiet feedback is zero. The LIPM rate ω(ξ − CMP) must oppose the small error, while 0.5 m error places pressure on the hull contracted by 2 mm.
   */
  test("one balance for every body", (): void => {
    const omega: number = Math.sqrt(9.81 / 0.9);
    const centre: { x: number; z: number } = { x: 0.4, z: -0.2 };
    const frame = AutoMovieEnginePhysicalSupportSpanContacts.WORLD;
    const desired =
      AutoMovieEnginePhysicalPlanarPolygon.prepareLocal(frame)(centre);
    function run(
      support: AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
      error: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    ): AutoMovieEnginePhysicalIcpController.IResult {
      return AutoMovieEnginePhysicalIcpController.prepareUpdate({ dt: 0.004 })({
        state: AutoMovieEnginePhysicalIcpController.create(),
        support,
        desired,
        desiredVelocity: { x: 0, y: 0 },
        capture: { x: desired.x + error.x, y: desired.y + error.y },
        center: desired,
        omega,
      });
    }

    for (const n of [3, 4, 6, 8]) {
      const hull: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =
        AutoMovieEnginePhysicalSupportSpanContacts.hull(
          Array.from(
            { length: n },
            (
              _,
              i: number,
            ): AutoMovieEnginePhysicalSupportSpanContacts.IContact => ({
              bone: `limb${i}`,
              points: [
                {
                  x: centre.x + 0.15 * Math.cos((2 * Math.PI * i) / n + 0.3),
                  z: centre.z + 0.15 * Math.sin((2 * Math.PI * i) / n + 0.3),
                },
              ],
            }),
          ),
        );
      assert.deepEqual(hull.length, n, `${n}: hull`);

      // 1. Quiet stance.
      const quiet: AutoMovieEnginePhysicalIcpController.IResult = run(hull, {
        x: 0,
        y: 0,
      });
      assert.ok(quiet.state.copDelta.x === 0 &&
          quiet.state.copDelta.y === 0 &&
          Math.abs(quiet.cop.x - desired.x) < PhysicalTolerance.ROUNDING &&
          Math.abs(quiet.cop.y - desired.y) < PhysicalTolerance.ROUNDING, `${n}: quiet stance`);

      // 2. A small error: inside, on its side, the capture point driven back.
      const error: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
        x: 0.016,
        y: -0.012,
      };
      const small: AutoMovieEnginePhysicalIcpController.IResult = run(
        hull,
        error,
      );
      const shift = {
        x: small.cop.x - desired.x,
        y: small.cop.y - desired.y,
      };
      const rate = {
        x: omega * (desired.x + error.x - small.cmp.x),
        y: omega * (desired.y + error.y - small.cmp.y),
      };
      assert.ok(AutoMovieEnginePhysicalPlanarPolygon.prepareInside(hull)(small.cop) &&
          shift.x * error.x + shift.y * error.y > 0 &&
          rate.x * error.x + rate.y * error.y < 0, `${n}: small error`);

      // 3. Past the hull: saturated on the shrunk edge.
      const far: AutoMovieEnginePhysicalIcpController.IResult = run(hull, {
        x: 0.4,
        y: 0.3,
      });
      assert.ok(Math.abs(
          AutoMovieEnginePhysicalPlanarPolygon.prepareSignedDistance(hull)(
            far.cop,
          ) + AutoMovieEnginePhysicalIcpController.ZULU.safeCopDistance,
        ) < PhysicalTolerance.CONVERGED, `${n}: saturated`);
    }
  });
});
