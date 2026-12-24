import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { LIGHT_INPUTS } from "../../../executable/cases/internal/LIGHT_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import {
  prepareStationery,
  stationerySite,
} from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeFireTorch } from "../equipment/AutoMovieArchetypeFireTorch";
import { AutoMovieArchetypeLantern } from "../equipment/AutoMovieArchetypeLantern";
import { AutoMovieArchetypeCandle } from "./AutoMovieArchetypeCandle";
import { AutoMovieArchetypeLight } from "./AutoMovieArchetypeLight";
import { AutoMovieArchetypePendantLamp } from "./AutoMovieArchetypePendantLamp";
import { AutoMovieArchetypeStandingLamp } from "./AutoMovieArchetypeStandingLamp";

/** The family that declares each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeLight.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  candle: (seed) =>
    AutoMovieArchetypeCandle.create(
      {
        location: {
          file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
          line: 30,
          column: 5,
        },
        ...LIGHT_INPUTS.candle,
      },
      seed,
    ),
  fireTorch: (seed) =>
    AutoMovieArchetypeFireTorch.create(
      {
        location: {
          file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
          line: 42,
          column: 5,
        },
        ...LIGHT_INPUTS.fireTorch,
      },
      seed,
    ),
  pendant: (seed) =>
    AutoMovieArchetypePendantLamp.create(
      {
        location: {
          file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
          line: 54,
          column: 5,
        },
        ...LIGHT_INPUTS.pendant,
      },
      seed,
    ),
  tableLamp: (seed) =>
    AutoMovieArchetypeStandingLamp.create(
      {
        location: {
          file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
          line: 66,
          column: 5,
        },
        ...LIGHT_INPUTS.tableLamp,
      },
      seed,
    ),
  floorLamp: (seed) =>
    AutoMovieArchetypeStandingLamp.create(
      {
        location: {
          file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
          line: 78,
          column: 5,
        },
        ...LIGHT_INPUTS.floorLamp,
      },
      seed,
    ),
  lantern: (seed) =>
    AutoMovieArchetypeLantern.create(
      {
        location: {
          file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
          line: 90,
          column: 5,
        },
        ...LIGHT_INPUTS.lantern,
      },
      seed,
    ),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeLight.KINDS,
      (kind, seed) =>
        AutoMovieArchetypeLight.create(
          {
            location: {
              file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
              line: 108,
              column: 9,
            },
            ...LIGHT_INPUTS[kind],
          },
          seed,
        ),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(
      AutoMovieArchetypeLight.BANDS,
      (kind, dimensions) =>
        AutoMovieArchetypeLight.create(
          {
            location: {
              file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
              line: 129,
              column: 9,
            },
            ...LIGHT_INPUTS[kind],
            ...dimensions,
          },
          1,
        ),
    ),
    [],
  );
});

test("refuses missing or nonpositive required measurements independently, naming each", (): void => {
  for (const kind of AutoMovieArchetypeLight.KINDS) {
    const declaration = OWN[kind](1);
    for (const field of Object.keys(LIGHT_INPUTS[kind])) {
      if (field === "kind") continue;
      for (const value of [undefined, 0]) {
        const invalid = compiler.model.compile({
          ...declaration,
          draw: {
            ...declaration.draw,
            fixed: { ...declaration.draw.fixed, [field]: value },
          },
        });
        assert.ok(
          !invalid.success &&
            invalid.errors.some(({ segments }) => segments.includes(field)),
          `${kind}.${field}=${String(value)}`,
        );
      }
    }
  }
});

test("refuses impossible fire-torch head and lantern fount or bail fits", (): void => {
  const overHead = compiler.model.compile(
    AutoMovieArchetypeFireTorch.create({
      location: {
        file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
        line: 169,
        column: 5,
      },
      ...LIGHT_INPUTS.fireTorch,
      headLength: LIGHT_INPUTS.fireTorch.length,
    }),
  );
  assert.ok(
    !overHead.success &&
      overHead.errors.some(({ segments }) => segments.includes("headLength")),
    "fire torch head must leave positive shaft length",
  );

  const overFount = compiler.model.compile(
    AutoMovieArchetypeLantern.create({
      location: {
        file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
        line: 185,
        column: 5,
      },
      ...LIGHT_INPUTS.lantern,
      fount: 0.25,
    }),
  );
  assert.ok(!overFount.success, "fount and globe must fit within overall height");

  const overWire = compiler.model.compile(
    AutoMovieArchetypeLantern.create({
      location: {
        file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
        line: 198,
        column: 5,
      },
      ...LIGHT_INPUTS.lantern,
      wire: 0.5,
    }),
  );
  assert.ok(
    !overWire.success &&
      overWire.errors.some(({ segments }) => segments.includes("wire")),
    "bail wire must be thinner than the bail is high",
  );
});

test("hands out each kind's own family and builds through it", (): void => {
  assert.deepEqual(
    { ...AutoMovieArchetypeLight.PRODUCERS },
    {
      candle: AutoMovieArchetypeCandle.create,
      fireTorch: AutoMovieArchetypeFireTorch.create,
      pendant: AutoMovieArchetypePendantLamp.create,
      tableLamp: AutoMovieArchetypeStandingLamp.create,
      floorLamp: AutoMovieArchetypeStandingLamp.create,
      lantern: AutoMovieArchetypeLantern.create,
    },
  );
});

test("keeps the fire torch grip clear below the burning head and puts light at the top", (): void => {
  const torch = prepareStationery(
    AutoMovieArchetypeFireTorch.create({
      location: {
        file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
        line: 217,
        column: 5,
      },
      ...LIGHT_INPUTS.fireTorch,
    }),
  );
  const shaft = archetypeExtent(torch.reader, "y", ["shaft"]);
  const head = archetypeExtent(torch.reader, "y", ["head"]);
  const grip = stationerySite(torch.model, "grip");
  const light = stationerySite(torch.model, "light");
  const held: number =
    LIGHT_INPUTS.fireTorch.length - LIGHT_INPUTS.fireTorch.headDiameter;
  assert.ok(Math.abs(shaft.low) <= 1e-12, "shaft rests on Y zero");
  assert.ok(Math.abs(shaft.high - held) <= 1e-12, "shaft ends beneath head");
  assert.ok(Math.abs(head.low - shaft.high) <= 1e-12, "head starts at shaft top");
  assert.ok(
    Math.abs(head.high - LIGHT_INPUTS.fireTorch.length) <= 1e-12,
    "head reaches overall length",
  );
  assert.ok(
    Math.abs(grip.frame.translation.y - held / 2) <= 1e-12,
    "grip centres on clear shaft",
  );
  assert.ok(Math.abs((grip.length ?? 0) - held) <= 1e-12, "grip spans clear shaft");
  assert.ok(
    grip.frame.translation.y + (grip.length ?? 0) / 2 <= head.low + 1e-12,
    "grip stays clear of burning head",
  );
  assert.ok(
    Math.abs(light.frame.translation.y - LIGHT_INPUTS.fireTorch.length) <= 1e-12,
    "light socket sits at head top",
  );
  assert.ok(
    Math.abs(
      AutoMovieGeometryQuaternion.rotateVector(light.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }).y - 1,
    ) <= 1e-12,
    "light socket points upward",
  );
});

test("sizes a fire torch and its head as its author says", (): void => {
  for (const sizes of [
    { length: 0.4, diameter: 0.025, headDiameter: 0.06, headLength: 0.12, mass: 0.3 },
    { length: 0.9, diameter: 0.04, headDiameter: 0.1, headLength: 0.05, mass: 1.4 },
    { length: 1.6, diameter: 0.05, headDiameter: 0.09, headLength: 0.3, mass: 2.8 },
  ]) {
    const torch = prepareStationery(
      AutoMovieArchetypeFireTorch.create({
        location: {
          file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
          line: 290,
          column: 7,
        },
        ...sizes,
      }),
    );
    const head = archetypeExtent(torch.reader, "y", ["head"]);
    const wide = archetypeExtent(torch.reader, "x", ["head"]).size;
    const shaft = archetypeExtent(torch.reader, "x", ["shaft"]).size;
    assert.ok(Math.abs(head.high - sizes.length) <= 1e-12, "overall length");
    assert.ok(Math.abs(head.size - sizes.headLength) <= 1e-12, "head length");
    assert.ok(Math.abs(wide - sizes.headDiameter) <= 1e-9, "head diameter");
    assert.ok(Math.abs(shaft - sizes.diameter) <= 1e-9, "shaft diameter");
    assert.ok(Math.abs(torch.model.properties!.mass - sizes.mass) <= 1e-12, "mass");
    assert.ok(
      Math.abs(
        stationerySite(torch.model, "grip").length! -
          (sizes.length - sizes.headLength),
      ) <= 1e-12,
      "bare shaft",
    );
  }
});

test("responds to authored lantern fount and wire dimensions and keeps contacts on their carriers", (): void => {
  const fount: number = 0.08;
  const wire: number = 0.005;
  const lantern = prepareStationery(
    AutoMovieArchetypeLantern.create({
      location: {
        file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
        line: 267,
        column: 5,
      },
      fount,
      wire,
    }),
  );
  const fountExtent = archetypeExtent(lantern.reader, "y", ["fount"]);
  const globeExtent = archetypeExtent(lantern.reader, "y", ["globe"]);
  const grip = stationerySite(lantern.model, "grip");
  const hook = stationerySite(lantern.model, "hook");
  const light = stationerySite(lantern.model, "light");
  const bailTop: number = 16 * 0.0254;
  assert.ok(Math.abs(fountExtent.high - fount) <= 1e-12, "fount uses authored height");
  assert.ok(Math.abs(globeExtent.low - fount) <= 1e-12, "globe sits on fount");
  assert.ok(Math.abs((grip.aperture ?? 0) - wire) <= 1e-12, "grip aperture uses authored wire");
  assert.ok(
    Math.abs(grip.frame.translation.y - (bailTop - wire / 2)) <= 1e-12,
    "grip centres on bail wire",
  );
  assert.ok(
    Math.abs(hook.frame.translation.y - grip.frame.translation.y) <= 1e-12,
    "hook shares bail centre",
  );
  assert.ok(Math.abs(light.frame.translation.y - fount) <= 1e-12, "burner light sits on fount");
});

/** A specimen of each kind that has a published product, in its own sizes. */
const SPECIMENS: {
  readonly [K in "pendant" | "tableLamp" | "floorLamp" | "lantern"]: Extract<
    AutoMovieArchetypeLight.IParams,
    { kind: K }
  >;
} = {
  pendant: {
    location: {
      file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
      line: 296,
      column: 5,
    },
    kind: "pendant",
    size: "specimen",
    height: 0.18,
    shade: 0.3,
    cord: 0.9,
    wire: 0.008,
    wall: 0.002,
    mass: 0.9,
  },
  tableLamp: {
    location: {
      file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
      line: 313,
      column: 5,
    },
    kind: "tableLamp",
    size: "specimen",
    overall: 0.6,
    stem: 0.48,
    base: 0.2,
    height: 0.22,
    shade: 0.35,
    shadeMass: 0.3,
    plate: 0.02,
    post: 0.016,
    wall: 0.002,
    mass: 1.9,
  },
  floorLamp: {
    location: {
      file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
      line: 333,
      column: 5,
    },
    kind: "floorLamp",
    size: "specimen",
    overall: 1.7,
    stem: 1.5,
    base: 0.32,
    height: 0.4,
    shade: 0.5,
    shadeMass: 0.6,
    plate: 0.025,
    post: 0.02,
    wall: 0.0015,
    mass: 5,
  },
  lantern: {
    location: {
      file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
      line: 353,
      column: 5,
    },
    kind: "lantern",
    size: "specimen",
    overall: 0.36,
    bail: 0.5,
    base: 0.17,
    height: 0.18,
    shade: 0.1,
    crown: 0.07,
    wall: 0.003,
    fount: 0.09,
    wire: 0.004,
    mass: 1.4,
  },
};

