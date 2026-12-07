import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type { IAutoMovieBuiltEnvironment, IAutoMovieBuiltSpace, IAutoMovieConstraintViolation, IAutoMovieServiceNetwork, IAutoMovieServicePenetration, IAutoMovieServiceSegment, IAutoMovieValidation } from "@automovie/interface";
import { describe, test } from "vitest";
import { hasViolation } from "../internal/test/archetypes/hasViolation";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { validationHasWarning } from "../internal/test/archetypes/validationHasWarning";
import { validationHasWarningCount } from "../internal/test/archetypes/validationHasWarningCount";
import { violationCount } from "../internal/test/archetypes/violationCount";
import { serviceEnvironment } from "../internal/test/engine/serviceFixturesInternal/serviceEnvironment";
import { serviceNetwork } from "../internal/test/engine/serviceFixturesInternal/serviceNetwork";
import { sleeve } from "../internal/test/engine/serviceFixturesInternal/sleeve";
import { withSegment } from "../internal/test/engine/serviceFixturesInternal/withSegment";
import { withSleeve } from "../internal/test/engine/serviceFixturesInternal/withSleeve";
import { AutoMovieEngineService } from "./AutoMovieEngineService";

const environment: IAutoMovieBuiltEnvironment = serviceEnvironment();

function refuse(
  network: IAutoMovieServiceNetwork = serviceNetwork(),
): IAutoMovieValidation {
  return AutoMovieEngineService.validateServiceNetwork({
    network,
    environment,
  });
}

/** The same building with every room reduced to a name and no volume. */
function semantic(): IAutoMovieBuiltEnvironment {
  const built: IAutoMovieBuiltEnvironment = serviceEnvironment();
  return {
    ...built,
    spaces: built.spaces.map(
      (space: IAutoMovieBuiltSpace): IAutoMovieBuiltSpace => ({
        ...space,
        cells: [],
      }),
    ),
  };
}

