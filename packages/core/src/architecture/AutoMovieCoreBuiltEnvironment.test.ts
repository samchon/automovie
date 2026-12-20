import assert from "node:assert/strict";
import { throwsError, vclose } from "@automovie/config";
import { IAutoMovieBuiltEnvironment, type IAutoMovieBuiltOpening, type IAutoMovieBuiltSpace, type IAutoMovieSpaceObservationStation, type IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { canonicalLFootprintBuilding } from "../internal/test/architecture/canonicalLFootprintBuilding";
import { canonicalBoxCell } from "../internal/test/engine/canonicalBoxCell";
import { canonicalOriginTransform } from "../internal/test/engine/canonicalOriginTransform";
import { canonicalRectangularBuilding } from "../internal/test/engine/canonicalRectangularBuilding";
import { ENVELOPE_FIXTURE_FACE_ROTATION } from "../internal/test/engine/ENVELOPE_FIXTURE_FACE_ROTATION";
import { builtSpaceContainsPoint } from "../internal/built-space-volume/builtSpaceContainsPoint";
import { AutoMovieCoreBuiltEnvironment } from "./AutoMovieCoreBuiltEnvironment";

describe("AutoMovieCoreBuiltEnvironment station placement", (): void => {
  /** One located separation on the north side of the four-by-six hall. */
  function locatedWall(): IAutoMovieBuiltEnvironment["boundaries"][number] {
    return {
      id: "located",
      kind: "wall",
      spaces: ["hall"],
      elements: [],
      face: {
        origin: { x: 0, y: 0, z: 6 },
        rotation: ENVELOPE_FIXTURE_FACE_ROTATION.keepZ,
        outline: [
          { x: 0, y: 0 },
          { x: 4, y: 0 },
          { x: 4, y: 3 },
          { x: 0, y: 3 },
        ],
        thickness: 0.2,
      },
    };
  }

  /** How many stations came back and how many of them found a place to stand. */
  function unplaced(stations: ReadonlyArray<{ pose: unknown }>): {
    count: number;
    placed: number;
  } {
    return {
      count: stations.length,
      placed: stations.filter(
        (station: { pose: unknown }): boolean => station.pose !== null,
      ).length,
    };
  }

  /** One building unit wrapped around one hand-written logical space. */
  function room(
    space: IAutoMovieBuiltSpace,
    openings: IAutoMovieBuiltOpening[] = [],
    boundaries: IAutoMovieBuiltEnvironment["boundaries"] = [],
  ): IAutoMovieBuiltEnvironment {
    return {
      version: 1,
      id: "placement",
      units: "meter",
      buildings: [{ id: "house", element: "house-root", space: space.id }],
      models: [],
      modelReferences: [],
      elements: [
        {
          id: "house-root",
          kind: "building",
          parent: null,
          transform: canonicalOriginTransform(),
          model: null,
          space: space.id,
        },
      ],
      spaces: [space],
      boundaries,
      openings,
      connectors: [],
      surfaces: [],
      walkable: [],
    };
  }

  /**
   * The tetrahedron on the origin and the three unit axes.
   *
   * Its bounding box is the unit cube, whose centre sums to `1.5` against a
   * closing plane at `1`, so the box centre is outside the solid.
   */
  function tetrahedron(): IAutoMovieBuiltSpace {
    return {
      id: "hall",
      kind: "room",
      parent: null,
      cells: [],
      shell: {
        vertices: [
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: 0, y: 0, z: 1 },
        ],
        // Every face wound counter-clockwise seen from outside the solid.
        triangles: [0, 2, 1, 0, 3, 2, 0, 1, 3, 1, 2, 3],
      },
    };
  }

  /**
   * A room whose section narrows toward its floor, cut by `x <= y`.
   *
   * Its box centre lies exactly on that cut and is inside; the reading height one
   * point six metres up is not, so the anchor stays the centre.
   */
  function wedge(): IAutoMovieBuiltSpace {
    return {
      id: "hall",
      kind: "room",
      parent: null,
      cells: [
        {
          id: "wedge-cell",
          planes: [
            ...canonicalBoxCell("box", { x: 0, y: 0, z: 0 }, { x: 4, y: 4, z: 2 }).planes,
            { normal: { x: 1, y: -1, z: 0 }, offset: 0 },
          ],
        },
      ],
    };
  }

  /**
   * An L whose bounding-box centre falls in its own notch.
   *
   * The long arm runs four metres in x and one in z; the short arm one metre in x
   * and three more in z. The box centre at `(2, ·, 2)` is in neither.
   */
  function notched(): IAutoMovieBuiltSpace {
    return {
      id: "hall",
      kind: "room",
      parent: null,
      cells: [
        // A half-space five metres under the floor closes no volume and holds no
        // point of the room, so the anchor walk must pass over it to reach the arm.
        { id: "below", planes: [{ normal: { x: 0, y: 1, z: 0 }, offset: -5 }] },
        canonicalBoxCell("long", { x: 0, y: 0, z: 0 }, { x: 4, y: 3, z: 1 }),
        canonicalBoxCell("short", { x: 0, y: 0, z: 1 }, { x: 1, y: 3, z: 4 }),
      ],
    };
  }

  /** A stated volume that is one point, closed by six planes through the origin. */
  function pointVolume(): IAutoMovieBuiltSpace {
    return {
      id: "hall",
      kind: "room",
      parent: null,
      cells: [canonicalBoxCell("point", { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 })],
    };
  }

  /**
   * A room whose two openings are each unreachable for a different reason.
   *
   * `gap` is declared on a separation that states no face, so nothing says where
   * its mouth is. `distant-gap` has a face fifty metres east of the room, so its
   * mouth is real and every step of the ladder toward the room's centre is still
   * outside the room.
   */
  function withFacelessOpening(): IAutoMovieBuiltEnvironment {
    return room(
      {
        id: "hall",
        kind: "room",
        parent: null,
        cells: [canonicalBoxCell("hall-cell", { x: 0, y: 0, z: 0 }, { x: 4, y: 3, z: 6 })],
      },
      [
        { id: "gap", kind: "passage", boundary: "logical", fill: null },
        { id: "distant-gap", kind: "passage", boundary: "distant", fill: null },
      ],
      [
        { id: "logical", kind: "threshold", spaces: ["hall"], elements: [] },
        locatedWall(),
        {
          id: "distant",
          kind: "wall",
          spaces: ["hall"],
          elements: [],
          face: {
            origin: { x: 50, y: 0, z: 0 },
            rotation: ENVELOPE_FIXTURE_FACE_ROTATION.keepZ,
            outline: [
              { x: 0, y: 0 },
              { x: 4, y: 0 },
              { x: 4, y: 3 },
              { x: 0, y: 3 },
            ],
            thickness: 0.2,
          },
        },
      ],
    );
  }

  /**
   * Where an interior station stands is settled against the room, not assumed.
   *
   * Extent centres, reading-height positions and corners can lie outside non-box
   * spaces. These cases distinguish a missing extent, a shell whose centre is
   * outside, a height fallback and a convex-cell anchor fallback.
   *
   * Stations that cannot acquire a valid eye/target retain identity with a null
   * pose. The point volume holds no eye 0.25 m inside itself; faceless and
   * distant thresholds retain membership without a pose.
   *
   * Scenarios:
   *
   * 1. A space whose cells close no volume keeps eight interior stations and one
   *    threshold, placing none because there is no extent to lay them out in.
   * 2. A shelled space whose bounding-box centre falls outside its own solid places
   *    none either, since a shell carries no cell to take a point from.
   * 3. A space narrowing toward its floor keeps the box centre (2, 2, 1) as the
   *    anchor its corners aim at when the reading height would leave it. That
   *    centre lies on the `x <= y` cut, so the centre stations have no pose, and
   *    the `-x -z` corner walks (2t, t) at y = 2 until it is 0.25 m from the z =
   *    0 wall, standing at (0.5, 2, 0.25).
   * 4. A space with two bounded cells after an unbounded cell takes its anchor from
   *    the first bounded cell when the box centre falls in its notch, and the
   *    seam between the cells is no wall the anchor must keep clear of.
   * 5. A space whose stated volume is a single point places no station, because no
   *    point of it is 0.25 m from its own boundary.
   * 6. An opening on a separation carrying no face keeps its threshold station and
   *    reports no place to stand, and so does an opening whose face stands so far
   *    off the room that its walk reaches the room only past 0.8 of the way.
   * 7. An opening in a space with no extent at all keeps its threshold station
   *    without the opening ever being placed, because there is no anchor to walk
   *    toward.
   * 8. A 0.6 m wardrobe filling the hall's `-x -z` corner moves that corner's eye
   *    along its diagonal to (0.6, 1.5, 0.9), the nearest point exactly 0.3 m
   *    clear of it in plan, and leaves every other station where it was.
   * 9. A wardrobe filling a whole one-metre room leaves all eight stations with null
   *    poses.
   * 10. Without obstacles, with no obstacle, and with a low table under the eye
   *     height, every pose is identical.
   */
  test("where an interior station stands is settled against the room, not assumed", (): void => {
    assert.deepEqual(unplaced(
        AutoMovieCoreBuiltEnvironment.spaceObservationStations(
          room(
            {
              id: "hall",
              kind: "room",
              parent: null,
              cells: [
                {
                  id: "sky",
                  planes: [{ normal: { x: 0, y: 1, z: 0 }, offset: 3 }],
                },
              ],
            },
            [{ id: "gap", kind: "passage", boundary: "located", fill: null }],
            [locatedWall()],
          ),
          "hall",
        ),
      ), { count: 9, placed: 0 }, "a space that closes no volume keeps its stations and places none");

    assert.deepEqual(unplaced(
        AutoMovieCoreBuiltEnvironment.spaceObservationStations(
          room(tetrahedron()),
          "hall",
        ),
      ), { count: 8, placed: 0 }, "a shell whose box centre is outside itself places nothing");

    assert.deepEqual(namedFacts([
        [
          "a space narrowing toward its floor keeps its box centre",
          (): boolean => {
            const stations: IAutoMovieSpaceObservationStation[] =
              AutoMovieCoreBuiltEnvironment.spaceObservationStations(
                room(wedge()),
                "hall",
              );
            return (
              stations[0]!.pose === null &&
              vclose(stations[4]!.pose!.target, { x: 2, y: 2, z: 1 }) &&
              vclose(stations[4]!.pose!.position, { x: 0.5, y: 2, z: 0.25 })
            );
          },
        ],
        [
          "a space whose box centre is in its own notch uses its first cell",
          (): boolean =>
            vclose(
              AutoMovieCoreBuiltEnvironment.spaceObservationStations(
                room(notched()),
                "hall",
              )[0]!.pose!.position,
              { x: 2, y: 1.5, z: 0.5 },
            ),
        ],
      ]), {
        "a space narrowing toward its floor keeps its box centre": true,
        "a space whose box centre is in its own notch uses its first cell": true,
      }, "an anchor is taken from the room rather than from its box");

    const point: IAutoMovieSpaceObservationStation[] =
      AutoMovieCoreBuiltEnvironment.spaceObservationStations(
        room(pointVolume()),
        "hall",
      );
    assert.deepEqual([
        point.length,
        point.filter(
          (station: IAutoMovieSpaceObservationStation): boolean =>
            station.role === "center",
        ).length,
        point.filter(
          (station: IAutoMovieSpaceObservationStation): boolean =>
            station.role === "corner",
        ).length,
      ], [8, 4, 4], "a point volume retains four centres and four corners");

    assert.deepEqual(unplaced(point), { count: 8, placed: 0 }, "a point-sized volume has nowhere 0.25 m inside itself to stand");

    const faceless: IAutoMovieSpaceObservationStation[] =
      AutoMovieCoreBuiltEnvironment.spaceObservationStations(
        withFacelessOpening(),
        "hall",
      );

    assert.deepEqual(faceless
        .filter(
          (station: IAutoMovieSpaceObservationStation): boolean =>
            station.role === "threshold",
        )
        .map(
          (
            station: IAutoMovieSpaceObservationStation,
          ): (
            | string
            | {
                position: IAutoMovieVector3;
                direction: IAutoMovieVector3;
                target: IAutoMovieVector3;
              }
            | null
          )[] => [station.id, station.pose],
        ), [
        ["threshold-distant-gap", null],
        ["threshold-gap", null],
      ], "an unreachable opening keeps its threshold station, unplaced");

    // The four-by-six hall reads at 1.5 m, half its height, so its anchor is
    // (2, 1.5, 3) and its -x -z corner eye walks (2t, 3t) from (0, 1.5, 0)
    // toward it. The 0.6 m wardrobe's rounded expansion by 0.3 m holds that walk
    // until z = 0.9, where x = 0.6 and t = 0.3: the eye is then 0.3 m past its
    // z = 0.6 face and 0.6 m from either wall.
    const hall: IAutoMovieBuiltEnvironment = room({
      id: "hall",
      kind: "room",
      parent: null,
      cells: [canonicalBoxCell("hall-cell", { x: 0, y: 0, z: 0 }, { x: 4, y: 3, z: 6 })],
    });
    const bare: IAutoMovieSpaceObservationStation[] =
      AutoMovieCoreBuiltEnvironment.spaceObservationStations(hall, "hall");
    const cornered: IAutoMovieSpaceObservationStation[] =
      AutoMovieCoreBuiltEnvironment.spaceObservationStations(hall, "hall", {
        obstacles: [{ min: { x: 0, y: 0, z: 0 }, max: { x: 0.6, y: 2, z: 0.6 } }],
      });
    assert.deepEqual(namedFacts([
        [
          "the corner's eye stands exactly 0.3 m past the wardrobe",
          (): boolean =>
            vclose(
              cornered[4]!.pose!.position,
              { x: 0.6, y: 1.5, z: 0.9 },
              1e-9,
            ) && vclose(cornered[4]!.pose!.target, { x: 2, y: 1.5, z: 3 }),
        ],
        [
          "every other station keeps its pose",
          (): boolean =>
            cornered.length === bare.length &&
            cornered.every(
              (
                station: IAutoMovieSpaceObservationStation,
                index: number,
              ): boolean =>
                index === 4 ||
                JSON.stringify(station) === JSON.stringify(bare[index]),
            ),
        ],
      ]), {
        "the corner's eye stands exactly 0.3 m past the wardrobe": true,
        "every other station keeps its pose": true,
      }, "a corner wardrobe moves only its corner's eye, to the nearest clear point");

    assert.deepEqual(unplaced(
        AutoMovieCoreBuiltEnvironment.spaceObservationStations(
          room({
            id: "hall",
            kind: "room",
            parent: null,
            cells: [
              canonicalBoxCell("hall-cell", { x: 0, y: 0, z: 0 }, { x: 1, y: 3, z: 1 }),
            ],
          }),
          "hall",
          {
            obstacles: [
              { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 2.2, z: 1 } },
            ],
          },
        ),
      ), { count: 8, placed: 0 }, "a wardrobe filling a small room leaves every station unplaced");

    assert.deepEqual([
        AutoMovieCoreBuiltEnvironment.spaceObservationStations(hall, "hall", {
          obstacles: [],
        }),
        AutoMovieCoreBuiltEnvironment.spaceObservationStations(hall, "hall", {
          obstacles: [
            { min: { x: 0, y: 0, z: 0 }, max: { x: 4, y: 0.75, z: 6 } },
          ],
        }),
      ].map((stations: IAutoMovieSpaceObservationStation[]): string =>
        JSON.stringify(stations),
      ), [JSON.stringify(bare), JSON.stringify(bare)], "no obstacle, or one below the eye height, moves no eye");
  });
});