test("leaves the light in a hollow open to where it shines, in the product and the specimen", (): void => {
  for (const kind of ["pendant", "tableLamp", "floorLamp", "lantern"] as const)
    for (const declaration of [
      OWN[kind](1),
      AutoMovieArchetypeLight.create(SPECIMENS[kind]),
    ]) {
      const publication = requireArchetypeFixture(compiler.model.compile(declaration));
      const { model } = publication;
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, {
          tables: ["extent", "crossings"],
          sites: [],
        }),
      );
      const size = model.dimensions;
      const light = stationerySite(model, "light").frame.translation;
      const part: string = kind === "lantern" ? "globe" : "shade";
      const height = archetypeExtent(reader, "y", [part]);
      // A ray from the axis, off every facet edge, leaves a hollow wall through
      // its inner and its outer face, and a solid through one face only.
      const middle: number = (height.low + height.high) / 2;
      const { count } = requireArchetypeFixture(
        reader.read({
          type: "crossings",
          state: {},
          parts: [part],
          from: { at: { y: middle } },
          to: { at: { x: size.shade!, y: middle, z: 0.41 * size.shade! } },
        }),
      );
      assert.equal(count, 2, `${kind} ${part} is a wall round a hollow`);
      assert.ok(
        light.y >= height.low - 1e-9 && light.y <= height.high + 1e-9,
        `${kind} light is inside the ${part}`,
      );
      assert.ok(
        Math.hypot(light.x, light.z) < 0.5 * size.shade! - size.wall!,
        `${kind} light is off the wall`,
      );
      const others: string[] =
        kind === "pendant" ? ["lid"] : kind === "lantern" ? ["cap"] : [];
      for (const other of others)
        assert.ok(
          archetypeExtent(reader, "y", [other]).low >= light.y - 1e-9,
          `${kind} ${other} closes the ${part} above the light`,
        );
    }
});

