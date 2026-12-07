import assert from "node:assert/strict";
import type { IAutoMovieBuiltEnvironment, IAutoMovieConstraintViolation, IAutoMovieFluidDomain, IAutoMovieServiceNetwork, IAutoMovieValidation, IAutoMovieWetZone } from "@automovie/interface";
import { describe, test } from "vitest";
import { hasViolation } from "../internal/test/archetypes/hasViolation";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { violationCount } from "../internal/test/archetypes/violationCount";
import { assertWetZoneDrainageLowering } from "../internal/test/engine/assertWetZoneDrainageLowering";
import { serviceEnvironment } from "../internal/test/engine/serviceFixturesInternal/serviceEnvironment";
import { serviceNetwork } from "../internal/test/engine/serviceFixturesInternal/serviceNetwork";
import { wetZone } from "../internal/test/engine/serviceFixturesInternal/wetZone";
import { withZone } from "../internal/test/engine/serviceFixturesInternal/withZone";
import { AutoMovieEngineService } from "./AutoMovieEngineService";

const environment: IAutoMovieBuiltEnvironment = serviceEnvironment();

function refuse(
  network: IAutoMovieServiceNetwork = serviceNetwork(),
): IAutoMovieValidation {
  return AutoMovieEngineService.validateWetZones({ network, environment });
}

/** A lattice over the bath floor: four columns of `x`, five rows of `z`. */
function bathFloor(
  overrides: Partial<IAutoMovieFluidDomain> = {},
): IAutoMovieFluidDomain {
  const bed: number[] = new Array(20).fill(0);
  bed[14] = 0.125;
  return {
    version: 1,
    id: "bath-floor",
    units: "meter",
    grid: {
      columns: 4,
      rows: 5,
      cellX: 1,
      cellZ: 1,
      origin: { x: 0, y: 0, z: 0 },
    },
    solver: {
      fixedStepDuration: 0.0625,
      gravity: 8,
      drag: 0,
      dryDepth: 0,
      referenceDepth: 0.5,
      maxSteps: 1000,
    },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed,
    depth: new Array(20).fill(0),
    solid: new Array(20).fill(false),
    sources: [
      { id: "rain", column: 0, row: 0, flowRate: 0.001, start: 0, end: null },
    ],
    drains: [],
    sprays: [],
    ...overrides,
  };
}

