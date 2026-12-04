import {
  AutoMovieEngineXpbdArticulation,
  AutoMovieEngineXpbdSupportRows,
  type AutoMovieEngineXpbdBody,
  type AutoMovieEngineXpbdWorld,
} from "@automovie/engine";
import { assert } from "../../../../../test/src/support/unit";

export function test_engine_physics_solve_xpbd_support_cascade(): void {
  const failures: string[] = [];
  function near(a: number, b: number): boolean {
    return Math.abs(a - b) < 1e-6;
  }
  const counted = {} as AutoMovieEngineXpbdBody;
  const other = {} as AutoMovieEngineXpbdBody;
  const objective: AutoMovieEngineXpbdWorld.IObjective = {
    force: { x: 0.5, y: 0.02, z: 0.5 },
    yaw: { center: { x: 0, y: 1, z: 0 }, weight: 0.1 },
    pressure: {
      point: { x: 0, y: 0, z: 0 },
      weight: 15,
      bodies: [counted],
    },
  };
  function row(direction: {
    x: number;
    y: number;
    z: number;
  }): Pick<AutoMovieEngineXpbdArticulation.IRow, "direction"> {
    return {
      direction,
    };
  }

  // 1. The rows.
  const normal: number[] = AutoMovieEngineXpbdArticulation.objectiveRow(
    row({ x: 0, y: 1, z: 0 }),
    { x: 0.1, y: 0, z: 0.2 },
    counted,
    objective,
  );
  const expected: number[] = [0, 1, 0, 0, -0.2, 0.1];
  if (
    !normal.every((value: number, i: number): boolean =>
      near(value, expected[i]!),
    )
  )
    failures.push(`normal row ${JSON.stringify(normal)}`);
  const tangent: number[] = AutoMovieEngineXpbdArticulation.objectiveRow(
    row({ x: 1, y: 0, z: 0 }),
    { x: 0.1, y: 0, z: 0.2 },
    counted,
    objective,
  );
  const sideways: number[] = [1, 0, 0, 0.2, 0, 0];
  if (
    !tangent.every((value: number, i: number): boolean =>
      near(value, sideways[i]!),
    )
  )
    failures.push(`tangential row ${JSON.stringify(tangent)}`);
  const elsewhere: number[] = AutoMovieEngineXpbdArticulation.objectiveRow(
    row({ x: 0, y: 1, z: 0 }),
    { x: 0.1, y: 0, z: 0.2 },
    other,
    objective,
  );
  if (!near(elsewhere[4]!, 0) || !near(elsewhere[5]!, 0))
    failures.push(`a row on another body counts: ${JSON.stringify(elsewhere)}`);

  // 2. The realized split. Normal rows at each foot's point, asked for 10 N s
  // up with the centre of pressure at a point: the allocated impulses carry
  // the impulse whole and put their centre of pressure on the point, and,
  // the point's moment balance leaving freedom over more than two feet, the
  // least of them (the unknowns' regularization), n = A^T (A A^T)^-1 b over
  // the rows sum n = 10, sum n x = 10 cop_x, sum n z = 10 cop_z.
  // The unknowns' sqrt(eps) regularization weighs against the vertical row's
  // 0.02, so the split is met to a few micro newton seconds.
  function close(a: number, b: number): boolean {
    return Math.abs(a - b) < 1e-4;
  }
  function realize(
    name: string,
    feet: readonly { x: number; z: number }[],
    cop: { x: number; z: number },
    expected: readonly number[],
  ): void {
    const plain: AutoMovieEngineXpbdWorld.IObjective = {
      force: { x: 0.5, y: 0.02, z: 0.5 },
      pressure: { point: { x: cop.x, y: 0, z: cop.z }, weight: 15 },
    };
    const rows: AutoMovieEngineXpbdSupportRows.IRow[] = feet.map(
      (foot: {
        x: number;
        z: number;
      }): AutoMovieEngineXpbdSupportRows.IRow => ({
        state: 0,
        point: { x: foot.x, y: 0, z: foot.z },
        direction: { x: 0, y: 1, z: 0 },
        velocity: 0,
      }),
    );
    const x: number[] | null = AutoMovieEngineXpbdSupportRows.cascade({
      k: feet.map((_, i: number): number[] =>
        feet.map((__, k: number): number => (i === k ? 1 : 0)),
      ),
      u: feet.map((): number => 0),
      columns: rows.map(
        (entry: AutoMovieEngineXpbdSupportRows.IRow, i: number): number[] =>
          AutoMovieEngineXpbdArticulation.objectiveRow(
            entry,
            { x: feet[i]!.x, y: 0, z: feet[i]!.z },
            counted,
            plain,
          ),
      ),
      target: [0, 10, 0, 0, 0],
      weights: [0.5, 0.02, 0.5, 15, 15],
      set: { rows, patches: [] },
      actuators: [],
      motion: [],
      warm: { first: [], second: [] },
    });
    if (x === null) {
      failures.push(`${name}: no solution`);
      return;
    }
    const loads: number[] = x;
    const total: number = loads.reduce((sum: number, n: number) => sum + n, 0);
    function at(key: "x" | "z"): number {
      return (
        loads.reduce(
          (sum: number, n: number, i: number) => sum + n * feet[i]![key],
          0,
        ) / total
      );
    }
    if (!close(total, 10)) failures.push(`${name}: carries ${total} of 10`);
    if (!close(at("x"), cop.x) || !close(at("z"), cop.z))
      failures.push(`${name}: centre of pressure (${at("x")}, ${at("z")})`);
    if (!x.every((n: number, i: number): boolean => close(n, expected[i]!)))
      failures.push(`${name}: split ${JSON.stringify(x)}`);
  }
  realize(
    "two feet",
    [
      { x: -0.1, z: 0 },
      { x: 0.1, z: 0 },
    ],
    { x: 0.05, z: 0 },
    [2.5, 7.5],
  );
  realize(
    "two feet, the point on an edge",
    [
      { x: -0.1, z: 0 },
      { x: 0.1, z: 0 },
    ],
    { x: 0.1, z: 0 },
    [0, 10],
  );
  const four: { x: number; z: number }[] = [
    { x: 0.1, z: 0.2 },
    { x: 0.1, z: -0.2 },
    { x: -0.1, z: 0.2 },
    { x: -0.1, z: -0.2 },
  ];
  realize(
    "four feet",
    four,
    { x: 0.05, z: 0.05 },
    [4.375, 3.125, 1.875, 0.625],
  );
  realize(
    "four feet, the point on an edge",
    four,
    { x: 0.1, z: 0 },
    [5, 5, 0, 0],
  );
  assert.deepEqual(failures, [], "support objective");
}