test("takes every size of a specimen, and refuses one without a size or with parts that do not fit", (): void => {
  for (const [kind, specimen] of Object.entries(SPECIMENS)) {
    const { size: _size, kind: _kind, location: _location, ...sizes } = specimen;
    const { model } = prepareStationery(AutoMovieArchetypeLight.create(specimen));
    for (const [name, value] of Object.entries(sizes)) {
      assert.equal(model.dimensions[name], value, `${kind} ${name}`);
      const missing = compiler.model.compile(
        AutoMovieArchetypeLight.create({
          ...specimen,
          [name]: undefined,
        } as AutoMovieArchetypeLight.IParams),
      );
      assert.ok(
        !missing.success &&
          missing.errors.some(({ segments }) => segments.includes(name)),
        `${kind} without ${name}`,
      );
    }
  }
  for (const [params, reason] of [
    [{ ...SPECIMENS.tableLamp, stem: 0.3 }, "reaches into the shade"],
    [{ ...SPECIMENS.tableLamp, stem: 0.7 }, "below the shade's upper rim"],
    [{ ...SPECIMENS.tableLamp, height: 0.59 }, "above the base plate"],
    [{ ...SPECIMENS.floorLamp, shade: 0.02 }, "inside the hollow shade"],
    [{ ...SPECIMENS.floorLamp, shadeMass: 6 }, "part of the lamp's mass"],
    [{ ...SPECIMENS.pendant, wall: 0.2 }, "enters a hollow shade"],
    [{ ...SPECIMENS.tableLamp, spoke: 0.016 }, "thinner than the stem"],
    [{ ...SPECIMENS.lantern, bail: 0.362 }, "bail enters"],
    [{ ...SPECIMENS.lantern, base: 0.102 }, "bailLeft enters"],
    [{ ...SPECIMENS.lantern, crown: 0.168 }, "bailLeft enters"],
    [{ ...SPECIMENS.lantern, tube: 0.034 }, "tubeLeft enters"],
    [{ ...SPECIMENS.lantern, lift: 0.04 }, "stays in the ring"],
    [{ ...SPECIMENS.lantern, wall: 0.04 }, "hollow at its top"],
  ] as const) {
    const refused = compiler.model.compile(AutoMovieArchetypeLight.create(params));
    assert.ok(
      !refused.success &&
        refused.errors.some((error) => error.reason.includes(reason)),
      `${params.kind}: ${reason}`,
    );
  }
});