describe("AutoMovieEngineService penetration seals", (): void => {
  /**
   * A run that leaves the room it started in has been through a wall, and the
   * record has to say so.
   *
   * Crossing detection reads logical spaces separately from optional boundary
   * faces. Changed room membership between consecutive centre-line vertices
   * requires a sleeve on a boundary of one of those rooms. That membership
   * comparison uses declared space volumes and remains silent where none exist; a
   * purely semantic partition is a name on a plan, not a wall anybody drilled.
   * Vertex sampling does not independently detect crossings between
   * equal-membership endpoints.
   *
   * The sleeve then answers for itself. It must be wide enough for what passes
   * through it, it must sit on the run that claims it, it must belong to a
   * boundary that exists, and where it cites a declared opening that opening must
   * be cut through the same boundary. A sleeve through waterproofing must be made
   * good, which is the one place this file and the wet zones meet.
   *
   * Scenarios:
   *
   * 1. A run stripped of its sleeves is refused for the crossing it makes, and the
   *    now-unused sleeves are reported as unused rather than silently forgiven.
   * 2. An extra sleeve nobody runs through is advice, not a failure: validation
   *    succeeds carrying exactly one warning.
   * 3. A sleeve narrower than the run through it is refused with the measured
   *    overshoot; one wide enough is not.
   * 4. A sleeve that does not sit on the run citing it is refused.
   * 5. A run citing an unknown sleeve, and one citing the same sleeve twice, are
   *    each refused on the citation rather than on the sleeve.
   * 6. A sleeve on a boundary that does not resolve is refused, and its crossing is
   *    still covered by the run's other sleeve rather than double-reported.
   * 7. The opening seam holds in both directions: an unknown opening and an opening
   *    cut through a different boundary are refused, while the fixture's chase is
   *    accepted.
   * 8. A sleeve through a waterproofed boundary must be sealed; the same sleeve
   *    through an untanked boundary need not be, which the clean fixture already
   *    carries unsealed.
   * 9. Where no space declares a volume, no crossing can be read and none is
   *    invented.
   * 10. Now that a boundary can carry a face, a sleeve is held on it: off the
   *     separation's own thickness, wider than the face it pierces, or outside
   *     the void it claims to pass through, each refused. A boundary with no face
   *     and an opening with no profile are skipped rather than guessed at.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Validates actual crossing, sleeve citation, radius/route fit, opening/boundary and waterproof-seal decisions; reads exact authored finding paths, selected counts, warnings and metre overshoots to catch dropped or duplicate diagnoses.
   * @evidence contracts/development/testing.md#independent-expectations Authored references and tanking membership define citation/seal obligations, while 0.025-0.01 metre radius and 0.5-0.1 metre face-offset differences pin overshoots independently. Typed fixtures do not independently prove continuous crossing geometry, exact circular corner fit or built waterproof performance.
   * @evidence contracts/development/common.md#meaningful-documentation Exercises missing, unused, narrow and displaced sleeves, boundary and opening citations, and sealing through waterproofing. Checks declared face placement and the admission path when volume, face or profile data is absent.
   */
  test("A run that leaves the room it started in has been through a wall, and the record has to say so", (): void => {
    const clean: IAutoMovieServiceNetwork = serviceNetwork();

    const bare: IAutoMovieValidation = refuse(
      withSegment(
        clean,
        "cold-run",
        (run: IAutoMovieServiceSegment): IAutoMovieServiceSegment => ({
          ...run,
          penetrations: [],
        }),
      ),
    );
    assert.deepEqual(namedFacts([
        [
          "crossing",
          (): boolean =>
            hasViolation(bare, "type", "$input.segments[0].penetrations"),
        ],
        [
          "message",
          (): boolean =>
            bare.success === false &&
            bare.violations.some((item: IAutoMovieConstraintViolation): boolean =>
              item.expected.includes("crossing between logical spaces"),
            ),
        ],
        [
          "orphanedPlantSleeve",
          (): boolean => hasViolation(bare, "coverage", "$input.penetrations[0]"),
        ],
        [
          "orphanedBathSleeve",
          (): boolean => hasViolation(bare, "coverage", "$input.penetrations[1]"),
        ],
        ["exactly", (): boolean => violationCount(bare) === 3],
      ]), {
        crossing: true,
        message: true,
        orphanedPlantSleeve: true,
        orphanedBathSleeve: true,
        exactly: true,
      }, "a run that leaves its room without a sleeve is refused");

    const spare: IAutoMovieValidation =
      AutoMovieEngineService.validateServiceNetwork({
        network: {
          ...clean,
          penetrations: [
            ...clean.penetrations,
            sleeve({
              id: "spare",
              boundary: "hall-plant",
              position: { x: 7, y: 1, z: 2 },
            }),
          ],
        },
        environment,
      });
    assert.deepEqual(namedFacts([
        [
          "warned",
          (): boolean =>
            validationHasWarning(
              "spare sleeve",
              spare,
              "coverage",
              "$input.penetrations[13]",
            ),
        ],
        [
          "onlyWarning",
          (): boolean => validationHasWarningCount("spare sleeve", spare, 1),
        ],
      ]), { warned: true, onlyWarning: true }, "a sleeve nobody runs through is advice, not a failure");

    const tight: IAutoMovieValidation = refuse(
      withSleeve(
        clean,
        "cold-bath-hall",
        (entry: IAutoMovieServicePenetration): IAutoMovieServicePenetration => ({
          ...entry,
          radius: 0.01,
        }),
      ),
    );
    assert.deepEqual(namedFacts([
        [
          "refused",
          (): boolean =>
            hasViolation(tight, "range", "$input.segments[0].radius"),
        ],
        [
          "overshoot",
          (): boolean =>
            tight.success === false &&
            tight.violations.some(
              (item: IAutoMovieConstraintViolation): boolean =>
                nclose(item.overshoot ?? -1, 0.015, 1e-12),
            ),
        ],
        ["alone", (): boolean => violationCount(tight) === 1],
      ]), { refused: true, overshoot: true, alone: true }, "a run does not pass through a sleeve narrower than itself");

    const adrift: IAutoMovieValidation = refuse(
      withSleeve(
        clean,
        "cold-bath-hall",
        (entry: IAutoMovieServicePenetration): IAutoMovieServicePenetration => ({
          ...entry,
          position: { x: 4, y: 1, z: 1 },
        }),
      ),
    );
    const unknown: IAutoMovieValidation = refuse(
      withSegment(
        clean,
        "cold-run",
        (run: IAutoMovieServiceSegment): IAutoMovieServiceSegment => ({
          ...run,
          penetrations: ["ghost", "cold-plant-hall", "cold-bath-hall"],
        }),
      ),
    );
    const twice: IAutoMovieValidation = refuse(
      withSegment(
        clean,
        "cold-run",
        (run: IAutoMovieServiceSegment): IAutoMovieServiceSegment => ({
          ...run,
          penetrations: ["cold-plant-hall", "cold-plant-hall", "cold-bath-hall"],
        }),
      ),
    );
    assert.deepEqual(namedFacts([
        [
          "adrift",
          (): boolean =>
            hasViolation(adrift, "range", "$input.segments[0].penetrations[1]") &&
            violationCount(adrift) === 1,
        ],
        [
          "unknown",
          (): boolean =>
            hasViolation(unknown, "type", "$input.segments[0].penetrations[0]") &&
            violationCount(unknown) === 1,
        ],
        [
          "twice",
          (): boolean =>
            hasViolation(twice, "type", "$input.segments[0].penetrations[1]") &&
            violationCount(twice) === 1,
        ],
      ]), { adrift: true, unknown: true, twice: true }, "a citation is checked as a citation, not as the sleeve it names");

    const homeless: IAutoMovieValidation = refuse(
      withSleeve(
        clean,
        "cold-bath-hall",
        (entry: IAutoMovieServicePenetration): IAutoMovieServicePenetration => ({
          ...entry,
          boundary: "nowhere",
        }),
      ),
    );
    assert.deepEqual(namedFacts([
        [
          "refused",
          (): boolean =>
            hasViolation(homeless, "type", "$input.penetrations[1].boundary"),
        ],
        ["alone", (): boolean => violationCount(homeless) === 1],
      ]), { refused: true, alone: true }, "a sleeve on a boundary that does not exist is refused exactly once");

    const ghostOpening: IAutoMovieValidation = refuse(
      withSleeve(
        clean,
        "waste-bath-hall",
        (entry: IAutoMovieServicePenetration): IAutoMovieServicePenetration => ({
          ...entry,
          opening: "no-such-opening",
        }),
      ),
    );
    const wrongOpening: IAutoMovieValidation = refuse(
      withSleeve(
        clean,
        "waste-bath-hall",
        (entry: IAutoMovieServicePenetration): IAutoMovieServicePenetration => ({
          ...entry,
          opening: "plant-hatch",
        }),
      ),
    );
    assert.deepEqual(namedFacts([
        [
          "ghost",
          (): boolean =>
            hasViolation(
              ghostOpening,
              "type",
              "$input.penetrations[5].opening",
            ) && violationCount(ghostOpening) === 1,
        ],
        [
          "wrongBoundary",
          (): boolean =>
            hasViolation(
              wrongOpening,
              "type",
              "$input.penetrations[5].opening",
            ) && violationCount(wrongOpening) === 1,
        ],
      ]), { ghost: true, wrongBoundary: true }, "a sleeve may only cite an opening cut through its own boundary");

    const leaking: IAutoMovieValidation = refuse(
      withSleeve(
        clean,
        "cold-bath-hall",
        (entry: IAutoMovieServicePenetration): IAutoMovieServicePenetration => ({
          ...entry,
          sealed: false,
        }),
      ),
    );
    assert.deepEqual(namedFacts([
        [
          "refused",
          (): boolean =>
            hasViolation(leaking, "type", "$input.penetrations[1].sealed"),
        ],
        ["alone", (): boolean => violationCount(leaking) === 1],
        [
          "untankedBoundaryUnaffected",
          (): boolean =>
            clean.penetrations[12]!.sealed === false && refuse().success,
        ],
      ]), { refused: true, alone: true, untankedBoundaryUnaffected: true }, "waterproofing is only waterproof where the sleeves through it were made good");

    const offPlane: IAutoMovieValidation = refuse(
      withSleeve(
        clean,
        "cold-bath-hall",
        (entry: IAutoMovieServicePenetration): IAutoMovieServicePenetration => ({
          ...entry,
          position: { x: 4.5, y: 2.5, z: 1 },
        }),
      ),
    );
    const oversize: IAutoMovieValidation = refuse(
      withSleeve(
        clean,
        "cold-bath-hall",
        (entry: IAutoMovieServicePenetration): IAutoMovieServicePenetration => ({
          ...entry,
          radius: 3,
        }),
      ),
    );
    const offVoid: IAutoMovieValidation = refuse(
      withSleeve(
        clean,
        "waste-bath-hall",
        (entry: IAutoMovieServicePenetration): IAutoMovieServicePenetration => ({
          ...entry,
          position: { x: 4, y: 1.5, z: 1 },
        }),
      ),
    );
    const faceless: IAutoMovieValidation = refuse(
      withSleeve(
        clean,
        "cold-bath-hall",
        (entry: IAutoMovieServicePenetration): IAutoMovieServicePenetration => ({
          ...entry,
          boundary: "bath-shell",
        }),
      ),
    );
    const plainHatch: IAutoMovieValidation = refuse(
      withSleeve(
        clean,
        "air-hall-plant",
        (entry: IAutoMovieServicePenetration): IAutoMovieServicePenetration => ({
          ...entry,
          opening: "plant-hatch",
        }),
      ),
    );
    assert.deepEqual(namedFacts([
        [
          "offPlane",
          (): boolean =>
            hasViolation(offPlane, "range", "$input.penetrations[1].position") &&
            offPlane.success === false &&
            offPlane.violations.some(
              (item: IAutoMovieConstraintViolation): boolean =>
                nclose(item.overshoot ?? -1, 0.4, 1e-12),
            ) &&
            violationCount(offPlane) === 1,
        ],
        [
          "oversize",
          (): boolean =>
            hasViolation(oversize, "type", "$input.penetrations[1].position") &&
            violationCount(oversize) === 1,
        ],
        [
          "offVoid",
          (): boolean =>
            hasViolation(offVoid, "type", "$input.penetrations[5].opening"),
        ],
        [
          "offVoidLeftItsRunToo",
          (): boolean =>
            hasViolation(offVoid, "range", "$input.segments[5].penetrations[0]"),
        ],
        ["facelessBoundarySkipped", (): boolean => faceless.success === true],
        ["profilelessOpeningSkipped", (): boolean => plainHatch.success === true],
      ]), {
        offPlane: true,
        oversize: true,
        offVoid: true,
        offVoidLeftItsRunToo: true,
        facelessBoundarySkipped: true,
        profilelessOpeningSkipped: true,
      }, "a sleeve is held inside the face it pierces, and inside the void it cites");

    const nowhere: IAutoMovieValidation =
      AutoMovieEngineService.validateServiceNetwork({
        network: withSegment(
          clean,
          "cold-run",
          (run: IAutoMovieServiceSegment): IAutoMovieServiceSegment => ({
            ...run,
            penetrations: [],
          }),
        ),
        environment: semantic(),
      });
    assert.deepEqual(namedFacts([
        ["accepted", (): boolean => nowhere.success === true],
        [
          "warningCount",
          (): boolean =>
            // The `success` comparison is restated only to narrow the union
            // inside this closure.
            nowhere.success === true && (nowhere.warnings ?? []).length === 2,
        ],
      ]), { accepted: true, warningCount: true }, "where no room declares a volume, no crossing is invented");
  });
});
