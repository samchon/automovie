import { AutoMovieEngineBuiltEnvironment } from "@automovie/engine";
import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSpace,
  IAutoMovieSpaceObservationStation,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { canonicalLFootprintBuilding as lFootprintBuilding } from "../../../../tooling/test-runner/src/support/engine/canonicalLFootprintBuilding";
import { canonicalRectangularBuilding as rectangularBuilding } from "../../../../tooling/test-runner/src/support/engine/canonicalRectangularBuilding";
import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Derive the ordered interior-station population from a room's volume and
 * openings.
 *
 * The contract supplies four outward centre stations, four inward corner
 * stations and one threshold per opening. Extra openings add membership; an
 * unplaceable station remains in the population with a null pose.
 *
 * Literal box coordinates independently check eye/target placement. The
 * additional product containment call checks consistency with the shared volume
 * reader rather than serving as an independent oracle for that reader.
 *
 * Scenarios:
 *
 * 1. The rectangular hall owes exactly nine stations, in one deterministic order:
 *    four from its centre, four from its corners, one at its door.
 * 2. Every one of those positions equals the metres derived by hand from the
 *    room's own extent, and each is inside the room's own stated volume: a
 *    corner eye walks the diagonal from (0, 0) toward the centre (2, 3) until
 *    it is 0.25 m from both walls, which the x wall reaches last, at t = 0.125,
 *    so it stands at (0.25, 0.375); the door's eye walks from (2, 0) until it
 *    is 0.25 m from its own wall.
 * 3. Selected centre stations look along horizontal axes, and selected corner and
 *    threshold directions point back toward the centre.
 * 4. A second opening on the same room adds a tenth station, so the population
 *    follows the topology rather than a fixed count. An uncut opening is placed
 *    from its host face, since a passage with no void still has an arrival.
 * 5. The L-shaped wing owes eight stations and no threshold. Its box centre (2, 2)
 *    is the L's inner corner, on its boundary, so the centre stations have no
 *    pose rather than moving off it; the three outer corners stand 0.25 m from
 *    both walls; and the corner of its bounding box that falls in the notch is
 *    present with no pose, because its diagonal reaches the room only at that
 *    inner corner, past the 0.8 reach.
 * 6. A space that states no volume is a name rather than a room and owes nothing.
 * 7. A space the record does not hold is refused by name.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls actual station derivation and observes ordered identities, literal metre positions, outward/inward aim, added threshold membership, a retained unplaced notch corner, empty semantic population and unknown-space Error. It catches fixed counts, wrong role order and off-shape extent assumptions.
 * @evidence contracts/development/testing.md#independent-expectations A 4 by 3 by 6 metre box has midpoint (2, 1.5, 3); Pascal's 0.25 m wall clearance along the corner diagonal (2t, 3t) gives t = 0.125 and the corner (0.25, 0.375), along a door's normal gives 0.25 m, and normalized diagonal offsets give the expected aim. Authored opening ids and L-cell inequalities determine added membership and the absent notch pose. Product containment is only a consistency observation and rendered visibility is unobserved.
 * @evidence contracts/development/common.md#meaningful-documentation The rectangular hall pins ordered station positions and look directions. Another opening adds a threshold, the L-shaped wing has none, and unbounded names and unknown spaces have separate outcomes.
 */
