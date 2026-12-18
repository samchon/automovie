import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeBicycle } from "../../vehicles/land/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { AutoMovieArchetypeMotorcycle } from "../../vehicles/land/AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypeDoubleScull } from "../../vehicles/water/AutoMovieArchetypeDoubleScull";
import { readArchetypeDirection } from "./internal/readArchetypeDirection";
import { spanArchetypeParts } from "./internal/spanArchetypeParts";

const near = (actual: number, expected: number, label: string): void =>
  assert.ok(
    Math.abs(actual - expected) <= 1e-9,
    `${label}: ${actual} is not ${expected}`,
  );

describe("a car", (): void => {
  const build = (params: AutoMovieArchetypeCar.IParams, seed?: number) =>
    requireArchetypeFixture(AutoMovieArchetypeCar.create(params, seed));

  test("refuses a length and a width that belong to its model", (): void => {
    const result = AutoMovieArchetypeCar.create(
      { kind: "hatchback", length: 4.2, width: 2 },
      3,
    );
    assert.ok(!result.success, "admitted");
    assert.deepEqual(result.errors.map(({ path }) => path).sort(), [
      "length",
      "width",
    ]);
  });

  // The figures each class's sources give per model; the rest are drawn.
  for (const [kind, read] of [
    [
      "hatchback",
      ["length", "width", "height", "wheelbase", "wheelDiameter", "lockTurns"],
    ],
    ["sedan", ["width", "wheelbase"]],
    ["van", ["length", "wheelbase"]],
    ["pickup", ["height", "mass", "bedFloor"]],
  ] as const)
    test(`draws each ${kind} as one read model whole, over 100 seeds`, (): void => {
      const named = new Map<string, readonly (number | undefined)[]>();
      const sizes = (car: ReturnType<typeof build>) =>
        read.map((id) => car.dimensions[id]);
      for (let seed: number = 0; seed < 100; ++seed) {
        const car = build({ kind }, seed);
        const model = car.provenance.models[
          "model"
        ] as AutoMovieArchetypeCar.Model;
        const tyre = car.provenance.models["tyre"] as
          | AutoMovieArchetypeCar.Tyre
          | undefined;
        const key: string = `${model}/${tyre ?? ""}`;
        if (!named.has(key))
          named.set(
            key,
            sizes(
              build({
                kind,
                model,
                ...(tyre === undefined ? {} : { tyre }),
              } as AutoMovieArchetypeCar.IParams),
            ),
          );
        assert.deepEqual(sizes(car), named.get(key), `seed ${seed}: ${key}`);
      }
    });

  test("lets no caller's change to a steering table or a part list reach another pose", (): void => {
    const car = build({ kind: "sedan", model: "corolla" }, 42);
    const before = structuredClone({
      follows: car.affordance("frontLeftWheel").follows,
      parts: car.affordance("frontLeftSpin").parts,
    });
    const follows = car.affordance("frontLeftWheel").follows;
    assert.ok(follows?.type === "table");
    const earlier = requireArchetypeFixture(car.articulate({ wheel: 30 }));
    follows.table[0]!.follower = 42;
    car.affordance("frontLeftSpin").parts!.pop();
    const later = requireArchetypeFixture(car.articulate({ wheel: 30 }));
    for (const other of [earlier, later])
      assert.deepEqual(
        {
          follows: other.affordance("frontLeftWheel").follows,
          parts: other.affordance("frontLeftSpin").parts,
        },
        before,
      );
  });

  test("steers by Ackermann through its wheel and rolls four road wheels", (): void => {
    for (const kind of AutoMovieArchetypeCar.KINDS) {
      const car = build({ kind }, 7);
      const sheet = AutoMovieArchetypeCar.vehicle(car);
      const wheelbase: number = car.dimensions.wheelbase!;
      const radius: number = car.dimensions.wheelDiameter! / 2;
      assert.equal(sheet.type, "ackermann", kind);
      assert.equal(sheet.column, "wheel", kind);
      assert.equal(sheet.ratio, car.dimensions.steeringRatio, kind);
      assert.equal(sheet.lock, (car.dimensions.lockTurns! * 360) / 2, kind);
      assert.equal(sheet.wheelbase, wheelbase, kind);
      assert.equal(sheet.rear, wheelbase / 2, kind);
      near(
        sheet.track,
        Math.abs(
          car.affordance("frontLeftWheel").frame.translation.x -
            car.affordance("frontRightWheel").frame.translation.x,
        ),
        `${kind} track`,
      );
      assert.deepEqual(
        sheet.wheels,
        [
          { spin: "frontLeftSpin", steer: "frontLeftWheel", radius },
          { spin: "frontRightSpin", steer: "frontRightWheel", radius },
          { spin: "rearLeftSpin", radius },
          { spin: "rearRightSpin", radius },
        ],
        kind,
      );
    }
  });

  test("lays the pedal on J1516's plane and the steering wheel its published reach from the ball of foot", (): void => {
    for (const kind of AutoMovieArchetypeCar.KINDS)
      for (const drive of ["left", "right"] as const) {
        const car = build({ kind, drive }, 3);
        const label: string = `${kind} ${drive}`;
        const side: number = drive === "left" ? 1 : -1;
        const angle: number =
          (AutoMovieArchetypeCar.pedalPlane(car.dimensions.seatHeight!) *
            Math.PI) /
          180;
        const pedal = car.affordance("accelerator").frame;
        const wheel = car.affordance("wheel").frame.translation;
        const floor: number =
          kind === "van"
            ? car.dimensions.sideStep!
            : AutoMovieArchetypeCar.FLOOR;
        // The plate stands 5 mm proud of the pedal plane, along the sole.
        const ball = {
          y: pedal.translation.y - 0.005 * Math.cos(angle),
          z: pedal.translation.z + 0.005 * Math.sin(angle),
        };
        near(
          ball.y - floor,
          AutoMovieArchetypeCar.BALL * Math.sin(angle),
          `${label} ball of foot`,
        );
        near(
          pedal.translation.x,
          side * AutoMovieArchetypeCar.OCCUPANT - AutoMovieArchetypeCar.FOOT,
          `${label} right foot`,
        );
        near(wheel.x, side * AutoMovieArchetypeCar.OCCUPANT, `${label} x`);
        near(
          ball.z - wheel.z,
          AutoMovieArchetypeCar.WHEEL_AFT,
          `${label} reach`,
        );
        near(
          wheel.y - floor,
          AutoMovieArchetypeCar.WHEEL_HEIGHT,
          `${label} height`,
        );
      }
  });

  test("keeps each commercial cushion inside its door opening and its load floor against the partition", (): void => {
    for (const spec of [
      { kind: "van", model: "transitL1" },
      { kind: "van", model: "transitL2" },
      { kind: "pickup", model: "ranger4x2" },
      { kind: "pickup", model: "ranger4x4" },
    ] as const)
      for (const drive of ["left", "right"] as const) {
        const car = build({ ...spec, drive, recline: 30 });
        const span = (part: string): readonly [number, number] =>
          spanArchetypeParts(car, [part], readArchetypeDirection(car, "z"));
        const van: boolean = spec.kind === "van";
        const load = car.affordance(van ? "cargo" : "bed");
        near(
          load.frame.translation.z + load.depth! / 2,
          span(van ? "bulkhead" : "cab-back")[0],
          `${spec.model} load face`,
        );
        for (const [cushion, id] of [
          ["cushion-driver", "driverAperture"],
          ["cushion-passenger", "passengerAperture"],
          ...(van
            ? []
            : ([
                ["cushion-rear", "rearLeftAperture"],
                ["cushion-rear", "rearRightAperture"],
              ] as const)),
        ] as const) {
          const entry = car.affordance(id);
          const [low, high] = span(cushion);
          assert.ok(
            low > entry.frame.translation.z - entry.width! / 2 &&
              high < entry.frame.translation.z + entry.width! / 2,
            `${spec.model} ${drive} ${id}`,
          );
        }
      }
  });
});