test("swings the pendant as one piece until its shade meets the ceiling, and folds the lantern's bail to the floor", (): void => {
  for (const declaration of [
    OWN.pendant(1),
    AutoMovieArchetypeLight.create(SPECIMENS.pendant),
    // A short cord under a wide shade meets the ceiling early.
    AutoMovieArchetypeLight.create({ ...SPECIMENS.pendant, cord: 0.1, shade: 0.6 }),
  ]) {
    const pendant = prepareStationery(declaration, true);
    const reach: number = pendant.model.dimensions.cord!;
    for (const joint of ["swayX", "swayZ"] as const) {
      const { travel, reverse } = stationerySite(pendant.model, joint);
      assert.ok(travel !== undefined && reverse !== undefined && travel < 90);
      assert.ok(Math.abs(travel - reverse) <= 1e-6, `${joint} swings alike to both sides`);
      for (const turn of [travel, -reverse]) {
        const state = { [joint]: [turn] };
        const along = joint === "swayX" ? "z" : "x";
        const cord = archetypeExtent(pendant.reader, along, ["cord"], state);
        assert.ok(
          cord.size >= reach * Math.sin((travel * Math.PI) / 180),
          `${joint} ${turn} swings the cord`,
        );
        assert.ok(
          Math.abs(archetypeExtent(pendant.reader, "y", ["shade"], state).high) <= 1e-6,
          `${joint} ${turn} ends at the ceiling`,
        );
      }
    }
  }

  // An author's stiff lamp swings less, and never through the ceiling.
  const stiff = prepareStationery(
    AutoMovieArchetypeLight.create({ ...SPECIMENS.pendant, sway: 25 }),
    true,
  );
  for (const joint of ["swayX", "swayZ"] as const) {
    const { travel, reverse } = stationerySite(stiff.model, joint);
    assert.equal(travel, 25);
    assert.equal(reverse, 25);
    assert.ok(
      archetypeExtent(stiff.reader, "y", ["shade"], { [joint]: [25] }).high < 0,
      `${joint} stays under the ceiling`,
    );
  }
  for (const [sway, reason] of [
    [85, "leaves the shade under the ceiling"],
    [90, "swings below the ceiling"],
    [0, "swings below the ceiling"],
  ] as const) {
    const refused = compiler.model.compile(
      AutoMovieArchetypeLight.create({ ...SPECIMENS.pendant, sway }),
    );
    assert.ok(
      !refused.success &&
        refused.errors.some((error) => error.reason.includes(reason)),
      `sway ${sway}`,
    );
  }

  const lantern = prepareStationery(OWN.lantern(1), true);
  const travel: number = stationerySite(lantern.model, "bail").travel!;
  assert.ok(travel > 90 && travel < 180, `bail turns ${travel}`);
  // A round wire lies on the floor where its axis is half its thickness up.
  const fallen = requireArchetypeFixture(
    lantern.reader.read({ type: "pose", state: { bail: [travel] } }),
  ).parts.find(({ id }) => id === "bail");
  assert.ok(fallen?.transform, "the bail is a placed part");
  assert.ok(
    Math.abs(fallen.transform.translation.y - lantern.model.dimensions.wire! / 2) <= 1e-6,
    "the bail lies on the floor",
  );
  assert.ok(
    archetypeExtent(lantern.reader, "z", ["bail"], { bail: [travel] }).high <
      archetypeExtent(lantern.reader, "z", ["fount"]).low,
    "behind the fount",
  );
});

