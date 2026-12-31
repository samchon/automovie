import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { assertTurnsAlone } from "../../internal/test/parts/assertTurnsAlone";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeStageCarriage } from "./AutoMovieArchetypeStageCarriage";

const wheelOf = (kg: number, changes?: Partial<AutoMovieArchetypeStageCarriage.IWheelParams>) =>
  AutoMovieArchetypeStageCarriage.wheel({ radius: 0.6, boreRadius: 0.04, width: 0.09, kg, ...changes });
const light = wheelOf(40);
const heavy = wheelOf(65);

/** The middles of its wheels lie 0.7 m from its own. */
const carriageOf = (changes?: Partial<AutoMovieArchetypeStageCarriage.ICarriageParams>) =>
  AutoMovieArchetypeStageCarriage.create({
    track: 1.4,
    axleRadius: 0.04,
    chassisWidth: 0.32,
    chassisHeight: 0.24,
    chassisLength: 1.8,
    cradleHeight: 0.2,
    cradleLength: 0.9,
    cradleKg: 50,
    elevationRange: [-6, 14],
    wheelRadius: 0.6,
    wheelWidth: 0.09,
    leftWheel: light,
    rightWheel: light,
    ...changes,
  });

/** A block that stands on its port. */
const blockOf = (
  size: readonly [number, number, number],
  weight: { type: "drawing" } | { type: "measured"; kg: number },
) =>
  AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: size[0], height: size[1], depth: size[2] },
      material: "iron",
      weight,
    },
    ports: {
      base: { frame: { xyz: [0, -0.5 * size[1], 0], xyzw: [0, 0, 0, 1] }, accepts: "base" },
    },
  });

test("stands on its wheels and its leg and shows every place and control", () => {
  const carriage = carriageOf({ kg: 200 });
  // A nave is three treads long, and the wheels are the highest.
  assertObjectPart(carriage, { kg: 200, size: [1.4 + 3 * 0.09, 1.2, 1.8] });
  assertTurnsAlone(carriage, ["leftSpin", "rightSpin"]);
  assert.deepEqual(Object.keys(carriage.sites!).sort(), [
    "elevatingGrip",
    "leftRim",
    "rightRim",
    "trailGrip",
  ]);
  assert.deepEqual(Object.keys(carriage.controls!).sort(), ["elevation", "leftSpin", "rightSpin"]);
  assert.deepEqual(Object.keys(carriage.bands!).sort(), ["leftRoad", "rightRoad"]);
});

test("sets the carriage contact materials and keeps the tread inside both shoulders", () => {
  const part = carriageOf({
    shoulder: 0.015, chassisMatter: "steel", cradleMatter: "wood", treadMatter: "rubber",
  });
  const compiler = new AutoMovieCompiler();
  try {
    const source = AutoMovieArchetypePart.model("carriage", AutoMovieArchetypePart.use(part));
    const publication = requireArchetypeFixture(compiler.model.compile(source));
    const bands = requireArchetypeFixture(compiler.model.product(source, { type: "rollingBands" }));
    const statedRig = requireArchetypeFixture(compiler.model.product(publication, { type: "statedRig" }));
    for (const name of ["leftRoad", "rightRoad"]) {
      const road = bands[name]!;
      assert.equal(road.material, "rubber");
      assertNear(road.interval[0], -0.03, "inside shoulder");
      assertNear(road.interval[1], 0.03, "outside shoulder");
    }
    for (const [name, matter] of [["trailGrip", "steel"], ["elevatingGrip", "wood"]] as const)
      assert.equal(statedRig?.sites?.find(({ id }) => id === name)?.material, matter);
  } finally {
    compiler.close();
  }
});

