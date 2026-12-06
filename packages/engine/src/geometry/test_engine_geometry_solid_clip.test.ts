import { AutoMovieEngineSolidClip } from "@automovie/engine";
import type {
  IAutoMovieResult,
  IAutoMovieSolidClip,
} from "@automovie/interface";
import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { ConstructionBlendFixture as Fixture } from "../../../../tooling/test-runner/src/support/engine/construction/ConstructionBlendFixture";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * `AutoMovieEngineSolidClip.rail` lists the host rail of a join and `trim` cuts
 * the host faces along it.
 *
 * Fixture (`ConstructionBlendFixture`, millimetres): a beam of radius 30 mm
 * (face 0) and a post of radius 15 mm (face 1) merged once with rails 6 mm
 * wide, 48 blend columns; the rail lies wholly on the beam, a hole.
 *
 * Scenarios:
 *
 * 1. `rail` returns 48 points, one per column, each on the beam alone (face 0), at
 *    the phases 2 pi k / 48.
 * 2. Each rail point lies on the beam and stands where the mesh vertex of that
 *    point stands: the beam surface read at its chart (station, phase) is the
 *    vertex's position, and its distance from the beam's axis is 30 mm.
 * 3. The first point is (21, 0, 30): 6 mm beyond the post's radius 15 along the
 *    beam, on its top line.
 * 4. With the blend face appended to the body, `trim` of that rail on the blend
 *    face succeeds (null) and cuts exactly one cycle of kind "hole" into the
 *    beam through the rail's 48 vertices in order, with 48 chart points and 48
 *    neighbours, and none into the post or the blend face.
 * 5. With the post standing on the junction of two beams continued end to end,
 *    rail returns 50 points: 48 columns and the two crossings from one beam to
 *    the other, at the phases pi / 2 and 3 pi / 2. Each crossing names both
 *    beams, and its two charts evaluate to one point on the junction (x = 0),
 *    30 mm from the axis; 24 points lie on the left beam alone.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names rail point placement, host-only hole trimming and crossing both continued beams.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes the blend body, obtains the rail, reads its host charts and trims through the returned rail vertices, including the two-beam fixture.
 * @evidence contracts/development/testing.md#independent-expectations The beam radius is 30 mm, and its first point is 15 + 6 mm along the beam. The junction adds two crossing phases beyond the original 48 columns.
 */
