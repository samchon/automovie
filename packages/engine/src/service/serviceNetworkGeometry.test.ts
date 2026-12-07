import assert from "node:assert/strict";
import { throwsError, vclose } from "@automovie/config";
import { IAutoMovieBuiltEnvironment, IAutoMovieConstraintViolation, IAutoMoviePropBox, IAutoMovieServiceNetwork, IAutoMovieServiceNode, IAutoMovieServicePenetration, IAutoMovieServicePort, IAutoMovieServiceSegment, IAutoMovieValidation, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
import { hasViolation } from "../internal/test/archetypes/hasViolation";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { violationCount } from "../internal/test/archetypes/violationCount";
import { segment } from "../internal/test/engine/serviceFixturesInternal/segment";
import { serviceEnvironment } from "../internal/test/engine/serviceFixturesInternal/serviceEnvironment";
import { serviceNetwork } from "../internal/test/engine/serviceFixturesInternal/serviceNetwork";
import { withNode } from "../internal/test/engine/serviceFixturesInternal/withNode";
import { withPort } from "../internal/test/engine/serviceFixturesInternal/withPort";
import { withSegment } from "../internal/test/engine/serviceFixturesInternal/withSegment";
import { withSleeve } from "../internal/test/engine/serviceFixturesInternal/withSleeve";
import { AutoMovieEngineService } from "./AutoMovieEngineService";

function box(
  min: [number, number, number],
  max: [number, number, number],
): IAutoMoviePropBox {
  return {
    min: { x: min[0], y: min[1], z: min[2] },
    max: { x: max[0], y: max[1], z: max[2] },
  };
}

describe("AutoMovieEngineService network geometry", (): void => {
  /**
   * Interference is decided span by span, and that decision is the whole reason a
   * run carries a radius.
   *
   * One box around a whole polyline is not a pipe. A run that drops out of a
   * fixture, turns along a floor and crosses a building would claim the entire
   * cuboid those three legs span, so every other discipline in the room would
   * report as clashing with it and the finding that mattered would be buried.
   * This case pins the per-leg volume by hand arithmetic, then proves the two
   * things built on it: that runs meeting at a fitting are exempt while runs
   * merely sharing a lane are not, and that a maintenance envelope is a volume a
   * run may not cross even when nothing is physically joined.
   *
   * Scenarios:
   *
   * 1. A straight run's overall bound is its extremes grown by its own radius, and a
   *    run with no route has no bound to give rather than a silent empty one.
   * 2. A three-point run yields two per-leg boxes, each the extremes of that leg
   *    alone; a one-point route yields none.
   * 3. A maintenance envelope is the node-local box offset by the node's own
   *    position, and a node that declares none has none.
   * 4. Obstruction is interior overlap: a box inside an envelope intrudes, a box
   *    meeting it exactly on a face does not, a box spanning two envelopes names
   *    both in declaration order, and a distant box names nothing.
   * 5. The clean fixture has no clash, and a run moved into another discipline's
   *    lane produces exactly one — reported once, from the earlier-declared run.
   * 6. Runs that meet at a shared fitting never clash even where their volumes
   *    plainly overlap, which is what keeps a tee's three legs quiet.
   * 7. A run crossing an equipment access volume it is not joined to is refused, and
   *    the run feeding that equipment is not.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Calls actual overall/span/access bounds, obstruction and clash queries, then validates authored lane and maintenance intrusions with exact source paths and single-defect counts.
   * @evidence contracts/development/testing.md#independent-expectations Literal route extrema plus radii0.025/0.02 and translated equipment corners supply bounds at 1e-12 tolerance; independent interior/face-contact boxes and authored source ids define obstruction/clash expectations.
   * @evidence contracts/development/common.md#meaningful-documentation Checks bounds from service runs and translated equipment boxes, then exercises interior overlap, touching faces, shared fittings and access clearance. Compares complete, empty and singleton route inputs.
   */
  test("interference is decided span by span, and that decision is the whole reason a run carries a radius", (): void => {
    const environment: IAutoMovieBuiltEnvironment = serviceEnvironment();
    const network: IAutoMovieServiceNetwork = serviceNetwork();
    const coldRun: IAutoMovieServiceSegment = network.segments[0]!;
    const coldBranch: IAutoMovieServiceSegment = network.segments[1]!;

    const overall: IAutoMoviePropBox =
      AutoMovieEngineService.serviceSegmentBounds(coldRun);
    assert.deepEqual(namedFacts([
        [
          "min",
          (): boolean =>
            vclose(overall.min, { x: 3.475, y: 2.475, z: 0.975 }, 1e-12),
        ],
        [
          "max",
          (): boolean =>
            vclose(overall.max, { x: 8.025, y: 2.525, z: 1.025 }, 1e-12),
        ],
      ]), { min: true, max: true }, "a run's overall bound is its extremes grown by its radius");
    assert.ok(throwsError(
        (): IAutoMoviePropBox =>
          AutoMovieEngineService.serviceSegmentBounds(
            segment({ id: "ghost", route: [] }),
          ),
        ['"ghost" has no route'],
      ), "a run with no route has no bound to give");

    const spans: IAutoMoviePropBox[] =
      AutoMovieEngineService.serviceSegmentSpanBounds(coldBranch);
    assert.deepEqual(namedFacts([
        ["legCount", (): boolean => spans.length === 2],
        [
          "firstMin",
          (): boolean =>
            vclose(spans[0]!.min, { x: 0.98, y: 2.48, z: 0.98 }, 1e-12),
        ],
        [
          "firstMax",
          (): boolean =>
            vclose(spans[0]!.max, { x: 3.52, y: 2.52, z: 1.02 }, 1e-12),
        ],
        [
          "secondMin",
          (): boolean =>
            vclose(spans[1]!.min, { x: 0.98, y: 0.88, z: 0.98 }, 1e-12),
        ],
        [
          "secondMax",
          (): boolean =>
            vclose(spans[1]!.max, { x: 1.02, y: 2.52, z: 1.02 }, 1e-12),
        ],
        [
          "singleVertexHasNoLeg",
          (): boolean =>
            AutoMovieEngineService.serviceSegmentSpanBounds(
              segment({ route: [{ x: 1, y: 2, z: 3 }] }),
            ).length === 0,
        ],
      ]), {
        legCount: true,
        firstMin: true,
        firstMax: true,
        secondMin: true,
        secondMax: true,
        singleVertexHasNoLeg: true,
      }, "each leg of a turning run carries its own volume");

    const ahu: IAutoMoviePropBox | null =
      AutoMovieEngineService.serviceMaintenanceBounds(network.nodes[5]!);
    assert.deepEqual(namedFacts([
        ["present", (): boolean => ahu !== null],
        [
          "min",
          (): boolean =>
            ahu !== null && vclose(ahu.min, { x: 7.5, y: 0.2, z: 4 }, 1e-12),
        ],
        [
          "max",
          (): boolean =>
            ahu !== null && vclose(ahu.max, { x: 8.5, y: 3, z: 5 }, 1e-12),
        ],
        [
          "absentWhereUnneeded",
          (): boolean =>
            AutoMovieEngineService.serviceMaintenanceBounds(network.nodes[9]!) ===
            null,
        ],
      ]), { present: true, min: true, max: true, absentWhereUnneeded: true }, "an access volume travels with the equipment that needs it");

    assert.deepEqual(namedFacts([
        [
          "inside",
          (): boolean =>
            AutoMovieEngineService.serviceEnvelopeObstructions({
              network,
              bounds: box([8, 1, 4.2], [8.2, 2, 4.4]),
            }).join() === "ahu",
        ],
        [
          "panel",
          (): boolean =>
            AutoMovieEngineService.serviceEnvelopeObstructions({
              network,
              bounds: box([8.2, 1, 2.5], [8.4, 2, 2.8]),
            }).join() === "panel",
        ],
        [
          "face",
          (): boolean =>
            AutoMovieEngineService.serviceEnvelopeObstructions({
              network,
              bounds: box([8.5, 1, 4.2], [9, 2, 4.4]),
            }).length === 0,
        ],
        [
          "both",
          (): boolean =>
            AutoMovieEngineService.serviceEnvelopeObstructions({
              network,
              bounds: box([8.2, 1, 2.5], [8.6, 2, 4.2]),
            }).join() === "panel,ahu",
        ],
        [
          "away",
          (): boolean =>
            AutoMovieEngineService.serviceEnvelopeObstructions({
              network,
              bounds: box([0, 0, 0], [0.5, 0.5, 0.5]),
            }).length === 0,
        ],
      ]), { inside: true, panel: true, face: true, both: true, away: true }, "obstruction is interior overlap, not contact");

    const lane: IAutoMovieVector3 = { x: 8, y: 2.5, z: 1 };
    const crossed: IAutoMovieServiceNetwork = withSleeve(
      withSleeve(
        withSegment(
          withPort(
            withPort(
              network,
              "hot-main-out",
              (port: IAutoMovieServicePort): IAutoMovieServicePort => ({
                ...port,
                position: lane,
              }),
            ),
            "basin-hot",
            (port: IAutoMovieServicePort): IAutoMovieServicePort => ({
              ...port,
              position: { x: 1, y: 0.9, z: 1 },
            }),
          ),
          "hot-run",
          (run: IAutoMovieServiceSegment): IAutoMovieServiceSegment => ({
            ...run,
            route: [
              { x: 8, y: 2.5, z: 1 },
              { x: 1, y: 2.5, z: 1 },
              { x: 1, y: 0.9, z: 1 },
            ],
          }),
        ),
        "hot-plant-hall",
        (sleeve: IAutoMovieServicePenetration): IAutoMovieServicePenetration => ({
          ...sleeve,
          position: { x: 7, y: 2.5, z: 1 },
        }),
      ),
      "hot-bath-hall",
      (sleeve: IAutoMovieServicePenetration): IAutoMovieServicePenetration => ({
        ...sleeve,
        position: { x: 4, y: 2.5, z: 1 },
      }),
    );
    const clashed: IAutoMovieValidation =
      AutoMovieEngineService.validateServiceNetwork({
        network: crossed,
        environment,
      });
    assert.deepEqual(namedFacts([
        [
          "clean",
          (): boolean =>
            AutoMovieEngineService.serviceSegmentClashes(network).length === 0,
        ],
        [
          "onePair",
          (): boolean =>
            AutoMovieEngineService.serviceSegmentClashes(crossed)
              .map(
                (
                  clash: ReturnType<
                    typeof AutoMovieEngineService.serviceSegmentClashes
                  >[number],
                ): string => `${clash.left}/${clash.right}`,
              )
              .join() === "cold-run/hot-run",
        ],
        [
          "reported",
          (): boolean =>
            hasViolation(clashed, "physics", "$input.segments[0].route"),
        ],
        ["onlyDefect", (): boolean => violationCount(clashed) === 1],
        [
          "degenerateRouteIgnored",
          (): boolean =>
            AutoMovieEngineService.serviceSegmentClashes({
              ...network,
              segments: [
                ...network.segments,
                segment({ id: "stub", route: [{ x: 1, y: 2.5, z: 1 }] }),
              ],
            }).length === 0,
        ],
      ]), {
        clean: true,
        onePair: true,
        reported: true,
        onlyDefect: true,
        degenerateRouteIgnored: true,
      }, "sharing a lane clashes, sharing a fitting does not");

    const blocked: IAutoMovieServiceNetwork = withNode(
      network,
      "ahu",
      (node: IAutoMovieServiceNode): IAutoMovieServiceNode => ({
        ...node,
        maintenance: {
          min: { x: -0.5, y: -2.5, z: -2 },
          max: { x: 0.5, y: 0.3, z: 0.5 },
        },
      }),
    );
    const obstruction: IAutoMovieValidation =
      AutoMovieEngineService.validateServiceNetwork({
        network: blocked,
        environment,
      });
    assert.deepEqual(namedFacts([
        [
          "reported",
          (): boolean =>
            hasViolation(obstruction, "physics", "$input.nodes[5].maintenance"),
        ],
        ["onlyDefect", (): boolean => violationCount(obstruction) === 1],
        [
          "ownFeedExempt",
          (): boolean =>
            obstruction.success === false &&
            obstruction.violations.every(
              (item: IAutoMovieConstraintViolation): boolean =>
                item.value !== "air-run",
            ),
        ],
      ]), { reported: true, onlyDefect: true, ownFeedExempt: true }, "a run crossing an access volume it does not feed is refused");
  });
});
