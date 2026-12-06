import { AutoMovieEngineMotionPath } from "@automovie/engine";
import { AutoMovieMotionRail } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { fixtureEntities } from "../../../../test/src/support/motions/fixtureEntities";
import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * Pin the rail variants' actor order, station cues and endpoint admission.
 *
 * Scenarios:
 *
 * 1. A train and a tram depart at the authored cue and hold at their stops.
 * 2. The train's two cars retain their order and mount after shuffled reads.
 * 3. A train cannot start even just beyond the back of the open track.
 * 4. The same consist can start across a closed track's seam.
 * 5. A cable car follows the authored incline and refuses an overrun.
 */
export function test_motions_entity_rail_plans(): void {
  const path = AutoMovieEngineMotionPath.prepare({
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 12 },
    ],
    join: "straight",
  });
  if (!path.success) throw new Error(path.fix);
  const run = { start: 2, from: 4, to: 10, rate: 6, acceleration: 3, jerk: 6 };
  const head = { ...fixtureEntities.door(), id: "head" };
  const tail = { ...fixtureEntities.door(), id: "tail" };
  const { ORIGIN } = fixtureEntities;
  const cars = [
    {
      entity: head,
      length: 2,
      gap: 0.5,
      mount: { ...ORIGIN, position: { x: 0, y: 0, z: -1 } },
    },
    { entity: tail, length: 1.5 },
  ];
  const train = AutoMovieMotionRail.train({ path: path.value, run, cars });
  if (!train.success) throw new Error(train.fix);
  const consist = train.value;
  TestValidator.equals(
    "plan order is lead then tail",
    consist.entities.map(({ id }) => id),
    ["head", "tail"],
  );
  TestValidator.equals("train station cues", consist.instants, [
    { name: "depart", time: 2 },
    { name: "arrive", time: consist.end },
  ]);
  for (const [t, first, second] of [
    [consist.end + 1, 9, 7.5],
    [1, 3, 1.5],
    [2, 3, 1.5],
    [consist.end, 9, 7.5],
  ] as const) {
    const [a, b] = consist.at(t);
    TestValidator.predicate(`ordered car placements at ${t} s`, () =>
      vclose(a!.root.position, { x: 0, y: 0, z: first }, 1e-9) &&
      vclose(b!.root.position, { x: 0, y: 0, z: second }, 1e-9),
    );
  }

  const short = AutoMovieMotionRail.train({
    path: path.value,
    run: { ...run, from: 3.99 },
    cars,
  });
  TestValidator.predicate("the tail needs all four metres at departure", () =>
    !short.success && short.type === "head" && short.axis === "run.from" &&
    short.feasible?.minimum === 4,
  );

  const tram = AutoMovieMotionRail.tram({
    path: path.value,
    run: { ...run, from: 10, to: 4 },
    car: cars[0]!,
  });
  if (!tram.success) throw new Error(tram.fix);
  TestValidator.equals(
    "tram entity and station cues",
    {
      entity: tram.value.entity.id,
      events: tram.value.instants,
    },
    {
      entity: "head",
      events: [
        { name: "depart", time: 2 },
        { name: "arrive", time: tram.value.end },
      ],
    },
  );
  TestValidator.predicate("tram holds the stop on the return trip", () =>
    nclose(tram.value.pose(1).root.position.z, 9, 1e-9) &&
    nclose(tram.value.pose(tram.value.end + 1).root.position.z, 3, 1e-9),
  );

  const circuit = AutoMovieEngineMotionPath.prepare({
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 4 },
      { x: 4, y: 0, z: 4 },
      { x: 4, y: 0, z: 0 },
    ],
    join: "straight",
    closed: true,
  });
  if (!circuit.success) throw new Error(circuit.fix);
  const loop = AutoMovieMotionRail.train({
    path: circuit.value,
    run: { ...run, from: 0.5, to: 16.5 },
    cars,
  });
  if (!loop.success) throw new Error(loop.fix);
  for (const t of [loop.value.end, 2])
    TestValidator.predicate(`the same rear guide point at ${t} s`, () =>
      vclose(loop.value.at(t)[1]!.root.position, { x: 2, y: 0, z: 0 }, 1e-9),
    );

  const cable = AutoMovieEngineMotionPath.prepare({
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 3, z: 4 },
    ],
    join: "straight",
  });
  if (!cable.success) throw new Error(cable.fix);
  const cabin = AutoMovieMotionRail.cableCar({
    entity: head,
    path: cable.value,
    run: { ...run, from: 0, to: cable.value.length },
    mount: { ...ORIGIN, position: { x: 0.5, y: 0, z: 0 } },
  });
  if (!cabin.success) throw new Error(cabin.fix);
  TestValidator.equals("cable arrival cue", cabin.value.instants[1], {
    name: "arrive",
    time: cabin.value.end,
  });
  TestValidator.predicate("cable cabin mount rides the incline to its last stop", () =>
    vclose(cabin.value.pose(0).root.position, { x: 0.5, y: 0, z: 0 }, 1e-9) &&
    vclose(cabin.value.pose(cabin.value.end + 1).root.position, { x: 0.5, y: 3, z: 4 }, 1e-9),
  );
  const overrun = AutoMovieMotionRail.cableCar({
    entity: head,
    path: cable.value,
    run: { ...run, from: 0, to: 5.01 },
  });
  TestValidator.predicate("a cable car cannot pass its anchor", () =>
    !overrun.success && overrun.axis === "run.to" &&
    nclose(overrun.feasible?.maximum ?? 0, 5, 1e-9),
  );
}
