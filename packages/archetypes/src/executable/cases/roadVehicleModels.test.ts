import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { MOTORCYCLE_INPUTS } from "./internal/MOTORCYCLE_INPUTS";
import { BICYCLE_INPUTS } from "./internal/BICYCLE_INPUTS";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieModelPlace, IAutoMovieModelPublication } from "@automovie/interface";
import { CAR_INPUTS } from "./internal/CAR_INPUTS";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBicycle } from "../../templates/vehicles/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeCar } from "../../templates/vehicles/AutoMovieArchetypeCar";
import { AutoMovieArchetypeMotorcycle } from "../../templates/vehicles/AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypeDoubleScull } from "../../templates/vehicles/AutoMovieArchetypeDoubleScull";
import { explainArchetypeFaults } from "./internal/explainArchetypeFaults";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";
import { asPartCase } from "./internal/asPartCase";

const near = (actual: number, expected: number, label: string): void =>
  assert.ok(
    Math.abs(actual - expected) <= 1e-9,
    `${label}: ${actual} is not ${expected}`,
  );

const placesOf = (machine: IAutoMovieModelPublication): IAutoMovieModelPlace[] => {
  const { affordances } = requireArchetypeFixture(compiler.model.product(machine, { type: "scene" }));
  assert.ok(affordances);
  return affordances;
};

const siteOf = (machine: IAutoMovieModelPublication, id: string): IAutoMovieModelPlace => {
  const site = machine.model.affordances.find((one) => one.id === id);
  assert.ok(site, id);
  return site;
};

/** Cars, bicycles and the scooter mount their running gear under uses.drawn. */
const jointId = (name: string): string => `drawn:${name}`;

const carrierOf = (machine: IAutoMovieModelPublication, id: string, identify = jointId): IAutoMovieModelPlace => {
  const carrier = placesOf(machine).find((one) => one.id === identify(id));
  assert.ok(carrier?.kind, id);
  return carrier;
};

const radiiOf = (declaration: ReturnType<typeof asPartCase>, identify = jointId) => {
  const bands = requireArchetypeFixture(compiler.model.product(declaration, { type: "rollingBands" }));
  return (spin: string): number => {
    const onAxle = Object.values(bands).filter(({ joint }) => joint === identify(spin));
    assert.equal(onAxle.length, 1, spin);
    return onAxle[0]!.radius;
  };
};

/** Outer diameter of a tyre, metres, from its marking: width in millimetres, height in percent of it, rim in inches. */
const tyreOf = (width: number, aspect: number, rim: number): number => rim * 0.0254 + (2 * width * aspect) / 100000;

/** How far the axis of a steered fork leans from upright, degrees. */
const rakeOf = (machine: IAutoMovieModelPublication, identify = jointId): number =>
  (Math.acos(AutoMovieGeometryTransform.axis(carrierOf(machine, "steering", identify).frame, "y").y) * 180) / Math.PI;

const compiler = new AutoMovieCompiler({ capacity: 32 * 1024 * 1024 });
afterAll(() => compiler.close());