export function test_architecture_space_stations(): void {
  const record: IAutoMovieBuiltEnvironment = rectangularBuilding();
  const hall: IAutoMovieBuiltSpace = record.spaces[0]!;
  const stations: IAutoMovieSpaceObservationStation[] =
    AutoMovieEngineBuiltEnvironment.spaceObservationStations(record, "hall");

  TestValidator.equals(
    "the hall owes its nine interior stations in a fixed order",
    stations.map(
      (station: IAutoMovieSpaceObservationStation): (string | null)[] => [
        station.id,
        station.role,
        station.opening,
      ],
    ),
    [
      ["center-x-minus", "center", null],
      ["center-x-plus", "center", null],
      ["center-z-minus", "center", null],
      ["center-z-plus", "center", null],
      ["corner-x-minus-z-minus", "corner", null],
      ["corner-x-minus-z-plus", "corner", null],
      ["corner-x-plus-z-minus", "corner", null],
      ["corner-x-plus-z-plus", "corner", null],
      ["threshold-door-main", "threshold", "door-main"],
    ],
  );

  TestValidator.equals(
    "every station stands at the metre it was derived to stand at",
    placedAt(stations, [
      { x: 2, y: 1.5, z: 3 },
      { x: 2, y: 1.5, z: 3 },
      { x: 2, y: 1.5, z: 3 },
      { x: 2, y: 1.5, z: 3 },
      { x: 0.25, y: 1.5, z: 0.375 },
      { x: 0.25, y: 1.5, z: 5.625 },
      { x: 3.75, y: 1.5, z: 0.375 },
      { x: 3.75, y: 1.5, z: 5.625 },
      { x: 2, y: 1.5, z: 0.25 },
    ]),
    {
      "center-x-minus": true,
      "center-x-plus": true,
      "center-z-minus": true,
      "center-z-plus": true,
      "corner-x-minus-z-minus": true,
      "corner-x-minus-z-plus": true,
      "corner-x-plus-z-minus": true,
      "corner-x-plus-z-plus": true,
      "threshold-door-main": true,
    },
  );

  TestValidator.equals(
    "and every one of them stands inside the hall itself",
    stations.every(
      (station: IAutoMovieSpaceObservationStation): boolean =>
        station.pose !== null &&
        AutoMovieEngineBuiltEnvironment.spaceContainsPoint(
          hall,
          station.pose.position,
        ),
    ),
    true,
  );

  TestValidator.equals(
    "the centre looks out along the axes and everything else looks back at it",
    namedFacts([
      [
        "the centre station aimed at decreasing x reaches past the west wall",
        (): boolean =>
          vclose(stations[0]!.pose!.direction, { x: -1, y: 0, z: 0 }) &&
          vclose(stations[0]!.pose!.target, { x: -4, y: 1.5, z: 3 }),
      ],
      [
        "the centre station aimed at increasing z reaches past the north wall",
        (): boolean =>
          vclose(stations[3]!.pose!.direction, { x: 0, y: 0, z: 1 }) &&
          vclose(stations[3]!.pose!.target, { x: 2, y: 1.5, z: 9 }),
      ],
      [
        "the south-west corner looks diagonally across the room",
        (): boolean =>
          vclose(stations[4]!.pose!.direction, {
            x: 2 / Math.hypot(2, 3),
            y: 0,
            z: 3 / Math.hypot(2, 3),
          }) && vclose(stations[4]!.pose!.target, { x: 2, y: 1.5, z: 3 }),
      ],
      [
        "and the doorway looks straight into it",
        (): boolean =>
          vclose(stations[8]!.pose!.direction, { x: 0, y: 0, z: 1 }),
      ],
    ]),
    {
      "the centre station aimed at decreasing x reaches past the west wall": true,
      "the centre station aimed at increasing z reaches past the north wall": true,
      "the south-west corner looks diagonally across the room": true,
      "and the doorway looks straight into it": true,
    },
  );

  const sideStations: IAutoMovieSpaceObservationStation[] =
    AutoMovieEngineBuiltEnvironment.spaceObservationStations(
      withSideHatch(),
      "hall",
    );
  TestValidator.equals(
    "a second opening adds one station to the full population",
    sideStations.length,
    10,
  );
  TestValidator.equals(
    "a second opening adds its own threshold, placed from its host face",
    placedAt(
      sideStations.filter(
        (station: IAutoMovieSpaceObservationStation): boolean =>
          station.role === "threshold",
      ),
      [
        { x: 2, y: 1.5, z: 0.25 },
        { x: 3.75, y: 1.5, z: 3 },
      ],
    ),
    {
      "threshold-door-main": true,
      "threshold-hatch-east": true,
    },
  );

  const wing: IAutoMovieBuiltEnvironment = lFootprintBuilding();

  TestValidator.equals(
    "the notch corner keeps its identity and reports no place to stand",
    placedAt(
      AutoMovieEngineBuiltEnvironment.spaceObservationStations(wing, "hall"),
      [
        null,
        null,
        null,
        null,
        { x: 0.25, y: 1.5, z: 0.25 },
        { x: 0.25, y: 1.5, z: 3.75 },
        { x: 3.75, y: 1.5, z: 0.25 },
        null,
      ],
    ),
    {
      "center-x-minus": true,
      "center-x-plus": true,
      "center-z-minus": true,
      "center-z-plus": true,
      "corner-x-minus-z-minus": true,
      "corner-x-minus-z-plus": true,
      "corner-x-plus-z-minus": true,
      "corner-x-plus-z-plus": true,
    },
  );

  TestValidator.equals(
    "a space that bounds nothing owes nothing, and an absent one is refused",
    namedFacts([
      [
        "a purely semantic container has no interior population",
        (): boolean =>
          AutoMovieEngineBuiltEnvironment.spaceObservationStations(
            withNamedWing(),
            "west-wing",
          ).length === 0,
      ],
      [
        "and a space the record does not hold is named in the refusal",
        (): boolean =>
          throwsError(
            (): IAutoMovieSpaceObservationStation[] =>
              AutoMovieEngineBuiltEnvironment.spaceObservationStations(
                record,
                "cellar",
              ),
            ["hall-house", "cellar"],
          ),
      ],
    ]),
    {
      "a purely semantic container has no interior population": true,
      "and a space the record does not hold is named in the refusal": true,
    },
  );
}

/**
 * Whether each station in order stands at its expected metre, by station id.
 *
 * Positions are building metres and use the shared vector comparison. Null
 * expects a station present with no pose; the owning entry separately requires
 * the full named population, so a missing station cannot pass by an empty
 * iteration.
 */
function placedAt(
  stations: ReadonlyArray<{
    id: string;
    pose: { position: IAutoMovieVector3 } | null;
  }>,
  expected: ReadonlyArray<IAutoMovieVector3 | null>,
): Record<string, boolean> {
  return namedFacts(
    stations.map(
      (
        station: { id: string; pose: { position: IAutoMovieVector3 } | null },
        index: number,
      ): readonly [string, () => boolean] =>
        [
          station.id,
          (): boolean => {
            const want: IAutoMovieVector3 | null = expected[index] ?? null;
            return (
              stations.length === expected.length &&
              (want === null
                ? station.pose === null
                : station.pose !== null && vclose(station.pose.position, want))
            );
          },
        ] as const,
    ),
  );
}

/** The hall with one uncut passage added through its east wall. */
function withSideHatch(): IAutoMovieBuiltEnvironment {
  const record: IAutoMovieBuiltEnvironment = rectangularBuilding();
  return {
    ...record,
    openings: [
      ...record.openings,
      {
        id: "hatch-east",
        kind: "passage",
        boundary: "wall-east",
        fill: null,
      },
    ],
  };
}

/** The hall with one child space that carries a name and no volume. */
function withNamedWing(): IAutoMovieBuiltEnvironment {
  const record: IAutoMovieBuiltEnvironment = rectangularBuilding();
  return {
    ...record,
    spaces: [
      ...record.spaces,
      { id: "west-wing", kind: "zone", parent: "hall", cells: [] },
    ],
  };
}