test("lifts the lantern's globe and cap off the burner between tubes that stay", (): void => {
  for (const declaration of [
    OWN.lantern(1),
    AutoMovieArchetypeLight.create({ ...SPECIMENS.lantern, tube: 0.016, lift: 0.03 }),
  ]) {
    const { model, reader } = prepareStationery(declaration, true);
    const size = model.dimensions;
    const { travel } = stationerySite(model, "lift");
    assert.equal(travel, size.lift);
    const height = (part: string, lift: number) =>
      archetypeExtent(reader, "y", [part], { lift: [lift] });
    for (const part of ["globe", "cap", "lever"])
      assert.ok(
        Math.abs(height(part, travel!).low - height(part, 0).low - travel!) <= 1e-9,
        `${part} rises by the lift`,
      );
    for (const part of ["tubeLeft", "tubeRight", "collar"])
      assert.deepEqual(height(part, travel!), height(part, 0), `${part} stays`);
    assert.ok(
      height("cap", travel!).low < height("collar", 0).low + 1e-9,
      "the lifted cap still fills the ring",
    );
    for (const side of ["Left", "Right"]) {
      const tube = archetypeExtent(reader, "y", [`tube${side}`]);
      assert.ok(Math.abs(tube.low - size.fount!) <= 1e-9, "a tube stands on the fount");
      assert.ok(
        Math.abs(tube.high - height("collar", 0).high) <= 1e-9,
        "a tube reaches the ring",
      );
      assert.ok(
        Math.abs(archetypeExtent(reader, "z", [`tube${side}`]).size - size.tube!) <= 1e-4,
        "a tube is as thick as its author says",
      );
    }
  }
});