test("sets four carriage spokes a quarter turn apart around a longer nave", () => {
  const wheel = wheelOf(40, { spokes: 4, naveLength: 0.32, naveRadius: 0.1, spokeRadius: 0.02 });
  readPartPieces(wheel, (extent) => {
    assertNear(extent("nave").y.size, 0.32, "length through the hub");
    for (const [number, axis, sign] of [[1, "x", 1], [2, "z", -1], [3, "x", -1], [4, "z", 1]] as const) {
      const spoke = extent(`spoke-${number}`);
      assertNear(spoke.y.size, 0.04, "spoke diameter");
      assertNear(spoke[axis][sign > 0 ? "low" : "high"], sign * 0.1, "at the hub");
      assertNear(spoke[axis][sign > 0 ? "high" : "low"], sign * 0.516, "at the rim");
    }
  });
});

test("allocates only the actual remaining load", () =>
  readObjects(
    {
      balanced: carriageOf({ kg: 200 }),
      replaced: carriageOf({ kg: 200, leftWheel: heavy }),
      trimmed: carriageOf({
        kg: 200,
        leftWheel: heavy,
        displayTrim: blockOf([0.16, 0.08, 0.01], { type: "drawing" }),
      }),
      own: carriageOf(),
      ownReplaced: carriageOf({ leftWheel: heavy }),
    },
    ({ weigh, extent }) => {
      const near = (actual: number, expected: number, what: string): void =>
        assert.ok(Math.abs(actual - expected) <= 1e-6, `${what}: ${actual}`);
      near(weigh("balanced").mass, 200, "balanced");
      near(weigh("balanced").centre[0], 0, "balanced centre");
      // The budget stays, so the chassis gives what the wheel takes, and only the wheel leans it.
      near(weigh("replaced").mass, 200, "replaced");
      near(weigh("replaced").centre[0], (25 * 0.7) / 200, "replaced centre");
      // A plaque is seen and weighs nothing.
      assertTriple(weigh("trimmed").centre, weigh("replaced").centre, "trimmed centre");
      near(weigh("trimmed").mass, 200, "trimmed");
      near(extent("trimmed").max.z - extent("replaced").max.z, 0.005, "trim ahead");
      // Without a budget the heavier wheel adds what it has more.
      near(weigh("ownReplaced").mass - weigh("own").mass, 25, "own");
      near(weigh("ownReplaced").centre[0], (25 * 0.7) / weigh("ownReplaced").mass, "own centre");
    },
  ));

test("retains known link masses when a drawing decorates the carriage", () => {
  readObjects({
    bare: carriageOf({ kg: 200 }),
    decorated: carriageOf({
      kg: 200,
      displayTrim: blockOf([0.16, 0.08, 0.01], { type: "drawing" }),
    }),
  }, ({ compiler }) => {
    const inspect = (id: string) => {
      const rig = { type: "reference", target: "part-model", id } as const;
      const { motion } = requireArchetypeFixture(compiler.staging.compile({
        staging: {
          type: "staging",
          id: `parked-${id}`,
          end: { type: "instant", id: "end" },
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          gravity: { x: 0, y: -9.80665, z: 0 },
          clearance: null,
          bodies: [{
            id: "carriage",
            fixed: true,
            rig,
            start: {
              in: { type: "world" },
              place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
          }],
          statements: [{ type: "instant", id: "end", at: { type: "second", second: 1 } }],
        },
      }));
      return {
        links: motion.bodies[0]!.rig.rig.links.map(({ id, mass }) => ({ id, mass })),
        unweighed: requireArchetypeFixture(compiler.model.product(rig, { type: "unweighed" })),
      };
    };
    const bare = inspect("bare");
    const decorated = inspect("decorated");
    assert.ok(bare.links.length > 0 && bare.links.every(({ mass }) => mass !== null));
    assert.deepEqual(bare.unweighed, []);
    assert.deepEqual(decorated, bare);
  });
});

test("weighs a mounted prop once", () => {
  const prop = blockOf([0.1, 0.1, 0.6], { type: "measured", kg: 30 });
  const carriage = AutoMovieArchetypePart.use(carriageOf({ kg: 200 }));
  readPart(
    AutoMovieArchetypePart.assemble({
      base: "carriage",
      uses: { carriage, prop: AutoMovieArchetypePart.use(prop) },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("carriage", "propMount"), AutoMovieArchetypePart.ref("prop", "base")) },
      ports: { base: AutoMovieArchetypePart.ref("carriage", "base") },
      controls: { elevation: AutoMovieArchetypePart.ref("carriage", "elevation") },
      sites: {},
    }),
    ({ weigh }) => {
      const { mass, centre } = weigh();
      assert.ok(Math.abs(mass - 230) <= 1e-6, `${mass} kg`);
      readPart(carriage, (alone) => {
        // It stands on the cradle, whose top is 0.92 m high.
        const expected: number = (200 * alone.weigh().centre[1] + 30 * 0.97) / 230;
        assert.ok(Math.abs(centre[1] - expected) <= 1e-6, `${centre[1]} m`);
      });
    },
  );
});