describe("AutoMovieEngineService.validateWetZones drainage", (): void => {
  /**
   * A wet room is a claim about where the water goes, and the claim is checked
   * against the two records that already know: the architecture and the network.
   *
   * A membrane is not a material here, it is a set of boundary ids, and a drain
   * is not a fitting model, it is a node that really carries an outgoing waste
   * port. That is what lets the zone be checked at all — it owns no geometry, so
   * it cannot quietly disagree with the room it covers or the pipe it falls to.
   * What it adds is the four obligations neither record states alone: cover the
   * declared enclosing boundaries, declare each handover to a drier region, state
   * positive slope, and cite something that declares waste discharge.
   *
   * The lowering is the other half. Rather than inventing a weaker account of
   * moving water inside the building record, the zone's supply ports become an
   * independent shallow-water domain's declared sources and its gullies become
   * that domain's declared drains, at the lattice cells they stand over. A floor
   * gully's sill is the bed of its own cell, which is what a floor gully is.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Calls wet-zone admission and drainage lowering. Located identity, reference, coverage and drain findings exercise admission, including one finding per negative scalar in dry and wet grades. Emitted sources and drains expose hydraulic projection.
   * @evidence contracts/development/testing.md#independent-expectations Authored room boundaries and grade order define diagnostic paths/counts; floor(x), floor(z) give valve (3,1), basin (1,1), gully (2,3), authored rates .0002/.0006 and bed .125 provide numerical expectations through nclose. Success allows warnings, grade comparison checks ids only, and lattice preservation checks only the original weak grid-identity-or-four-columns condition.
   *
   * Scenarios:
   *
   * 1. The fixture's wet room and damp plant room validate successfully together.
   * 2. Identity and scalar checks refuse duplicate zones and negative values.
   *    Each negative scalar has one finding in a dry or tanked zone. One space
   *    carries at most one zone.
   * 3. A zone on a space that does not resolve stops there rather than reporting
   *    every obligation it could not evaluate.
   * 4. Unknown, duplicate and foreign membrane citations are refused, as is a
   *    threshold outside the zone's own space.
   * 5. A tanked zone must cover every boundary of its space; the uncovered one is
   *    named.
   * 6. Every handover to a drier region must be declared; two regions of the same
   *    grade need no threshold, which a zone lowered to `dry` proves.
   * 7. The grades are ordered rather than merely tanked-or-not: an `immersed` basin
   *    takes the same obligations a `wet` room does, and still hands over to a
   *    `wet` neighbour — the pair a binary reading would call equal — while the
   *    drier side of that same boundary owes no threshold toward the wetter side.
   * 8. A tanked zone must declare positive slope and at least one drain.
   * 9. A drain must resolve, stand in the zone's space, and carry an outgoing waste
   *    port; a duplicate is refused.
   * 10. The lowering composes into a valid fluid domain: authored inflows first, then
   *     one source per supply port in the room and one drain per gully, at the
   *     cells they stand over, with the gully's own bed as its sill. The grade is
   *     a waterproofing statement and not a hydraulic one, so an `immersed` basin
   *     lowers to the same ordered source/drain ids as the `wet` room.
   * 11. It refuses rather than repairs: an unknown zone, an unknown drain node, a
   *     node off the lattice on either side, and a derived
   *     id that would shadow an authored source or drain.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Membrane, threshold and drain obligations depend on grade. Negative and nonfinite scalars exercise distinct format findings. Fluid source and gully placement check cell mapping, order, copied flow and bad references.
   */
  test("A wet room is a claim about where the water goes, and the claim is checked against the two records that already know: the architecture and the network", (): void => {
    const clean: IAutoMovieServiceNetwork = serviceNetwork();

    assert.deepEqual(refuse().success, true, "the fixture's zones validate clean");

    const identity: IAutoMovieValidation = refuse({
      ...clean,
      zones: [
        ...clean.zones,
        {
          ...clean.zones[0]!,
          space: "hall",
          upturn: -1,
        },
        {
          ...clean.zones[0]!,
          id: "cellar-zone",
          space: "hall",
          grade: "damp",
          membrane: [],
          thresholds: [],
          drains: [],
          slope: -1,
        },
      ],
    });
    assert.deepEqual(namedFacts([
        ["duplicate", () => hasViolation(identity, "type", "$input.zones[2].id")],
        [
          "negativeUpturn",
          () => hasViolation(identity, "range", "$input.zones[2].upturn"),
        ],
        [
          "negativeSlope",
          () => hasViolation(identity, "range", "$input.zones[3].slope"),
        ],
        [
          "oneZonePerSpace",
          () =>
            identity.success === false &&
            identity.violations.some(
              (item: IAutoMovieConstraintViolation): boolean =>
                item.path === "$input.zones[3].space" &&
                item.expected.includes('already carries wet zone "bath-zone"'),
            ),
        ],
      ]), {
        duplicate: true,
        negativeUpturn: true,
        negativeSlope: true,
        oneZonePerSpace: true,
      }, "identity and the two ratios are each checked");
    for (const grade of ["dry", "wet"] as const)
      for (const scalar of [-1]) {
        const invalid: IAutoMovieValidation = refuse(
          withZone(
            clean,
            "bath-zone",
            (zone: IAutoMovieWetZone): IAutoMovieWetZone => ({
              ...zone,
              grade,
              upturn: scalar,
              slope: scalar,
            }),
          ),
        );
        const at: string[] =
          invalid.success === true
            ? []
            : invalid.violations
                .filter(
                  (item: IAutoMovieConstraintViolation): boolean =>
                    item.kind === "range" &&
                    (item.path === "$input.zones[0].upturn" ||
                      item.path === "$input.zones[0].slope"),
                )
                .map((item: IAutoMovieConstraintViolation): string => item.path);
        assert.deepEqual(at, ["$input.zones[0].upturn", "$input.zones[0].slope"], `${grade} zone locates each malformed scalar once at ${scalar}`);
      }

    const nowhere: IAutoMovieValidation = refuse(
      withZone(
        clean,
        "bath-zone",
        (zone: IAutoMovieWetZone): IAutoMovieWetZone => ({
          ...zone,
          space: "attic",
        }),
      ),
    );
    assert.deepEqual(namedFacts([
        ["space", () => hasViolation(nowhere, "type", "$input.zones[0].space")],
        ["alone", () => violationCount(nowhere) === 1],
      ]), { space: true, alone: true }, "a zone on a space that does not resolve stops there");

    const citations: IAutoMovieValidation = refuse(
      withZone(
        clean,
        "bath-zone",
        (zone: IAutoMovieWetZone): IAutoMovieWetZone => ({
          ...zone,
          membrane: [
            "ghost",
            "bath-hall",
            "bath-hall",
            "bath-shell",
            "hall-plant",
          ],
          thresholds: ["bath-hall", "plant-shell"],
        }),
      ),
    );
    assert.deepEqual(namedFacts([
        [
          "unknown",
          () => hasViolation(citations, "type", "$input.zones[0].membrane[0]"),
        ],
        [
          "repeated",
          () => hasViolation(citations, "type", "$input.zones[0].membrane[2]"),
        ],
        [
          "foreign",
          () => hasViolation(citations, "type", "$input.zones[0].membrane[4]"),
        ],
        [
          "thresholdForeign",
          () => hasViolation(citations, "type", "$input.zones[0].thresholds[1]"),
        ],
      ]), {
        unknown: true,
        repeated: true,
        foreign: true,
        thresholdForeign: true,
      }, "membrane and threshold citations must resolve, not repeat, and bound the space");

    const uncovered: IAutoMovieValidation = refuse(
      withZone(
        clean,
        "bath-zone",
        (zone: IAutoMovieWetZone): IAutoMovieWetZone => ({
          ...zone,
          membrane: ["bath-hall"],
        }),
      ),
    );
    const unbridged: IAutoMovieValidation = refuse(
      withZone(
        clean,
        "bath-zone",
        (zone: IAutoMovieWetZone): IAutoMovieWetZone => ({
          ...zone,
          thresholds: [],
        }),
      ),
    );
    const evenGrade: IAutoMovieValidation = refuse(
      withZone(
        clean,
        "plant-zone",
        (zone: IAutoMovieWetZone): IAutoMovieWetZone => ({
          ...zone,
          grade: "dry",
          thresholds: [],
        }),
      ),
    );
    assert.deepEqual(namedFacts([
        [
          "uncovered",
          () =>
            hasViolation(uncovered, "coverage", "$input.zones[0].membrane") &&
            uncovered.success === false &&
            uncovered.violations.some(
              (item: IAutoMovieConstraintViolation): boolean =>
                item.expected.includes('"bath-shell" is uncovered'),
            ),
        ],
        ["uncoveredAlone", () => violationCount(uncovered) === 1],
        [
          "unbridged",
          () =>
            hasViolation(unbridged, "coverage", "$input.zones[0].thresholds") &&
            violationCount(unbridged) === 1,
        ],
        ["evenGrade", () => evenGrade.success === true],
      ]), {
        uncovered: true,
        uncoveredAlone: true,
        unbridged: true,
        evenGrade: true,
      }, "a tanked room is covered everywhere and declares every handover");

    const basin: IAutoMovieServiceNetwork = withZone(
      clean,
      "bath-zone",
      (zone: IAutoMovieWetZone): IAutoMovieWetZone => ({
        ...zone,
        grade: "immersed",
      }),
    );
    const tiered: IAutoMovieValidation = refuse({
      ...clean,
      zones: [
        { ...basin.zones[0]!, thresholds: [] },
        wetZone({
          id: "hall-zone",
          space: "hall",
          grade: "wet",
          membrane: ["bath-hall", "hall-plant"],
          upturn: 0.1,
          slope: 0.01,
          thresholds: ["hall-plant"],
        }),
        clean.zones[1]!,
      ],
    });
    assert.deepEqual(namedFacts([
        ["immersedTakesTheSameObligations", () => refuse(basin).success === true],
        [
          "immersedHandsOverToWet",
          () =>
            tiered.success === false &&
            tiered.violations.some(
              (item: IAutoMovieConstraintViolation): boolean =>
                item.path === "$input.zones[0].thresholds" &&
                item.expected.includes(
                  'boundary "bath-hall" hands a "immersed" zone over to drier space "hall"',
                ),
            ),
        ],
        [
          "theWetterSideOwesNothingThere",
          () =>
            tiered.success === false &&
            tiered.violations.every(
              (item: IAutoMovieConstraintViolation): boolean =>
                item.path !== "$input.zones[1].thresholds",
            ),
        ],
        [
          "andTheHallStillOwesItsOwnDrain",
          () => hasViolation(tiered, "coverage", "$input.zones[1].drains"),
        ],
        ["exactly", () => violationCount(tiered) === 2],
      ]), {
        immersedTakesTheSameObligations: true,
        immersedHandsOverToWet: true,
        theWetterSideOwesNothingThere: true,
        andTheHallStillOwesItsOwnDrain: true,
        exactly: true,
      }, "the grades are an order, not a pair of buckets");

    const flat: IAutoMovieValidation = refuse(
      withZone(
        clean,
        "bath-zone",
        (zone: IAutoMovieWetZone): IAutoMovieWetZone => ({
          ...zone,
          slope: 0,
          drains: [],
        }),
      ),
    );
    assert.deepEqual(namedFacts([
        [
          "drains",
          () => hasViolation(flat, "coverage", "$input.zones[0].drains"),
        ],
        ["slope", () => hasViolation(flat, "range", "$input.zones[0].slope")],
        ["exactly", () => violationCount(flat) === 2],
      ]), { drains: true, slope: true, exactly: true }, "a tanked room must fall, and must fall to something");

    const drains: IAutoMovieValidation = refuse(
      withZone(
        clean,
        "bath-zone",
        (zone: IAutoMovieWetZone): IAutoMovieWetZone => ({
          ...zone,
          drains: [
            "ghost",
            "hall-diffuser",
            "bath-valve",
            "floor-gully",
            "floor-gully",
          ],
        }),
      ),
    );
    assert.deepEqual(namedFacts([
        [
          "unknown",
          () => hasViolation(drains, "type", "$input.zones[0].drains[0]"),
        ],
        [
          "elsewhere",
          () =>
            drains.success === false &&
            drains.violations.some(
              (item: IAutoMovieConstraintViolation): boolean =>
                item.path === "$input.zones[0].drains[1]" &&
                item.expected.includes('stands in space "hall"'),
            ),
        ],
        [
          "noWastePort",
          () =>
            drains.success === false &&
            drains.violations.some(
              (item: IAutoMovieConstraintViolation): boolean =>
                item.path === "$input.zones[0].drains[2]" &&
                item.expected.includes("carries no outgoing waste-water port"),
            ),
        ],
        [
          "repeated",
          () => hasViolation(drains, "type", "$input.zones[0].drains[4]"),
        ],
      ]), { unknown: true, elsewhere: true, noWastePort: true, repeated: true }, "a drain must exist, stand in the room, and really discharge");
    assertWetZoneDrainageLowering(clean, basin, bathFloor, refuse);
  });
});