describe("a car", (): void => {
  const source = (
    params: { kind: AutoMovieArchetypeCar.Kind; drive: "left" | "right" },
    seed = 7,
  ) => asPartCase("case", AutoMovieArchetypeCar.part({ ...CAR_INPUTS[params.kind], ...params }), { seed });
  const build = (...args: Parameters<typeof source>) =>
    requireArchetypeFixture(compiler.model.compile(source(...args)));
  test("reports a length and a width that belong to its model", (): void => {
    const result = compiler.model.compile(asPartCase("case", AutoMovieArchetypeCar.part({
      ...CAR_INPUTS.hatchback, kind: "hatchback", model: "jazzElegance", length: 4.2, width: 2,
    }), { seed: 3 }));
    const faults = requireDrawnFaults(result);
    assert.deepEqual(faults.map(({ segments }) => segments.at(-1)).sort(), [
      "length",
      "width",
    ]);
  });

  test("becomes a car of its author's own sizes", (): void => {
    const own = {
      length: 4.7, width: 1.8, height: 1.47, wheelbase: 2.75, mass: 1400, seatHeight: 0.42,
      doorSwing: 80,
    } as const;
    const car = requireArchetypeFixture(compiler.model.compile(asPartCase("case", AutoMovieArchetypeCar.part({
      ...CAR_INPUTS.sedan, kind: "sedan", model: "specimen", ...own,
    }), { seed: 3 })));
    const { dimensions } = car.model;
    for (const [dimension, size] of Object.entries(own))
      assert.equal(dimensions["drawn/" + dimension], size, dimension);
    near(
      carrierOf(car, "frontLeftSpin").frame.translation.z - carrierOf(car, "rearLeftSpin").frame.translation.z,
      own.wheelbase,
      "wheelbase",
    );
  });

  test("builds a body that has no class from what it has", (): void => {
    const { measurements: _, ...inputs } = CAR_INPUTS.sedan;
    const sizes = {
      ...inputs, kind: "own", frontOverhang: 0.9, tyreWidth: 0.205, frontWheelhouse: 0.5,
      rearWheelhouse: 0.3,
    } as const;
    const { bootSwing: _boot, ...bed } = sizes;
    for (const [params, opens] of [
      [{
        ...sizes, name: "coupe", body: { rows: 1, rear: "lid" }, length: 4.3, width: 1.78,
        height: 1.4, wheelbase: 2.6, mass: 1250,
      }, "boot"],
      [{
        ...bed, name: "single cab pickup", body: { rows: 1, rear: "bed" }, length: 5.3,
        width: 1.85, height: 1.75, wheelbase: 3.2, wheelDiameter: 0.75, mass: 1900,
        bedLength: 2.4, bedWidth: 1.5, bedDepth: 0.5, bedFloor: 0.75,
      }, "tailgate"],
    ] as const) {
      const car = requireArchetypeFixture(compiler.model.compile(asPartCase("case", AutoMovieArchetypeCar.part({
        ...params,
      }), { seed: 3 })));
      const ids = new Set(placesOf(car).map(({ id }) => id));
      for (const id of ["driverDoor", "passengerDoor", opens]) carrierOf(car, id);
      for (const id of ["rearLeftDoor", "rearSeat", "slidingDoor"]) {
        assert.ok(!ids.has(id), `${params.name}: ${id}`);
        assert.ok(!ids.has(jointId(id)), `${params.name}: ${jointId(id)}`);
      }
    }
  });

  // Honda UK's Jazz page, Toyota's Corolla, Ford's 2023 Transit Custom (p. 2 and 3) and 2025 Ranger
  // (p. 2 and 3) specifications: metres and kilograms, inches and pounds where Ford states those.
  for (const [params, figures] of [
    [
      { ...CAR_INPUTS.hatchback, kind: "hatchback", model: "jazzElegance" },
      { length: 4.089, width: 1.694, height: 1.526, wheelbase: 2.517, tyre: tyreOf(185, 60, 15) },
    ],
    [
      { ...CAR_INPUTS.sedan, kind: "sedan", model: "corolla" },
      { length: 4.63, width: 1.78, wheelbase: 2.7 },
    ],
    [
      { ...CAR_INPUTS.van, kind: "van", model: "transitL1", tyre: "r16c" },
      { length: 5.05, width: 2.032, wheelbase: 3.1, mass: 1892, tyre: tyreOf(215, 65, 16) },
    ],
    [
      { ...CAR_INPUTS.pickup, kind: "pickup", model: "ranger4x4", tyre: "r17" },
      {
        length: 210.6 * 0.0254, width: 75.5 * 0.0254, height: 74.4 * 0.0254, wheelbase: 128.7 * 0.0254,
        mass: 4415 * 0.45359237, bedFloor: 34.7 * 0.0254, tyre: tyreOf(255, 70, 17),
      },
    ],
  ] as const)
    test(`the body of a ${params.model} has its maker's sizes`, (): void => {
      const car = requireArchetypeFixture(compiler.model.compile(asPartCase("case", AutoMovieArchetypeCar.part(params), { seed: 7 })));
      const reader = requireArchetypeFixture(compiler.model.prepare(car, { tables: ["extent"], sites: [] }));
      const measured: Readonly<Record<string, () => number>> = {
        length: () => archetypeExtent(reader, "z").size,
        // A car without a cockpit has no mirrors, which alone do not count.
        width: () => archetypeExtent(reader, "x").size,
        height: () => archetypeExtent(reader, "y").high,
        wheelbase: () => carrierOf(car, "frontLeftSpin").frame.translation.z - carrierOf(car, "rearLeftSpin").frame.translation.z,
        tyre: () => archetypeExtent(reader, "y", ["wheel-front-left"]).size,
        bedFloor: () => archetypeExtent(reader, "y", ["bed-floor"]).high,
        mass: () => car.model.properties!.mass,
      };
      for (const [name, figure] of Object.entries(figures)) near(measured[name]!(), figure, name);
    });

  /** A built car's left side doors: its reader and the parts of one door. */
  const doorsOf = (car: IAutoMovieModelPublication) => {
    const reader = requireArchetypeFixture(compiler.model.prepare(car, {
      tables: ["extent", "gap", "crossings"], sites: [],
    }));
    const drawn = new Set(car.model.parts.map(({ id, name }) => name ?? id));
    const jointOf = (name: "driver" | "rear-left") => name === "driver" ? "driverDoor" : "rearLeftDoor";
    const sheetsOf = (name: string): string[] => [`door-${name}`, `door-frame-${name}`, `door-skin-${name}`];
    const gap = (state: Readonly<Record<string, number[]>>, from: string[], to: string[]): number => {
      const result = reader.read({ type: "gap", state, from, to });
      assert.ok(result.success, `${from.join(", ")} to ${to.join(", ")}: ${explainArchetypeFaults(result)}`);
      return result.value.metres;
    };
    return {
      reader, drawn, jointOf, sheetsOf, gap,
      /** The clearance between a leaf open by some degrees and the body behind it. */
      behind: (name: "driver" | "rear-left", angle: number): number => gap(
        { [jointId(jointOf(name))]: [angle] },
        sheetsOf(name),
        (name === "driver" ? sheetsOf("rear-left") : ["boot-left", "bed-left", "cab-back"])
          .concat("side-driver", "bulkhead").filter((id) => drawn.has(id)),
      ),
      /**
       * What a finger 20 mm thick meets on its way in under the rod and over it, 0.5 mm off, at three places
       * along the grip: crossings of skin, frame, handle and leaf. Then the room behind the rod.
       */
      finger: (name: "driver" | "rear-left") => {
        const { frame: { translation: rod }, length } = siteOf(car, `${jointOf(name)}Grip`);
        const handle = `door-handle-${name}`;
        const count = (part: string, y: number, z: number): number => {
          const line = (across: number) => ({ at: { x: rod.x + across, y: rod.y + y, z: rod.z + z } });
          return requireArchetypeFixture(reader.read({
            type: "crossings", state: {}, parts: [part], from: line(0.05), to: line(-0.08),
          })).count;
        };
        return {
          met: [-0.0305, -0.0105, 0.0105, 0.0305].flatMap((y) => [-0.45, 0, 0.45].map((share) =>
            [`door-skin-${name}`, `door-frame-${name}`, handle, `door-${name}`]
              .map((part) => count(part, y, share * length!)))),
          room: gap({}, [handle], [`door-${name}`]),
        };
      },
    };
  };
  const SWING = [0, 1, 2, 5, 10, 12, 18, 25] as const;

  for (const [kind, names] of [
    ["sedan", ["driver", "rear-left"]],
    ["hatchback", ["driver", "rear-left"]],
    ["van", ["driver"]],
    ["pickup", ["driver", "rear-left"]],
  ] as const)
    test(`the flush side doors of a ${kind} swing free of the body before them, and their pockets are shut behind`, (): void => {
      const car = build({ kind, drive: "left" });
      const { reader, drawn, jointOf, sheetsOf, gap, behind, finger } = doorsOf(car);
      const pillars = ["pillar-front-left", "pillar-mid-driver", "pillar-rear-left"].filter((id) => drawn.has(id));
      for (const name of names) {
        const joint: string = jointOf(name);
        const glass = `window-${name}`;
        // What ends at the hinge ahead of the leaf: the wing, or the shut front door.
        const ahead = archetypeExtent(reader, "z", name === "driver" ? ["wing-front-left"] : sheetsOf("driver")).low;
        for (const share of [0, 0.25, 0.5, 0.75, 1]) {
          const state = { [jointId(joint)]: [share * carrierOf(car, joint).travel!] };
          const front: number = archetypeExtent(reader, "z", [...sheetsOf(name), `door-handle-${name}`], state).high;
          assert.ok(front <= ahead + 1e-9, `${name} at ${share}: ${front} goes past ${ahead}`);
          const metres: number = gap(state, [glass], pillars);
          assert.ok(metres >= 0.002, `${name} at ${share}: the glass is ${metres} off the pillars`);
        }
        // Behind the leaf lies a shut line of 5 mm. A corner that lies deeper than the outer edge swings on a
        // longer radius. The shortest leaf ends 0.2 m from its hinge, at the foot of the hatchback's cut: its
        // skin, 20 mm thick, goes 1 mm past the edge there. The sheets behind it, down to 60 mm, end 10 mm
        // earlier and stay inside: the root of 0.19^2 + 0.06^2 is 0.1993.
        for (const angle of SWING) {
          const metres: number = behind(name, angle);
          assert.ok(metres >= 0.003, `${name} at ${angle} degrees: ${metres} off the body behind`);
        }
        // The lowered glass stays inside the bottom of the pocket, the depth of the frame.
        const pocket: number = archetypeExtent(reader, "x", [`door-frame-${name}`]).low;
        assert.ok(archetypeExtent(reader, "x", [glass]).high <= pocket - 0.002, `${name} glass`);
        // A finger meets nothing but the two faces of the leaf that shuts the pocket.
        const { met, room } = finger(name);
        assert.deepEqual(met, met.map(() => [0, 0, 0, 2]), name);
        assert.ok(room >= 0.025 - 1e-9, `${name}: ${room} behind the rod`);
      }
    });

  test("a van's sliding door is flush while shut, comes out of its opening and clears it, its arm in the groove", (): void => {
    const { sliding } = AutoMovieArchetypeCar.BUILD;
    /** The least clearances over the whole way of a leaf that is guided so. */
    const slide = (guide: Pick<typeof sliding, "release" | "arm">) => {
      const car = requireArchetypeFixture(compiler.model.compile(asPartCase("case", AutoMovieArchetypeCar.part({
        ...CAR_INPUTS.van, kind: "van", drive: "left", build: { sliding: { ...sliding, ...guide } },
      }), { seed: 7 })));
      const reader = requireArchetypeFixture(compiler.model.prepare(car, { tables: ["extent", "gap"], sites: [] }));
      const way: number = carrierOf(car, "slidingDoor").travel!;
      const read = (part: string, axis: "x" | "z", at = 0) => archetypeExtent(reader, axis, [part], { "drawn:slidingDoor": [at] });
      const gap = (from: string[], to: string[]) => (at: number): number =>
        requireArchetypeFixture(reader.read({ type: "gap", state: { "drawn:slidingDoor": [at] }, from, to })).metres;
      const least = (measure: (at: number) => number): number => Math.min(
        ...[0, 0.001, 0.002, 0.003, 0.0032, 0.0034, 0.0035, 0.01, 0.25 * way, 0.5 * way, way].map(measure));
      return {
        body: least(gap(["door-sliding", "door-skin-sliding"], ["side-kerb-rear", "sliding-header", "bulkhead"])),
        arm: least(gap(["sliding-arm"], ["side-kerb-rear"])),
        // Driven from the left, its kerb side is the right, at -X.
        reached: least((at) => read("sliding-arm", "x", at).high - read("side-kerb-rear", "x").low),
        proud: read("side-kerb-rear", "x").low - read("door-skin-sliding", "x").low,
        // The opening lies behind the bulkhead.
        left: read("door-sliding", "z", way).high - read("bulkhead", "z").low + siteOf(car, "slidingAperture").width!,
      };
    };
    // Over the first 3.5 mm of its way back it comes out by its own 55 mm and the shut line's 5 mm. At 55 mm it
    // has gone 3.21 mm back, so 1.79 mm are left of the shut line behind it. The arm, 30 mm high, runs in the
    // middle of a groove of 50 mm and reaches 63 mm in, 60 mm less with the leaf out.
    const stock = slide(sliding);
    near(stock.proud, 0, "flush with the wall");
    assert.ok(stock.body >= 0.0015, `the leaf is ${stock.body} off the body`);
    assert.ok(stock.arm >= 0.005 - 1e-9, `the arm is ${stock.arm} off the wall`);
    assert.ok(stock.reached >= 0.003 - 1e-9, `the arm reaches ${stock.reached} into the groove`);
    assert.ok(stock.left <= 0, `${stock.left} of the leaf is left in the opening`);
    // Out over 20 mm of the way, the leaf meets the wall behind it, and an arm of 30 mm leaves the groove.
    const late = slide({ release: 0.02, arm: { ...sliding.arm, depth: 0.03 } });
    assert.equal(late.body, 0);
    assert.ok(late.reached < 0, `the arm reaches ${late.reached} into the groove`);
  });

  for (const detail of ["low", "high"] as const)
    test(`a right-hand-drive Transit keeps its ${detail} grips on the moving leaves`, () => {
      const car = requireArchetypeFixture(compiler.model.compile(asPartCase("case", AutoMovieArchetypeCar.part({
        ...CAR_INPUTS.van, kind: "van", drive: "right", model: "transitL1", tyre: "r16c",
      }), { seed: 7, detail })));
      const reader = requireArchetypeFixture(compiler.model.prepare(car, { tables: ["mesh", "extent", "gap"], sites: [] }));
      near(archetypeExtent(reader, "x").size, 2.032, "shut width");
      for (const piece of ["door-handle-sliding", "door-skin-sliding"]) {
        const outside = archetypeExtent(reader, "x", [piece]).high;
        near(outside, 1.016, piece);
      }
      const way = carrierOf(car, "slidingDoor").travel!;
      for (const travel of [0, way / 2, way]) {
        const state = { "drawn:slidingDoor": [travel] };
        const grip = "door-handle-sliding";
        const edge = archetypeExtent(reader, "x", [grip], state);
        near(edge.high, travel === 0 ? 1.016 : 1.076, "guided release");
        near(requireArchetypeFixture(reader.read({
          type: "gap", state, from: [grip], to: ["door-sliding"],
        })).metres, 0.025, "sliding pocket");
      }
      for (const [side, joint, sign] of [
        ["left", "cargoLeftDoor", 1], ["right", "cargoRightDoor", -1],
      ] as const) {
        const grip = `rear-door-handle-${side}`;
        for (const angle of [0, 90, 180]) {
          const state = { [jointId(joint)]: [angle] };
          const gap = (from: string, to: string): number => requireArchetypeFixture(reader.read({
            type: "gap", state, from: [from], to: [to],
          })).metres;
          const leaf = `rear-door-${side}`;
          near(gap(grip, leaf), 0.025, `${side} fingers at ${angle}`);
          for (const end of ["left", "right"]) {
            near(gap(grip, `${grip}-${end}`), 0, end);
            near(gap(`${grip}-${end}`, leaf), 0, end);
          }
          const { low, high } = archetypeExtent(reader, "x", [grip], state);
          const centre = sign * (low + high) / 2;
          assert.ok(angle === 0 ? centre > 0 && centre < 1.016 : centre > 1.016, `${side} at ${angle}`);
        }
      }
    });

  test("runs a leaf without a rebate into the body, and shows a shallow pocket that holds no finger", (): void => {
    // The contrast to the stock doors. A square corner 60 mm deep swings 8.8 mm past an edge 0.2 m from the
    // hinge, over a shut line of 5 mm. A pocket 44 mm high leaves 12 mm on each side of a rod of 20 mm.
    const { door } = AutoMovieArchetypeCar.BUILD;
    const { behind, finger } = doorsOf(requireArchetypeFixture(compiler.model.compile(asPartCase("case", AutoMovieArchetypeCar.part({
      ...CAR_INPUTS.hatchback, kind: "hatchback", drive: "left",
      build: { door: { ...door, rebate: 0, pocket: { depth: 0.025, height: 0.044 } } },
    }), { seed: 7 }))));
    assert.ok(SWING.some((angle) => behind("rear-left", angle) < 0.003));
    const { met, room } = finger("rear-left");
    assert.deepEqual(met.map(([skin]) => skin), [2, 2, 2, 0, 0, 0, 0, 0, 0, 2, 2, 2]);
    assert.ok(room < 0.025, `${room} behind the rod`);
  });

  test("reports a rear door whose edge over the wheel cuts into its handle's pocket", (): void => {
    // The edge leans by 45 degrees, 0.3976 m from the arch's middle at the outer sheet and 0.4076 m at the
    // frame. Under the stock belt of 0.921 m the pocket's lower rear corner lies at 0.4217 m. A belt 10 mm
    // lower takes 7.1 mm from that and still leaves metal, one 41 mm lower takes 29 mm and leaves none.
    const under = (beltHeight: number) => asPartCase("case", AutoMovieArchetypeCar.part({
      ...CAR_INPUTS.hatchback, kind: "hatchback", model: "civicSport", beltHeight,
    }), { seed: 7 });
    requireArchetypeFixture(compiler.model.compile(under(0.911)));
    const faults = requireDrawnFaults(compiler.model.compile(under(0.88)));
    assert.deepEqual(
      faults.map(({ segments }) => {
        const doorId = [...segments].reverse().find((s): s is string => typeof s === "string" && s.startsWith("door-"));
        return [doorId, ...segments.slice(-2)];
      }),
      ["left", "right"].flatMap((side) => ["skin", "frame"].map((sheet) =>
        [`door-${sheet}-rear-${side}`, "shape", "holes"])),
    );
  });

  test("lets no caller's change to a part list reach another pose", (): void => {
    const car = requireArchetypeFixture(compiler.model.compile(
      asPartCase("case", AutoMovieArchetypeCar.part({ ...CAR_INPUTS.sedan, kind: "sedan", model: "corolla" }), { seed: 42 }),
    ));
    const reader = requireArchetypeFixture(compiler.model.prepare(car, {
      tables: ["pose"], sites: [], poseAffordances: "scene",
    }));
    const rest = carrierOf(car, "frontLeftSpin").parts;
    assert.ok(rest?.length);
    const before = [...rest];
    const earlier = requireArchetypeFixture(reader.read({ type: "pose", state: { "drawn:wheel": [30] } }));
    rest.pop();
    const first = earlier.affordances.find((site) => site.id === jointId("frontLeftSpin"))!.parts;
    assert.deepEqual(first, before);
    first!.pop();
    const later = requireArchetypeFixture(reader.read({ type: "pose", state: { "drawn:wheel": [30] } }));
    assert.deepEqual(later.affordances.find((site) => site.id === jointId("frontLeftSpin"))!.parts, before);
    assert.deepEqual(carrierOf(car, "frontLeftSpin").parts, before);
  });

  test("keeps all four hubs upright at rest and turns them with the tyres", (): void => {
    for (const kind of AutoMovieArchetypeCar.KINDS) {
      const car = build({ kind, drive: "left" });
      const scene = requireArchetypeFixture(compiler.model.product(car, { type: "scene" }));
      const reader = requireArchetypeFixture(compiler.model.prepare(car, { tables: ["pose"], sites: [] }));
      const rolled = requireArchetypeFixture(reader.read({
        type: "pose",
        state: { "drawn:frontLeftSpin": [90], "drawn:frontRightSpin": [90], "drawn:rearLeftSpin": [90], "drawn:rearRightSpin": [90] },
      }));
      for (const end of ["front", "rear"])
        for (const side of ["left", "right"]) {
          const id = `hub-${end}-${side}`;
          const index = scene.parts.findIndex((part) => part.id === id);
          assert.ok(index >= 0, id);
          const rest = scene.parts[index]!.transform!.rotation;
          near(Math.abs(rest.w), 1, `${kind} ${id} rest`);
          const { x, y, z, w } = rolled.parts[index]!.transform!.rotation;
          near(2 * (y * z + w * x), 1, `${kind} ${id} rolled Y along Z`);
        }
    }
  });

  test("steers by Ackermann through its wheel and rolls four road wheels", (): void => {
    for (const kind of AutoMovieArchetypeCar.KINDS) {
      const declaration = source({ kind, drive: "left" }, 7);
      const car = requireArchetypeFixture(compiler.model.compile(declaration));
      const radiusOf = radiiOf(declaration);
      const wheelbase: number = car.model.dimensions["drawn/wheelbase"]!;
      const radius: number = car.model.dimensions["drawn/wheelDiameter"]! / 2;
      const lock: number = carrierOf(car, "wheel").travel!;
      near(lock, (car.model.dimensions["drawn/lockTurns"]! * 360) / 2, `${kind} lock`);
      for (const [spin, steer, end] of [
        ["frontLeftSpin", "frontLeftWheel", 1],
        ["frontRightSpin", "frontRightWheel", 1],
        ["rearLeftSpin", null, -1],
        ["rearRightSpin", null, -1],
      ] as const) {
        const wheel = carrierOf(car, spin);
        near(radiusOf(spin), radius, `${kind} ${spin} radius`);
        near(wheel.frame.translation.y, radius, `${kind} ${spin} height`);
        near(wheel.frame.translation.z, (end * wheelbase) / 2, `${kind} ${spin} axle`);
        if (steer !== null) assert.equal(wheel.rides, jointId(steer), `${kind} ${spin}`);
      }
      const reader = requireArchetypeFixture(compiler.model.prepare(car, { tables: ["state"], sites: [] }));
      const { state } = requireArchetypeFixture(reader.read({ type: "state", state: { "drawn:wheel": [lock] } }));
      // Where each front wheel's axle meets the rear axle's line, left of the middle.
      const [left, right] = (["frontLeftWheel", "frontRightWheel"] as const).map((id) =>
        carrierOf(car, id).frame.translation.x + wheelbase / Math.tan((state[jointId(id)]![0]! * Math.PI) / 180),
      );
      // The table between two rows is straight.
      assert.ok(Math.abs(left! - right!) <= 0.01, `${kind} turns about ${left} and ${right}`);
      // On a circle of 10 m both axle lines pass within 1 mm of its centre.
      const turn: number = (Math.atan(wheelbase / 10) * 180) / Math.PI;
      const round = requireArchetypeFixture(reader.read({
        type: "state", state: { "drawn:wheel": [turn * car.model.dimensions["drawn/steeringRatio"]!] },
      })).state;
      for (const id of ["frontLeftWheel", "frontRightWheel"] as const) {
        const steered: number = (round[jointId(id)]![0]! * Math.PI) / 180;
        const across: number = 10 - carrierOf(car, id).frame.translation.x;
        const miss: number = across * Math.sin(steered) - wheelbase * Math.cos(steered);
        assert.ok(Math.abs(miss) <= 0.001, `${kind} ${id} misses the centre by ${miss} m`);
      }
    }
  });

  test("lays the pedal on the specified plane and the steering wheel its published reach from the ball of foot", (): void => {
    for (const kind of AutoMovieArchetypeCar.KINDS)
      for (const drive of ["left", "right"] as const) {
        const car = build({ kind, drive }, 3);
        const label: string = `${kind} ${drive}`;
        const side: number = drive === "left" ? 1 : -1;
        const reader = requireArchetypeFixture(compiler.model.prepare(car, {
          tables: ["direction", "distance"], sites: ["acceleratorFace"],
        }));
        const plane = requireArchetypeFixture(reader.read({
          type: "direction", state: {}, from: { site: "acceleratorFace", axis: "y" }, to: "y",
        }));
        near(plane.angleDegrees!, 60, label);
        const pedal = carrierOf(car, "accelerator").frame;
        const wheel = carrierOf(car, "wheel").frame.translation;
        const floor: number =
          kind === "van"
            ? car.model.dimensions["drawn/sideStep"]!
            : AutoMovieArchetypeCar.FLOOR;
        // The pad centre is 5 mm from the pedal plane and its face another 5 mm out.
        const ball = { site: "acceleratorFace", offset: { y: -0.01 } };
        near(requireArchetypeFixture(reader.read({
          type: "distance", state: {}, from: { at: pedal.translation }, to: ball,
        })).metres, 0, label + " pedal plane");
        near(
          requireArchetypeFixture(reader.read({
            type: "distance", state: {}, from: { at: { y: floor } }, to: ball, along: "y",
          })).metres,
          AutoMovieArchetypeCar.BALL * 0.8660254037844386,
          label + " ball of foot at 60 degrees",
        );
        near(
          pedal.translation.x,
          side * AutoMovieArchetypeCar.OCCUPANT - AutoMovieArchetypeCar.FOOT,
          `${label} right foot`,
        );
        near(wheel.x, side * AutoMovieArchetypeCar.OCCUPANT, `${label} x`);
        near(
          requireArchetypeFixture(reader.read({
            type: "distance", state: {}, from: { at: wheel }, to: ball, along: "z",
          })).metres,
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
        const car = requireArchetypeFixture(compiler.model.compile(asPartCase("case", AutoMovieArchetypeCar.part({
          ...CAR_INPUTS[spec.kind], ...spec, drive, recline: 30,
        }), { seed: 7 })));
        const reader = requireArchetypeFixture(compiler.model.prepare(car, {
          tables: ["extent"], sites: [],
        }));
        const span = (part: string): readonly [number, number] => {
          const { min, max } = requireArchetypeFixture(reader.read({
            type: "extent", state: {}, parts: [part], along: { x: 0, y: 0, z: 1 },
          }));
          return [min, max];
        };
        const van: boolean = spec.kind === "van";
        const load = car.model.affordances.find((site) => site.id === (van ? "cargo" : "inside"))!;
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
          const entry = car.model.affordances.find((site) => site.id === id)!;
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
  const source = (
    gears: AutoMovieArchetypeBicycle.IPartParams["gears"] = BICYCLE_INPUTS.gears,
  ) => asPartCase("case", AutoMovieArchetypeBicycle.part({ ...BICYCLE_INPUTS, stem: 0.105, gears }));
  const build = (...args: Parameters<typeof source>) =>
    requireArchetypeFixture(compiler.model.compile(source(...args)));
  test("is single-track, spanning its axles and raked by its head angle", (): void => {
    const declaration = source();
    const bicycle = requireArchetypeFixture(compiler.model.compile(declaration));
    const radiusOf = radiiOf(declaration);
    const { dimensions } = bicycle.model;
    assert.equal(dimensions.headAngle, BICYCLE_INPUTS.headAngle);
    assert.equal(dimensions.wheelDiameter, BICYCLE_INPUTS.wheelDiameter);
    near(rakeOf(bicycle), 90 - dimensions.headAngle!, "caster");
    assert.equal(dimensions.lean, BICYCLE_INPUTS.lean);
    for (const spin of ["frontSpin", "rearSpin"]) {
      const wheel = carrierOf(bicycle, spin);
      near(radiusOf(spin), dimensions.wheelDiameter! / 2, `${spin} radius`);
      near(wheel.frame.translation.y, dimensions.wheelDiameter! / 2, `${spin} height`);
      near(wheel.frame.translation.x, 0, `${spin} track`);
    }
  });

  test("drives the rear wheel from the crank through the stated gears", (): void => {
    const drives = (bicycle: ReturnType<typeof build>) =>
      requireArchetypeFixture(compiler.model.product(bicycle, { type: "statedRig" }))!.couplings!.filter(({ id }) =>
        id.startsWith("drawn:freewheel")).map((one) => {
        assert.ok(one.type === "table");
        return [one.leader, one.follower, one.rows.at(-1)];
      });
    const crank = { of: "drawn:crank" };
    const driven = { of: "drawn:rearSpin" };
    // A turn of the crank turns the wheel by the ratio of the teeth.
    assert.deepEqual(drives(build()), [[crank, driven, { leader: 360, follower: 720 }]]);
    assert.deepEqual(
      drives(build([
        { chainring: 50, sprocket: 11 },
        { chainring: 34, sprocket: 28 },
      ])),
      [
        [crank, driven, { leader: 360, follower: (360 * 50) / 11 }],
        [crank, driven, { leader: 360, follower: (360 * 34) / 28 }],
      ],
    );
  });

  test("the crank draws the chain on by one link for each tooth, on both runs and round both wheels", (): void => {
    const { reader } = prepareArchetype(
      AutoMovieArchetypeBicycle.part({ ...BICYCLE_INPUTS, stem: 0.105 }),
      { tables: ["extent"], sites: [] },
    );
    const middle = (link: number, teeth: number) => (["y", "z"] as const).map((axis) => {
      const { min, max } = requireArchetypeFixture(reader.read({
        type: "extent", parts: [`chain-link-${link}`], along: { x: 0, y: 0, z: 0, [axis]: 1 },
        state: { "drawn:crank": [(360 * teeth) / BICYCLE_INPUTS.gears[0]!.chainring] },
      }));
      return (min + max) / 2;
    });
    // Round the wheels a link goes straight between places 7.5 degrees apart.
    for (const [link, there] of [[10, 15], [45, 50], [60, 65], [90, 3]] as const)
      for (const [i, place] of middle(link, 5).entries())
        assert.ok(Math.abs(place - middle(there, 0)[i]!) < 2e-4, `${link} ${place}`);
    assert.ok(middle(10, 5)[1]! > middle(10, 0)[1]!, "the upper run goes forward");
  });
});

describe("a bicycle's frame", (): void => {
  const build = (
    params: Partial<AutoMovieArchetypeBicycle.IPartParams>,
  ) =>
    requireArchetypeFixture(compiler.model.compile(
      asPartCase("case", AutoMovieArchetypeBicycle.part({ ...BICYCLE_INPUTS, ...params })),
    ));
  const axle = (bicycle: ReturnType<typeof build>, id: "front" | "rear") =>
    carrierOf(bicycle, `${id}Spin`).frame.translation;

  test("keeps level axles and a road bicycle's wheelbase from the shortest stock stem to the longest", (): void => {
    for (const stem of [0.07, 0.14]) {
      const bicycle = build({ stem });
      near(axle(bicycle, "front").y, axle(bicycle, "rear").y, `${stem} level`);
      const wheelbase: number =
        axle(bicycle, "front").z - axle(bicycle, "rear").z;
      assert.ok(wheelbase >= 0.95 && wheelbase <= 1.06, `${stem}: ${wheelbase}`);
    }
  });

  test("sets the front axle one fork offset ahead of the steering axis", (): void => {
    for (const [headAngle, forkOffset, stem] of [
      [71, 0.04, 0.08],
      [72.5, 0.0475, 0.105],
      [74, 0.055, 0.13],
    ] as const) {
      const bicycle = build({ headAngle, forkOffset, stem });
      // The fork's head lies down the stem from the grips, which climbs
      // 90 - headAngle - 6 degrees; the steering axis runs (0, -sin, cos).
      const grip = bicycle.model.affordances.find((site) => site.id === "leftGrip")!.frame.translation;
      const rise: number = ((90 - headAngle - 6) * Math.PI) / 180;
      const radians: number = (headAngle * Math.PI) / 180;
      const dy: number =
        axle(bicycle, "front").y - (grip.y - stem * Math.sin(rise));
      const dz: number =
        axle(bicycle, "front").z - (grip.z - stem * Math.cos(rise));
      near(
        dz * Math.sin(radians) + dy * Math.cos(radians),
        forkOffset,
        `${headAngle} offset`,
      );
    }
  });
});

describe("a motorcycle's seating and models", (): void => {
  const build = (kind: AutoMovieArchetypeMotorcycle.Kind, seed: number) =>
    requireArchetypeFixture(compiler.model.compile(
      asPartCase("case", AutoMovieArchetypeMotorcycle.part({ ...MOTORCYCLE_INPUTS[kind] }), { seed }),
    ));
  const span = (
    model: ReturnType<typeof build>,
    along: "x" | "y" | "z",
    part: string,
  ): readonly [number, number] => {
    const reader = requireArchetypeFixture(compiler.model.prepare(model, {
      tables: ["extent"], sites: [],
    }));
    const { min, max } = requireArchetypeFixture(reader.read({
      type: "extent", state: {}, parts: [part],
      along: { x: 0, y: 0, z: 0, [along]: 1 },
    }));
    return [min, max];
  };

  test("seats a scooter rider on a floorboard the body stops behind and a motorcycle rider over two pegs", (): void => {
    const scooter = build("scooter", 31);
    for (const place of ["leftFloorboard", "rightFloorboard"])
      assert.ok(scooter.model.affordances.some(({ id }) => id === place), place);
    assert.ok(
      span(scooter, "z", "body")[1] <= span(scooter, "z", "floorboard")[0],
      "body over the floorboard",
    );
    const motorcycle = build("motorcycle", 31);
    for (const place of ["leftFootrest", "rightFootrest"])
      assert.ok(motorcycle.model.affordances.some(({ id }) => id === place), place);
    for (const side of ["left", "right"])
      assert.ok(
        span(motorcycle, "y", "body")[0] <=
          span(motorcycle, "y", `peg-${side}`)[0] + 1e-12,
        `${side} peg hangs free`,
      );
  });

  test("locates both outward thigh contacts on the actual saddle sides", (): void => {
    const machine = build("motorcycle", 31);
    const sites = ["leftFlank", "rightFlank"];
    const reader = requireArchetypeFixture(compiler.model.prepare(machine, {
      tables: ["direction"], sites,
    }));
    const [left, right] = span(machine, "x", "seat");
    const [bottom, top] = span(machine, "y", "seat");
    const [back, front] = span(machine, "z", "seat");
    for (const [site, x, sign] of [
      ["leftFlank", right, 1], ["rightFlank", left, -1],
    ] as const) {
      const contact = machine.model.affordances.find(({ id }) => id === site)!;
      near(contact.frame.translation.x, x, site);
      near(contact.frame.translation.y, (bottom + top) / 2, site);
      near(contact.frame.translation.z, (back + front) / 2, site);
      const { unit } = requireArchetypeFixture(reader.read({
        type: "direction", state: {}, from: { site, axis: "y" },
      }));
      near(unit.x, sign, site);
      near(unit.y, 0, site);
      near(unit.z, 0, site);
    }
    assert.ok(!build("scooter", 31).model.affordances.some(({ id }) => sites.includes(id)));
  });

  test("keeps the body and fork legs off each tyre and connects both handlebars", (): void => {
    for (const kind of AutoMovieArchetypeMotorcycle.KINDS) {
      const machine = build(kind, 31);
      const reader = requireArchetypeFixture(compiler.model.prepare(machine, {
        tables: ["gap"], sites: [],
      }));
      const gap = (from: string[], to: string[]) => requireArchetypeFixture(reader.read({
        type: "gap", state: {}, from, to,
      })).metres;
      assert.ok(gap(["wheel-front", "wheel-rear"], [
        "body", "fork-left", "fork-right", "swingarm-left", "swingarm-right",
        ...(kind === "scooter" ? ["shield", "floorboard"] : []),
      ]) > 0, kind);
      for (const [part, held] of [
        ["fork-left", "yoke"], ["fork-right", "yoke"], ["riser", "handlebar"],
        ["riser", "stem"], ["stem", "head-tube"], ["head-tube", "neck"],
        ...(kind === "scooter"
          ? [["yoke-stem", "stem-lower"], ["stem-lower", "head-tube"], ["neck", "shield"]]
          : [["yoke-stem", "stem"], ["neck", "body"]]),
      ] as const)
        near(gap([part!], [held!]), 0, `${part} ${held}`);
    }
  });

  // Honda UK's CB500 Hornet and PCX125 pages, Yamaha's 2019 MT-07 factsheet.
  for (const [params, seat, wheelbase, width, frontTyre, rearTyre, mass] of [
    [{ ...MOTORCYCLE_INPUTS.motorcycle, model: "cb500Hornet" }, 0.785, 1.41, 0.8, tyreOf(120, 70, 17), tyreOf(160, 60, 17), 191],
    [{ ...MOTORCYCLE_INPUTS.motorcycle, model: "mt07" }, 0.805, 1.4, 0.745, tyreOf(120, 70, 17), tyreOf(180, 55, 17), 182],
    [{ ...MOTORCYCLE_INPUTS.scooter, model: "pcx125" }, 0.763, 1.315, 0.74, tyreOf(110, 70, 14), tyreOf(130, 70, 13), 134],
  ] as const)
    test(`the body of a ${params.model} has its maker's sizes`, (): void => {
      const bike = requireArchetypeFixture(compiler.model.compile(asPartCase("case", AutoMovieArchetypeMotorcycle.part(params), { seed: 7 })));
      const reader = requireArchetypeFixture(compiler.model.prepare(bike, { tables: ["extent"], sites: [] }));
      const front = archetypeExtent(reader, "z", ["wheel-front"]);
      const rear = archetypeExtent(reader, "z", ["wheel-rear"]);
      near(archetypeExtent(reader, "y", ["seat"]).high, seat, "seat height");
      near((front.low + front.high) / 2 - (rear.low + rear.high) / 2, wheelbase, "wheelbase");
      near(archetypeExtent(reader, "x", ["handlebar"]).size, width, "width");
      near(archetypeExtent(reader, "y", ["wheel-front"]).size, frontTyre, "front tyre");
      near(archetypeExtent(reader, "y", ["wheel-rear"]).size, rearTyre, "rear tyre");
      near(bike.model.properties!.mass, mass, "mass");
    });
});

describe("a car offered on one tyre", (): void => {
  test("reports a stated tyre at tyre", (): void => {
    for (const kind of ["sedan", "hatchback"] as const) {
      const params = kind === "sedan"
        ? { ...CAR_INPUTS.sedan, kind, model: "corolla" as const }
        : { ...CAR_INPUTS.hatchback, kind, model: "jazzElegance" as const };
      // Simulate an untyped caller supplying a tyre on a single-tyre model.
      Reflect.set(params, "tyre", "r16c");
      const result = compiler.model.compile(asPartCase("case", AutoMovieArchetypeCar.part({ ...params }), { seed: 4 }));
      const faults = requireDrawnFaults(result, `${kind}`);
      assert.deepEqual(faults.map(({ segments }) => segments.at(-1)), ["tyre"], kind);
    }
  });
});

describe("a motorcycle's running gear", (): void => {
  test("centres its root between its axles and steers its fork at its rake", (): void => {
    for (const params of Object.values(MOTORCYCLE_INPUTS)) {
      const declaration = asPartCase("case", AutoMovieArchetypeMotorcycle.part({ ...params }), { seed: 42 });
      const machine = requireArchetypeFixture(compiler.model.compile(declaration));
      const scooter = params.kind === "scooter";
      const identify = scooter ? jointId : (name: string) => name;
      const radiusOf = radiiOf(declaration, identify);
      const { dimensions } = machine.model;
      assert.equal(dimensions.wheelbase, scooter ? 1.315 : 1.41);
      assert.equal(dimensions.rake, scooter ? 26.5 : 25.5);
      near(dimensions.frontWheelDiameter!, scooter ? tyreOf(110, 70, 14) : tyreOf(120, 70, 17), "front tyre");
      near(dimensions.wheelDiameter!, scooter ? tyreOf(130, 70, 13) : tyreOf(160, 60, 17), "rear tyre");
      assert.equal(dimensions.lean, AutoMovieArchetypeMotorcycle.LEAN);
      near(rakeOf(machine, identify), dimensions.rake!, "rake");
      for (const [spin, diameter, end] of [
        ["frontSpin", dimensions.frontWheelDiameter!, 1],
        ["rearSpin", dimensions.wheelDiameter!, -1],
      ] as const) {
        const wheel = carrierOf(machine, spin, identify);
        near(radiusOf(spin), diameter / 2, `${spin} radius`);
        near(wheel.frame.translation.y, diameter / 2, `${spin} height`);
        near(wheel.frame.translation.z, (end * dimensions.wheelbase!) / 2, `${spin} axle`);
      }
    }
  });

  test("builds each wheel with the stated spokes count", (): void => {
    const spoked = requireArchetypeFixture(
      compiler.model.compile(
        asPartCase("case", AutoMovieArchetypeMotorcycle.part(
          { ...MOTORCYCLE_INPUTS.motorcycle, model: "mt07", spokes: 12 }), { seed: 31 }),
      ),
    ).model;
    assert.equal(
      spoked.parts.filter(({ id }) => id.startsWith("wheel-front-spoke-")).length,
      12,
    );
    assert.equal(
      spoked.parts.filter(({ id }) => id.startsWith("wheel-rear-spoke-")).length,
      12,
    );
  });
});

describe("a double scull", (): void => {
  test("reports a beam and an oar length of nothing together", (): void => {
    const result = compiler.model.compile(asPartCase("case", AutoMovieArchetypeDoubleScull.part({
      beam: 0,
      oarLength: 0,
    }), { seed: 1 }));
    const faults = requireDrawnFaults(result).filter(
      ({ segments }) => segments[0] === "draw",
    );
    const places = faults.map(({ segments }) => segments.slice(-2).join("."));
    assert.ok(places.includes("fixed.beam"));
    assert.ok(places.includes("fixed.oarLength"));
    // A scull of no length has no blade beyond its lock either.
    assert.deepEqual(
      faults
        .filter(({ segments }) => segments.at(-2) === "constraints")
        .map(({ reason }) => reason.includes("The blade stands outboard of the lock.")),
      [true],
    );
    assert.equal(faults.length, 3);
  });
});