describe("a bicycle's running gear", (): void => {
  const bicycle = requireArchetypeFixture(AutoMovieArchetypeBicycle.create());

  test("is single-track, spanning its axles and raked by its head angle", (): void => {
    const sheet = AutoMovieArchetypeBicycle.vehicle(bicycle);
    const front: number = bicycle.affordance("frontSpin").frame.translation.z;
    const rear: number = bicycle.affordance("rearSpin").frame.translation.z;
    assert.equal(sheet.type, "two-wheel");
    near(sheet.wheelbase, front - rear, "wheelbase");
    near(sheet.rear, -rear, "rear");
    near(sheet.caster!, 90 - bicycle.dimensions.headAngle!, "caster");
    assert.equal(sheet.lean, AutoMovieArchetypeBicycle.LEAN);
    assert.deepEqual(
      sheet.wheels?.map(({ spin }) => spin),
      ["frontSpin", "rearSpin"],
    );
    for (const { radius } of sheet.wheels!)
      near(radius, bicycle.dimensions.wheelDiameter! / 2, "radius");
  });

  test("drives the rear wheel from the crank through 34 by 17 unless given gears", (): void => {
    assert.deepEqual(AutoMovieArchetypeBicycle.vehicle(bicycle).chain, {
      crank: "crank",
      driven: "rearSpin",
      gears: [{ chainring: 34, sprocket: 17 }],
    });
    const gears = [
      { chainring: 50, sprocket: 11 },
      { chainring: 34, sprocket: 28 },
    ];
    assert.deepEqual(
      AutoMovieArchetypeBicycle.vehicle(bicycle, gears).chain?.gears,
      gears,
    );
  });
});

describe("a motorcycle's running gear", (): void => {
  test("centres its root between its axles, with no turning fork to caster", (): void => {
    for (const params of [
      { kind: "motorcycle" },
      { kind: "scooter", model: "pcx125" },
    ] as const) {
      const machine = requireArchetypeFixture(
        AutoMovieArchetypeMotorcycle.create(params),
      );
      const sheet = AutoMovieArchetypeMotorcycle.vehicle(machine);
      assert.equal(sheet.type, "two-wheel");
      assert.equal(sheet.wheelbase, machine.dimensions.wheelbase);
      assert.equal(sheet.rear, machine.dimensions.wheelbase! / 2);
      assert.equal(sheet.lean, AutoMovieArchetypeMotorcycle.LEAN);
      assert.deepEqual(
        [sheet.fork, sheet.caster, sheet.wheels],
        [undefined, undefined, []],
      );
    }
  });
});

describe("a double scull", (): void => {
  test("reports a beam and an oar length of nothing together", (): void => {
    const result = AutoMovieArchetypeDoubleScull.create({
      beam: 0,
      oarLength: 0,
    });
    assert.ok(!result.success, "admitted");
    assert.deepEqual(result.errors.map(({ path }) => path).sort(), [
      "beam",
      "oarLength",
    ]);
  });
});