test("rolls each wheel and raises the cradle by itself", () =>
  readObjects({ carriage: carriageOf({ kg: 200 }) }, ({ site, port }) => {
    const rim: number = 0.93 * 0.6;
    assertTriple(site("carriage", "leftRim").at, [0.7, 0.6 + rim, 0], "left rim");
    // Forward, the top goes to the front.
    const rolled = { leftSpin: 90 };
    assertTriple(site("carriage", "leftRim", rolled).at, [0.7, 0.6, rim], "left rim rolled");
    assertTriple(site("carriage", "rightRim", rolled).at, [-0.7, 0.6 + rim, 0], "right rim");
    assertTriple(site("carriage", "trailGrip", { elevation: 14 }).at, [0, 0.6, -0.9], "trail");
    for (const elevation of [-6, 0, 14]) {
      const angle: number = (elevation * Math.PI) / 180;
      const { at, out } = port("carriage", "propMount", { elevation });
      const lean = [0, Math.cos(angle), -Math.sin(angle)] as const;
      assertTriple(out, lean, `${elevation} degrees`);
      assertTriple(at, [0, 0.72 + 0.2 * lean[1], 0.2 * lean[2]], `mount at ${elevation}`);
    }
  }));

for (const naveRadius of [0.6 * 0.86, 0.55])
  test(`refuses a nave reaching the felloe at radius ${naveRadius}`, () => {
    refusePart(wheelOf(40, { naveRadius }), /positive length between the nave and the felloe/);
  });

test("names a load that its measured parts exceed and sizes that cannot be", () => {
  // The wheels and the cradle weigh 155 kg.
  refusePart(carriageOf({ kg: 100, leftWheel: heavy }), /oversubscribed/);
  refusePart(carriageOf({ chassisHeight: 1.2 }), /positive/);
  // The chassis would reach past the wheels, which leaves the arms no length.
  refusePart(carriageOf({ chassisWidth: 1.5 }), /heights must increase/);
  refusePart(wheelOf(40, { naveRadius: 0.55 }), /positive/);
});

test("takes its track and its highest lay from a draw and refuses a length for the lay", () => {
  const source = { type: "estimate", reason: "a yard of the test" } as const;
  const drawn = (unit: "m" | "degrees", track: number): IAutoMoviePartUse =>
    AutoMovieArchetypePart.use(
      carriageOf({ track: { dimension: "track" }, elevationRange: [-6, { dimension: "lay" }] }),
      {
        draw: {
          family: "yard",
          units: { track: "m", lay: unit },
          bands: {
            track: AutoMovieArchetypeBand.value("m", track, source),
            lay: AutoMovieArchetypeBand.value(unit, 14, source),
          },
        },
      },
    );
  for (const track of [1.2, 1.4, 1.6])
    readPart(drawn("degrees", track), ({ spans, refuses }) => {
      spans([-0.5 * track - 0.135, 0, -0.9], [0.5 * track + 0.135, 1.2, 0.9]);
      refuses({ elevation: 14.1 });
    });
  refusePart(drawn("m", 1.4), /unit degrees, received m/);
});