export function test_engine_geometry_solid_clip(): void {
  const fixture: Fixture.IFixture = Fixture.create();
  const readRail: IAutoMovieResult<IAutoMovieSolidClip.IRailPoint[]> =
    AutoMovieEngineSolidClip.rail(
      fixture.body,
      fixture.join,
      fixture.blend,
      fixture.index,
      fixture.count,
    );
  if (!readRail.success) throw new Error(`rail: ${readRail.reason}`);
  const rail: IAutoMovieSolidClip.IRailPoint[] = readRail.value;
  TestValidator.equals("points", rail.length, 48);
  rail.forEach((point: IAutoMovieSolidClip.IRailPoint, k: number): void => {
    TestValidator.equals(`faces ${k}`, point.faces, [0]);
    TestValidator.predicate(
      `phase ${k}`,
      nclose(point.phase, (2 * Math.PI * k) / 48, 1e-12),
    );
    const chart: [number, number] = point.chart.get(0)!;
    const at: number[] = fixture.body.faces[0]!.surface.jet(
      chart[0],
      chart[1],
    ).p;
    const vertex: number[] = fixture.body.mesh.positions.slice(
      3 * point.vertex,
      3 * point.vertex + 3,
    );
    TestValidator.equals(`vertex ${k}`, at, vertex);
    TestValidator.predicate(
      `on the beam ${k}`,
      nclose(Math.hypot(at[1]!, at[2]!), 30, 0.05),
    );
  });
  const first: number[] = fixture.body.faces[0]!.surface.jet(
    rail[0]!.chart.get(0)![0],
    rail[0]!.chart.get(0)![1],
  ).p;
  TestValidator.predicate("first x", nclose(first[0]!, 21, 1e-6));
  TestValidator.predicate("first y", nclose(first[1]!, 0, 1e-6));
  TestValidator.predicate("first z", nclose(first[2]!, 30, 1e-6));

  fixture.body.faces.push({
    surface: fixture.surface,
    stations: [0, fixture.blend.length],
    phases: Array.from(
      { length: fixture.count },
      (_: unknown, k: number): number => (2 * Math.PI * k) / fixture.count,
    ),
    cycles: [],
  });
  TestValidator.equals(
    "trim",
    AutoMovieEngineSolidClip.trim(
      fixture.body,
      rail,
      2,
      fixture.blend.host.kind,
    ).success,
    true,
  );
  TestValidator.equals("beam cycles", fixture.body.faces[0]!.cycles.length, 1);
  const cycle = fixture.body.faces[0]!.cycles[0]!;
  TestValidator.equals("kind", cycle.kind, "hole");
  TestValidator.equals(
    "vertices",
    cycle.vertices,
    rail.map((point: IAutoMovieSolidClip.IRailPoint): number => point.vertex),
  );
  TestValidator.equals("chart points", cycle.chart.length, 48);
  TestValidator.equals("neighbours", cycle.neighbours.length, 48);
  TestValidator.equals("post cycles", fixture.body.faces[1]!.cycles.length, 0);
  TestValidator.equals("blend cycles", fixture.body.faces[2]!.cycles.length, 0);
  // 5. A rail across two faces.
  const across: Fixture.IFixture = Fixture.create(true);
  const readCrossing: IAutoMovieResult<IAutoMovieSolidClip.IRailPoint[]> =
    AutoMovieEngineSolidClip.rail(
      across.body,
      across.join,
      across.blend,
      across.index,
      across.count,
    );
  if (!readCrossing.success)
    throw new Error(`rail across: ${readCrossing.reason}`);
  const crossing: IAutoMovieSolidClip.IRailPoint[] = readCrossing.value;
  TestValidator.equals("across points", crossing.length, 50);
  const forks: IAutoMovieSolidClip.IRailPoint[] = crossing.filter(
    (point: IAutoMovieSolidClip.IRailPoint): boolean =>
      point.faces.length === 2,
  );
  TestValidator.equals("two crossings", forks.length, 2);
  TestValidator.predicate(
    "first crossing phase",
    nclose(forks[0]!.phase, Math.PI / 2, 1e-9),
  );
  TestValidator.predicate(
    "second crossing phase",
    nclose(forks[1]!.phase, (3 * Math.PI) / 2, 1e-9),
  );
  for (const fork of forks) {
    const where: number[][] = [...fork.chart.entries()].map(
      ([face, chart]: [number, [number, number]]): number[] =>
        across.body.faces[face]!.surface.jet(chart[0], chart[1]).p,
    );
    TestValidator.equals(
      "both faces",
      [...fork.chart.keys()].sort(
        (left: number, right: number): number => left - right,
      ),
      [0, 1],
    );
    TestValidator.predicate(
      "same point from both faces",
      where[0]!.every((x: number, k: number): boolean =>
        nclose(x, where[1]![k]!, 1e-6),
      ),
    );
    TestValidator.predicate("on the junction", nclose(where[0]![0]!, 0, 1e-6));
    TestValidator.predicate(
      "on the beam",
      nclose(Math.hypot(where[0]![1]!, where[0]![2]!), 30, 0.05),
    );
  }
  TestValidator.equals(
    "left beam alone between the crossings",
    crossing.filter(
      (point: IAutoMovieSolidClip.IRailPoint): boolean =>
        point.faces.length === 1 && point.faces[0] === 0,
    ).length,
    24,
  );
  // 6. The trim of that rail across the two faces' shared ring.
  const ring = across.body.faces.map(
    (face: { cycles: { kind: string; vertices: number[] }[] }): number =>
      face.cycles[0]?.vertices.length ?? 0,
  );
  TestValidator.equals("shared ring before", ring, [64, 64, 0]);
  across.body.faces.push({
    surface: across.surface,
    stations: [0, across.blend.length],
    phases: Array.from(
      { length: across.count },
      (_: unknown, k: number): number => (2 * Math.PI * k) / across.count,
    ),
    cycles: [],
  });
  TestValidator.equals(
    "trim across",
    AutoMovieEngineSolidClip.trim(
      across.body,
      crossing,
      3,
      across.blend.host.kind,
    ).success,
    true,
  );
  const left = across.body.faces[0]!.cycles;
  const right = across.body.faces[1]!.cycles;
  TestValidator.equals("one cycle each", [left.length, right.length], [1, 1]);
  TestValidator.equals(
    "kinds",
    [left[0]!.kind, right[0]!.kind],
    ["end", "start"],
  );
  TestValidator.equals(
    "sizes",
    [
      left[0]!.vertices.length,
      left[0]!.chart.length,
      left[0]!.neighbours.length,
    ],
    [75, 75, 75],
  );
  TestValidator.equals(
    "right sizes",
    [
      right[0]!.vertices.length,
      right[0]!.chart.length,
      right[0]!.neighbours.length,
    ],
    [75, 75, 75],
  );
  function faces(
    cycle: { neighbours: { face: number }[] },
    face: number,
  ): number {
    return cycle.neighbours.filter(
      (neighbour: { face: number }): boolean => neighbour.face === face,
    ).length;
  }
  TestValidator.equals(
    "left neighbours",
    [faces(left[0]!, 1), faces(left[0]!, 3)],
    [50, 25],
  );
  TestValidator.equals(
    "right neighbours",
    [faces(right[0]!, 0), faces(right[0]!, 3)],
    [50, 25],
  );
  TestValidator.equals(
    "post and blend untouched",
    [across.body.faces[2]!.cycles.length, across.body.faces[3]!.cycles.length],
    [0, 0],
  );
  const shared: number[] = left[0]!.vertices.filter((vertex: number): boolean =>
    right[0]!.vertices.includes(vertex),
  );
  TestValidator.equals("shared vertices", shared.length, 51);
  for (const fork of forks)
    TestValidator.equals(
      `crossing ${fork.vertex} in both`,
      [
        left[0]!.vertices.includes(fork.vertex),
        right[0]!.vertices.includes(fork.vertex),
      ],
      [true, true],
    );
}