describe("AutoMovieCoreBuiltEnvironment.spaceObservationStations", (): void => {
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
    const record: IAutoMovieBuiltEnvironment = canonicalRectangularBuilding();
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
    const record: IAutoMovieBuiltEnvironment = canonicalRectangularBuilding();
    return {
      ...record,
      spaces: [
        ...record.spaces,
        { id: "west-wing", kind: "zone", parent: "hall", cells: [] },
      ],
    };
  }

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
   */
  test("derive the ordered interior-station population from a room's volume and openings", (): void => {
    const record: IAutoMovieBuiltEnvironment = canonicalRectangularBuilding();
    const hall: IAutoMovieBuiltSpace = record.spaces[0]!;
    const stations: IAutoMovieSpaceObservationStation[] =
      AutoMovieCoreBuiltEnvironment.spaceObservationStations(record, "hall");

    assert.deepEqual(stations.map(
        (station: IAutoMovieSpaceObservationStation): (string | null)[] => [
          station.id,
          station.role,
          station.opening,
        ],
      ), [
        ["center-x-minus", "center", null],
        ["center-x-plus", "center", null],
        ["center-z-minus", "center", null],
        ["center-z-plus", "center", null],
        ["corner-x-minus-z-minus", "corner", null],
        ["corner-x-minus-z-plus", "corner", null],
        ["corner-x-plus-z-minus", "corner", null],
        ["corner-x-plus-z-plus", "corner", null],
        ["threshold-door-main", "threshold", "door-main"],
      ], "the hall owes its nine interior stations in a fixed order");

    assert.deepEqual(placedAt(stations, [
        { x: 2, y: 1.5, z: 3 },
        { x: 2, y: 1.5, z: 3 },
        { x: 2, y: 1.5, z: 3 },
        { x: 2, y: 1.5, z: 3 },
        { x: 0.25, y: 1.5, z: 0.375 },
        { x: 0.25, y: 1.5, z: 5.625 },
        { x: 3.75, y: 1.5, z: 0.375 },
        { x: 3.75, y: 1.5, z: 5.625 },
        { x: 2, y: 1.5, z: 0.25 },
      ]), {
        "center-x-minus": true,
        "center-x-plus": true,
        "center-z-minus": true,
        "center-z-plus": true,
        "corner-x-minus-z-minus": true,
        "corner-x-minus-z-plus": true,
        "corner-x-plus-z-minus": true,
        "corner-x-plus-z-plus": true,
        "threshold-door-main": true,
      }, "every station stands at the metre it was derived to stand at");

    assert.deepEqual(stations.every(
        (station: IAutoMovieSpaceObservationStation): boolean =>
          station.pose !== null &&
          builtSpaceContainsPoint(
            hall,
            station.pose.position,
          ),
      ), true, "and every one of them stands inside the hall itself");

    assert.deepEqual(namedFacts([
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
      ]), {
        "the centre station aimed at decreasing x reaches past the west wall": true,
        "the centre station aimed at increasing z reaches past the north wall": true,
        "the south-west corner looks diagonally across the room": true,
        "and the doorway looks straight into it": true,
      }, "the centre looks out along the axes and everything else looks back at it");

    const sideStations: IAutoMovieSpaceObservationStation[] =
      AutoMovieCoreBuiltEnvironment.spaceObservationStations(
        withSideHatch(),
        "hall",
      );
    assert.deepEqual(sideStations.length, 10, "a second opening adds one station to the full population");
    assert.deepEqual(placedAt(
        sideStations.filter(
          (station: IAutoMovieSpaceObservationStation): boolean =>
            station.role === "threshold",
        ),
        [
          { x: 2, y: 1.5, z: 0.25 },
          { x: 3.75, y: 1.5, z: 3 },
        ],
      ), {
        "threshold-door-main": true,
        "threshold-hatch-east": true,
      }, "a second opening adds its own threshold, placed from its host face");

    const wing: IAutoMovieBuiltEnvironment = canonicalLFootprintBuilding();

    assert.deepEqual(placedAt(
        AutoMovieCoreBuiltEnvironment.spaceObservationStations(wing, "hall"),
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
      ), {
        "center-x-minus": true,
        "center-x-plus": true,
        "center-z-minus": true,
        "center-z-plus": true,
        "corner-x-minus-z-minus": true,
        "corner-x-minus-z-plus": true,
        "corner-x-plus-z-minus": true,
        "corner-x-plus-z-plus": true,
      }, "the notch corner keeps its identity and reports no place to stand");

    assert.deepEqual(namedFacts([
        [
          "a purely semantic container has no interior population",
          (): boolean =>
            AutoMovieCoreBuiltEnvironment.spaceObservationStations(
              withNamedWing(),
              "west-wing",
            ).length === 0,
        ],
        [
          "and a space the record does not hold is named in the refusal",
          (): boolean =>
            throwsError(
              (): IAutoMovieSpaceObservationStation[] =>
                AutoMovieCoreBuiltEnvironment.spaceObservationStations(
                  record,
                  "cellar",
                ),
              ["hall-house", "cellar"],
            ),
        ],
      ]), {
        "a purely semantic container has no interior population": true,
        "and a space the record does not hold is named in the refusal": true,
      }, "a space that bounds nothing owes nothing, and an absent one is refused");
  });
});
