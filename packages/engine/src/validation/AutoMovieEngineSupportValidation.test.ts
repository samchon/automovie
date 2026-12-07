import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";
import { type IAutoMovieAffordance, IAutoMovieSpace, type IAutoMovieSupportResult, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
import { hasViolation } from "../internal/test/archetypes/hasViolation";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { validationHasWarningCount } from "../internal/test/archetypes/validationHasWarningCount";
import { AutoMovieEngineSpace } from "../space/AutoMovieEngineSpace";
import { AutoMovieEngineSupportValidation } from "./AutoMovieEngineSupportValidation";

describe("AutoMovieEngineSupportValidation.detectSupportToppling", (): void => {
  /**
   * `detectSupportToppling` compares a centre of mass with the convex hull of its
   * support contacts; `affordanceSupportContacts` places a stack-top's footprint
   * in the world.
   *
   * Fixture: the square support (0,0), (2,0), (2,2), (0,2) in xz, margin 0.02 by
   * default.
   *
   * Scenarios:
   *
   * 1. A centre at (1, 1), and one exactly on the edge x = 2, are stable: no
   *    warning, event or toppling.
   * 2. A centre at (3, 1) overhangs by 1: one warning, overshoot 1 - 0.02, fall
   *    direction +x, one `fall` event, tip edge on x = 2.
   * 3. With `physicsIntent` and no node: no warning, no toppling, the event kept
   *    with a null actor.
   * 4. The same corners in the crossed order (0,0), (2,2), (2,0), (0,2) classify (1,
   *
   *    1. As stable and (5, 1) as overhanging: the hull, not the polygon.
   * 5. Empty support is a type finding at `.support`; margin -1 a range finding at
   *    `.margin`.
   * 6. A unit-square stack-top 0.5 above a parent at (3, 0, 2) supports a centre at
   *    (3, 1, 2); 0.7 m along +x it overhangs and falls toward +x.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Covers support hull stability, overhang, intent and moving a stack-top footprint into world coordinates.
   * @evidence contracts/development/testing.md#behavioral-verification Calls detectSupportToppling with literal points and centres, then uses affordanceSupportContacts to form a placed unit-square support for two centres.
   * @evidence contracts/development/testing.md#independent-expectations The square's far edge at x = 2 gives the outward +X tip and an overhang one before allowance. Crossing input order leaves the convex hull unchanged. Moving 0.7 beyond a unit-square centre leaves its half-metre extent.
   */
  test("detectSupportToppling compares a centre of mass with the convex hull of its support contacts; affordanceSupportContacts places a stack-top's footprint in the world", (): void => {
    function v(x: number, z: number): IAutoMovieVector3 {
      return { x, y: 0, z };
    }
    const square: IAutoMovieVector3[] = [v(0, 0), v(2, 0), v(2, 2), v(0, 2)];
    function quiet(label: string, r: IAutoMovieSupportResult): void {
      return assert.ok(validationHasWarningCount(label, r.validation, 0) &&
          r.events.length === 0 &&
          r.toppling === null, label);
    }

    // 1.
    quiet(
      "centred",
      AutoMovieEngineSupportValidation.detectSupportToppling({
        node: "crate",
        centerOfMass: v(1, 1),
        support: square,
      }),
    );
    quiet(
      "on the edge",
      AutoMovieEngineSupportValidation.detectSupportToppling({
        centerOfMass: v(2, 1),
        support: square,
      }),
    );

    // 2.
    const topple: IAutoMovieSupportResult =
      AutoMovieEngineSupportValidation.detectSupportToppling({
        node: "crate",
        centerOfMass: v(3, 1),
        support: square,
      });
    assert.ok(validationHasWarningCount("overhang", topple.validation, 1) &&
        topple.toppling !== null &&
        nclose(topple.toppling.overshoot, 1 - 0.02) &&
        vclose(topple.toppling.fallDirection, v(1, 0)) &&
        nclose(topple.toppling.tipEdgeStart.x, 2) &&
        nclose(topple.toppling.tipEdgeEnd.x, 2), "overhang");
    assert.deepEqual(topple.events.map((e) => e.kind), ["fall"], "fall event");

    // 3.
    const intended: IAutoMovieSupportResult =
      AutoMovieEngineSupportValidation.detectSupportToppling({
        centerOfMass: v(3, 1),
        support: square,
        physicsIntent: "levitates",
      });
    assert.ok(validationHasWarningCount("intent", intended.validation, 0) &&
        intended.toppling === null &&
        intended.events.length === 1 &&
        intended.events[0]!.actor === null, "intent");

    // 4.
    const crossed: IAutoMovieVector3[] = [v(0, 0), v(2, 2), v(2, 0), v(0, 2)];
    quiet(
      "crossed centred",
      AutoMovieEngineSupportValidation.detectSupportToppling({
        centerOfMass: v(1, 1),
        support: crossed,
      }),
    );
    assert.ok(validationHasWarningCount(
        "crossed overhang",
        AutoMovieEngineSupportValidation.detectSupportToppling({
          centerOfMass: v(5, 1),
          support: crossed,
        }).validation,
        1,
      ), "crossed overhang");

    // 5.
    assert.ok(hasViolation(
        AutoMovieEngineSupportValidation.detectSupportToppling({
          centerOfMass: v(0, 0),
          support: [],
        }).validation,
        "type",
        ".support",
      ), "empty support");
    assert.ok(hasViolation(
        AutoMovieEngineSupportValidation.detectSupportToppling({
          centerOfMass: v(0, 0),
          support: square,
          margin: -1,
        }).validation,
        "range",
        ".margin",
      ), "negative margin");

    // 6.
    const identity = { x: 0, y: 0, z: 0, w: 1 };
    const unit = { x: 1, y: 1, z: 1 };
    const top: IAutoMovieAffordance = {
      id: "top",
      kind: "stack-top",
      frame: {
        translation: { x: 0, y: 0.5, z: 0 },
        rotation: identity,
        scale: unit,
      },
      extent: [
        { x: -0.5, y: 0, z: -0.5 },
        { x: 0.5, y: 0, z: -0.5 },
        { x: 0.5, y: 0, z: 0.5 },
        { x: -0.5, y: 0, z: 0.5 },
      ],
    };
    const support: IAutoMovieVector3[] =
      AutoMovieEngineSpace.affordanceSupportContacts({
        affordance: top,
        parentWorld: {
          translation: { x: 3, y: 0, z: 2 },
          rotation: identity,
          scale: unit,
        },
      });
    quiet(
      "stacked",
      AutoMovieEngineSupportValidation.detectSupportToppling({
        node: "crateB",
        centerOfMass: { x: 3, y: 1, z: 2 },
        support,
      }),
    );
    const overhung: IAutoMovieSupportResult =
      AutoMovieEngineSupportValidation.detectSupportToppling({
        node: "crateB",
        centerOfMass: { x: 3.7, y: 1, z: 2 },
        support,
      });
    assert.ok(validationHasWarningCount("stack overhang", overhung.validation, 1) &&
        overhung.toppling !== null &&
        vclose(overhung.toppling.fallDirection, { x: 1, y: 0, z: 0 }), "stack overhang");
  });
});

describe("AutoMovieEngineSupportValidation prepared support contacts", (): void => {
  function v(x: number, z: number, y: number = 0): IAutoMovieVector3 {
    return { x, y, z };
  }

  /** A lone 2×2 table top at height 1 over void: nothing else to rest on. */
  const space: IAutoMovieSpace = {
    id: "set",
    surfaces: [
      {
        id: "table",
        kind: "platform",
        polygon: [v(0, 0), v(2, 0), v(2, 2), v(0, 2)],
        anchor: { x: 0, y: 1, z: 0 },
        rampTo: null,
      },
      {
        id: "slope",
        kind: "ramp",
        polygon: [v(10, 0), v(14, 0), v(14, 4), v(10, 4)],
        anchor: { x: 10, y: 0, z: 0 },
        rampTo: { x: 14, y: 2, z: 0 },
      },
    ],
    walkable: [],
  };

  /**
   * Prepared contact projection finds support for objects, including on no-go tops.
   *
   * Scenarios:
   *
   * 1. A box footprint centered on the table yields four contacts, all at the table
   *    height.
   * 2. On a ramp the contacts carry the interpolated per-corner heights (hand
   *    oracle: 0→2 over x=10..14 gives 0.5 at x=11, 1.5 at x=13).
   * 3. A centered box is stable: `detectSupportToppling` over the derived contacts
   *    reports no topple.
   * 4. Half off the table edge only the on-table corners contact, and the center of
   *    mass overhangs: the same call now suggests a topple.
   * 5. Fully over void there are no contacts, and the topple judgment rejects the
   *    empty support with a `type` violation (its existing guard).
   *
   * @evidence contracts/development/testing.md#behavioral-verification Prepares a single contact reader from the table and slope, then passes the projected centered, overhanging and void footprints to detectSupportToppling. Checks heights, retained coordinates, positive topple overshoot and the empty-support refusal.
   * @evidence contracts/development/testing.md#independent-expectations The table footprint includes four centered corners at height 1 but only the x=1.5 pair of a half-overhanging footprint. Ramp rise 2 over span 4 gives heights 0.5 and 1.5 at x=11 and 13. Center x=2 is outside the remaining support segment x=1.5; assertions require positive rather than exact overshoot.
   * @evidence contracts/development/common.md#meaningful-documentation Checks per-corner contacts on a flat surface and ramp. Exercises centered, overhanging and unsupported footprints through the topple check and observes the empty-support refusal.
   */
  test("prepared contact projection finds support for objects, including on no-go tops", (): void => {
    const contacts: ReturnType<
      typeof AutoMovieEngineSpace.prepareSupportContacts
    > = AutoMovieEngineSpace.prepareSupportContacts(space);
    const centered: IAutoMovieVector3[] = contacts([
      v(0.5, 0.5),
      v(1.5, 0.5),
      v(1.5, 1.5),
      v(0.5, 1.5),
    ]);
    assert.deepEqual(centered.length, 4, "centered box has four contacts");
    assert.ok(centered.every((contact: IAutoMovieVector3): boolean =>
        nclose(contact.y, 1),
      ), "contacts sit at the table height");
    assert.ok(vclose(centered[0]!, { x: 0.5, y: 1, z: 0.5 }), "contact keeps its plan position");

    const onRamp: IAutoMovieVector3[] = contacts([v(11, 1), v(13, 1)]);
    assert.deepEqual(namedFacts([
        ["ncloseOnRamp0", (): boolean => nclose(onRamp[0]!.y, 0.5)],
        ["ncloseOnRamp1", (): boolean => nclose(onRamp[1]!.y, 1.5)],
      ]), { ncloseOnRamp0: true, ncloseOnRamp1: true }, "ramp contacts interpolate");

    const stable: ReturnType<
      typeof AutoMovieEngineSupportValidation.detectSupportToppling
    > = AutoMovieEngineSupportValidation.detectSupportToppling({
      node: "crate",
      centerOfMass: { x: 1, y: 1.2, z: 1 },
      support: centered,
    });
    assert.deepEqual(stable.toppling, null, "centered box is stable");
    assert.deepEqual(stable.validation.success, true, "stable box validates");

    const halfOff: IAutoMovieVector3[] = contacts([
      v(1.5, 0.5),
      v(2.5, 0.5),
      v(2.5, 1.5),
      v(1.5, 1.5),
    ]);
    assert.deepEqual(halfOff.length, 2, "overhanging corners skipped");
    assert.ok(vclose(halfOff[0]!, v(1.5, 0.5, 1)) &&
        vclose(halfOff[1]!, v(1.5, 1.5, 1)), "the retained corners lie on the table");
    const toppling: ReturnType<
      typeof AutoMovieEngineSupportValidation.detectSupportToppling
    > = AutoMovieEngineSupportValidation.detectSupportToppling({
      node: "crate",
      centerOfMass: { x: 2, y: 1.2, z: 1 },
      support: halfOff,
    });
    assert.deepEqual(namedFacts([
        ["topplingToppling", (): boolean => toppling.toppling !== null],
        [
          "topplingTopplingOvershoot",
          (): boolean =>
            toppling.toppling !== null && toppling.toppling.overshoot > 0,
        ],
      ]), { topplingToppling: true, topplingTopplingOvershoot: true }, "half-off box topples");

    const overVoid: IAutoMovieVector3[] = contacts([v(50, 50), v(51, 50)]);
    assert.deepEqual(overVoid.length, 0, "void footprint has no contacts");
    assert.ok(hasViolation(
        AutoMovieEngineSupportValidation.detectSupportToppling({
          centerOfMass: { x: 50, y: 1, z: 50 },
          support: overVoid,
        }).validation,
        "type",
        ".support",
      ), "empty support rejected by the topple judge");
  });
});