test("carries a standing lamp's shade on wires of the author's thickness", (): void => {
  for (const [spoke, expected] of [
    [undefined, 0.003],
    [0.005, 0.005],
  ] as const) {
    const lamp = prepareStationery(
      AutoMovieArchetypeLight.create({ ...SPECIMENS.tableLamp, spoke }),
    );
    assert.equal(lamp.model.dimensions.spoke, expected);
    assert.ok(
      Math.abs(archetypeExtent(lamp.reader, "y", ["spoke-0"]).size - expected) <= 1e-4,
      "the wire is that thick",
    );
  }
  for (const spokes of [2, 5]) {
    const lamp = prepareStationery(
      AutoMovieArchetypeLight.create({ ...SPECIMENS.floorLamp, spokes }),
    );
    assert.equal(
      lamp.model.parts.filter(({ id }) => id.startsWith("spoke-")).length,
      spokes,
    );
  }
});

test("holds a standing lamp by its free stem and stands a wick out of the candle", (): void => {
  for (const kind of ["tableLamp", "floorLamp"] as const) {
    const lamp = prepareStationery(OWN[kind](1));
    const grip = stationerySite(lamp.model, "grip");
    const base = archetypeExtent(lamp.reader, "y", ["base"]);
    const shade = archetypeExtent(lamp.reader, "y", ["shade"]);
    assert.equal(grip.aperture, lamp.model.dimensions.post, `${kind} stem`);
    assert.ok(
      Math.abs((grip.length ?? 0) - (shade.low - base.high)) <= 1e-9,
      `${kind} free run`,
    );
    assert.ok(
      Math.abs(grip.frame.translation.y - (shade.low + base.high) / 2) <= 1e-9,
      `${kind} at its middle`,
    );
  }
  const candle = prepareStationery(OWN.candle(1));
  const wax = archetypeExtent(candle.reader, "y", ["shaft"]);
  const wick = archetypeExtent(candle.reader, "y", ["wick"]);
  assert.ok(Math.abs(wick.low - wax.high) <= 1e-12, "the wick starts at the wax");
  assert.ok(
    Math.abs(stationerySite(candle.model, "light").frame.translation.y - wick.high) <=
      1e-12,
    "the flame stands on the wick",
  );
  const bare = compiler.model.compile(
    AutoMovieArchetypeCandle.create({
      location: {
        file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
        line: 505,
        column: 5,
      },
      ...LIGHT_INPUTS.candle,
      wick: LIGHT_INPUTS.candle.length,
    }),
  );
  assert.ok(
    !bare.success && bare.errors.some(({ segments }) => segments.includes("wick")),
    "a wick as long as the candle leaves no wax",
  );
});

test("keeps sourced floor-lamp shade mass and authored table-lamp and pendant masses", (): void => {
  const floor = prepareStationery(OWN.floorLamp(1));
  assert.ok(floor.model.properties !== null);
  assert.ok(Math.abs(floor.model.properties.mass - (3.06 + 0.49)) <= 1e-9);
  assert.equal(floor.model.dimensions.shadeMass, 0.49);

  const table = prepareStationery(
    AutoMovieArchetypeStandingLamp.create({
      location: {
        file: "src/models/props/household/AutoMovieArchetypeLight.test.ts",
        line: 304,
        column: 5,
      },
      kind: "tableLamp",
      mass: 0.75,
    }),
  );
  assert.ok(table.model.properties !== null);
  assert.ok(Math.abs(table.model.properties.mass - 0.75) <= 1e-9);

  const pendant = prepareStationery(OWN.pendant(1));
  const light = stationerySite(pendant.model, "light");
  assert.ok(
    Math.abs(
      AutoMovieGeometryQuaternion.rotateVector(light.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }).y + 1,
    ) <= 1e-12,
    "pendant light points downward",
  );
});
