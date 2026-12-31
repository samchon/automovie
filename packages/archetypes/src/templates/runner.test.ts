import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieArchetypeContact,
  AutoMovieArchetypePart,
  AutoMovieArchetypeGurney,
  AutoMovieArchetypeRickshaw,
  AutoMovieArchetypeRunner,
  AutoMovieArchetypeWheelModule,
} from "../index";
import { declareCartPart } from "../internal/part-templates/land/declareCartPart";
import { declareGurneyPart } from "../internal/part-templates/furniture/declareGurneyPart";
import { declarePairedAxlePart } from "../internal/part-templates/declarePairedAxlePart";
import { assertNear } from "../internal/test/archetypes/assertNear";
import { assertTriple } from "../internal/test/archetypes/assertTriple";
import { readPart } from "../internal/test/archetypes/readPart";
import { comparePartProducts } from "../internal/test/part-changes/comparePartProducts";
import { readPartProducts } from "../internal/test/part-changes/readPartProducts";

const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const axleTurn = [0, 0, -Math.SQRT1_2, Math.SQRT1_2] as const;
const DROP = 0.08;
const TRAIL = 0.03;
const RADIUS = 0.05;
const KG = 0.35;

function wheelPart(kg = KG) {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "cylinder", radius: RADIUS, height: 0.03 },
      material: "rubber", weight: { type: "measured", kg },
    },
    ports: {
      seat: { frame, accepts: "base" },
      hub: { frame, accepts: "both" },
      tread: { frame: { ...frame, xyz: [RADIUS, 0, 0] }, accepts: "both" },
    },
  });
}

function caster(trail = TRAIL) {
  return AutoMovieArchetypeRunner.part({
    base: "carrier",
    body: AutoMovieArchetypePart.frame({ kingpin: { frame, accepts: "support" } }),
    gear: {
      wheel: {
        part: wheelPart(), at: AutoMovieArchetypePart.ref("carrier", "kingpin"),
        demand: { mount: "seat" },
        publish: { ports: { middle: "hub", mark: "tread" } },
        joinName: "roll", joint: { type: "hinge", range: "endless" },
        steer: {
          name: "steer", range: "endless",
          axle: { xyz: [0, -DROP, -trail] as const, xyzw: axleTurn },
        },
      },
    },
  });
}

function steeredPair() {
  const slot = (side: "left" | "right", follows: boolean) => ({
    part: wheelPart(), at: AutoMovieArchetypePart.ref("frame", side),
    demand: { mount: "seat" },
    publish: { ports: { [side + "Middle"]: "hub", [side + "Mark"]: "tread" } },
    joinName: side + "Roll", joint: { type: "hinge" as const, range: "endless" as const },
    steer: {
      name: side + "Steer", range: [-30, 30] as const,
      axle: { xyz: [0, -DROP, -TRAIL] as const, xyzw: axleTurn },
      ...(follows ? { follows: { leader: "leftSteer", ratio: 1 } } : {}),
    },
  });
  return AutoMovieArchetypeRunner.part({
    base: "frame",
    body: AutoMovieArchetypePart.frame({
      left: { frame: { ...frame, xyz: [-0.4, 0, 0] }, accepts: "support" },
      right: { frame: { ...frame, xyz: [0.4, 0, 0] }, accepts: "support" },
    }),
    gear: { left: slot("left", false), right: slot("right", true) },
  });
}

function runner(count: number, mount = "socket") {
  const keys = Array.from({ length: count }, (_, i) => "p" + i);
  const body = AutoMovieArchetypePart.frame(Object.fromEntries(keys.map((key, i) =>
    [key, { frame: { ...frame, xyz: [i, 0, 0] }, accepts: "support" }])));
  const foot = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.2, depth: 0.1 },
      material: "wood", weight: { type: "measured", kg: 0.25 },
    },
    ports: { socket: { frame, accepts: "base" } },
    sites: { sole: AutoMovieArchetypeContact.of({ frame, shape: { type: "pad", width: 0.1, depth: 0.1 } }) },
  });
  return AutoMovieArchetypeRunner.part({
    base: "platform", body,
    gear: { feet: {
      part: AutoMovieArchetypePart.use(foot, { slot: { names: { ports: { mount }, sites: { step: "sole" } } } }),
      at: { copies: Object.fromEntries(keys.map((key) => [key, AutoMovieArchetypePart.ref("platform", key)])) },
      demand: { mount: "mount", sites: { step: { surface: "patch" } } },
      publish: { sites: { floor: "step" } },
    } },
  });
}

test("three unrelated fillings keep their own contacts", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [name, shape, ground, kg] of [
      ["ski", { type: "box", width: 0.1, height: 0.02, depth: 1.4 }, -0.01, 1.5],
      ["ball", { type: "sphere", radius: 0.08 }, -0.08, 0.6],
      ["post", { type: "tube", stations: [{ y: -0.4, outer: 0.04 }, { y: 0, outer: 0.04 }] }, -0.4, 3],
    ] as const) {
      const filling = AutoMovieArchetypePart.leaf({
        element: { shape, material: "wood", weight: { type: "measured", kg } },
        ports: { [name]: { frame, accepts: "base" } },
        sites: { [name]: { frame: { ...frame, xyz: [0, ground, 0] }, surface: { type: "point" } } },
      });
      const product = readPartProducts(compiler, AutoMovieArchetypeRunner.part({
        base: "deck", body: AutoMovieArchetypePart.frame({ mount: { frame, accepts: "support" } }),
        gear: { underneath: {
          part: AutoMovieArchetypePart.use(filling, { slot: { names: { ports: { top: name }, sites: { floor: name } } } }),
          demand: { mount: "top", sites: { floor: { surface: "point" } } },
          at: AutoMovieArchetypePart.ref("deck", "mount"), publish: { sites: { ground: "floor" } },
        } },
      }));
      assert.deepEqual(product.errors, []);
      assert.equal(product.weight?.mass, kg);
      assert.deepEqual(product.sites?.map(({ id, frame }) => [id, frame.translation.y]),
        [["ground", ground]]);
    }
  } finally {
    compiler.close();
  }
});

test("one gear definition serves four and eight keyed supports", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const n of [4, 8]) {
      const subject = runner(n);
      assert.deepEqual(Object.keys(subject.uses), ["platform", "feet"]);
      assert.equal(subject.uses.feet!.copies?.length, n);
      const product = readPartProducts(compiler, subject);
      assert.deepEqual(product.errors, []);
      assert.equal(product.weight?.mass, n / 4);
      assert.deepEqual(product.sites?.map(({ id, frame }) => [id, frame.translation.x]),
        Array.from({ length: n }, (_, i) => ["floor-p" + i, i]));
    }
  } finally {
    compiler.close();
  }
});

test("a filling without the port is reported at the slot", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const { errors } = readPartProducts(compiler, runner(1, "lost"));
    assert.ok(errors.some(({ path }) => path.endsWith("slot.demand.mount")), JSON.stringify(errors));
  } finally {
    compiler.close();
  }
});

for (const height of [0.04, -0.04])
  test(`compares both paired axles at carrier height ${height}`, () => {
    const compiler = new AutoMovieCompiler();
    try {
      const input = { track: 1.2, carrierHeight: height, steerRange: [-15, 15] } as const;
      const before = readPartProducts(compiler, declarePairedAxlePart(input));
      const after = readPartProducts(compiler, AutoMovieArchetypeWheelModule.pairedAxle(input));
      assert.equal(after.errors.length === 0, height > 0);
      if (height > 0) assert.ok(Math.abs(after.ports!.leftMark!.xyz[0] - 0.74) < 1e-9);
      for (const [field, changes] of Object.entries(comparePartProducts(before, after)))
        assert.deepEqual(changes, [], field);
    } finally {
      compiler.close();
    }
  });

test("compares Runner presets for a rickshaw and a gurney including refused dimensions", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const valid of [true, false]) {
      const cart = { spokes: valid ? 11 : 3.5 };
      const bed = { build: { lowest: valid ? 0.53 : 0.09 } };
      for (const [id, original, preset] of [
        ["rickshaw", declareCartPart({ kind: "rickshaw", ...cart }), AutoMovieArchetypeRickshaw.part(cart)],
        ["gurney", declareGurneyPart(bed), AutoMovieArchetypeGurney.part(bed)],
      ] as const) {
        const before = readPartProducts(compiler, original);
        const after = readPartProducts(compiler, preset);
        assert.equal(after.errors.length === 0, valid, id + JSON.stringify(after.errors));
        const nested = preset.uses["drawn"]?.part;
        const vehicle = nested?.type === "assembly" ? nested : preset;
        assert.ok(Object.values(vehicle.uses).some((use) => use.slot?.demand?.mount), id);
        for (const [field, changes] of Object.entries(comparePartProducts(before, after)))
          assert.deepEqual(changes, [], id + " " + field);
      }
    }
  } finally {
    compiler.close();
  }
});

test("a runner caster trails and drops its wheel while steering and rolling separately", () => {
  readPart(caster(), (r) => {
    const at = (steer: number) => r.port("middle", { steer }).at;
    r.stands("middle", [0, -DROP, -TRAIL]);
    assertTriple(at(0), [0, -DROP, -TRAIL], "caster at rest");
    assertTriple(at(90), [-TRAIL, -DROP, 0], "caster at a quarter turn");
    assertTriple(at(180), [0, -DROP, TRAIL], "caster at half a turn");
    for (const steer of [0, 90, 180]) assertNear(at(steer)[1], -DROP, `drop at ${steer}`);

    const restMark = r.port("mark").at;
    assertNear(Math.hypot(
      restMark[0] - at(0)[0], restMark[1] - at(0)[1], restMark[2] - at(0)[2],
    ), RADIUS, "tread mark radius");
    const rolled = r.port("mark", { roll: 90 }).at;
    assertTriple(r.port("middle", { roll: 90 }).at, [0, -DROP, -TRAIL], "roll keeps middle");
    assertNear(Math.hypot(
      rolled[0] - restMark[0], rolled[1] - restMark[1], rolled[2] - restMark[2],
    ), RADIUS * Math.SQRT2, "tread mark travels a quarter round");
    assertNear(rolled[1] - restMark[1], RADIUS, "tread mark turns round the axle");
  });
});

test("a runner caster without trail keeps its middle under steering", () => {
  readPart(caster(0), (r) => {
    for (const steer of [0, 45, 90, 180]) {
      assertTriple(r.port("middle", { steer }).at, [0, -DROP, 0], `trail-free caster at ${steer}`);
    }
  });
});

test("a runner steers two entries together and rolls each one alone", () => {
  readPart(steeredPair(), (r) => {
    const a = 20 * Math.PI / 180;
    const drift = [-TRAIL * Math.sin(a), 0, -TRAIL * Math.cos(a)] as const;
    assertNear(r.follows("rightSteer", "leftSteer", 20), 20, "followed steer");
    const left = r.port("leftMiddle", { leftSteer: 20 }).at;
    const right = r.port("rightMiddle", { leftSteer: 20 }).at;
    assertTriple(left, [-0.4 + drift[0], -DROP, drift[2]], "left steered middle");
    assertTriple(right, [0.4 + drift[0], -DROP, drift[2]], "right steered middle");

    const leftMark = r.port("leftMark", { leftSteer: 20 }).at;
    const rightMark = r.port("rightMark", { leftSteer: 20 }).at;
    const rightRest = r.port("rightMiddle", { leftRoll: 90, leftSteer: 20 }).at;
    const leftRest = r.port("leftMiddle", { leftRoll: 90, leftSteer: 20 }).at;
    assertTriple(leftRest, left, "left roll keeps its middle");
    assertTriple(rightRest, right, "left roll keeps the other middle");
    assert.ok(Math.hypot(
      r.port("leftMark", { leftRoll: 90, leftSteer: 20 }).at[0] - leftMark[0],
      r.port("leftMark", { leftRoll: 90, leftSteer: 20 }).at[1] - leftMark[1],
      r.port("leftMark", { leftRoll: 90, leftSteer: 20 }).at[2] - leftMark[2],
    ) > RADIUS, "left mark turns with its own roll");
    assertTriple(r.port("rightMark", { leftRoll: 90, leftSteer: 20 }).at, rightMark, "right mark stays");

    const leftUntouched = r.port("leftMark", { leftSteer: 20 }).at;
    const rightTurned = r.port("rightMark", { rightRoll: 90, leftSteer: 20 }).at;
    assert.ok(Math.hypot(
      rightTurned[0] - rightMark[0], rightTurned[1] - rightMark[1], rightTurned[2] - rightMark[2],
    ) > RADIUS, "right mark turns with its own roll");
    assertTriple(
      r.port("leftMark", { rightRoll: 90, leftSteer: 20 }).at, leftUntouched, "left mark stays",
    );
  });
});

test("a runner entry without steer gives the same declaration as before", () => {
  const body = AutoMovieArchetypePart.frame({ mount: { frame, accepts: "support" } });
  const foot = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.2, depth: 0.1 },
      material: "wood", weight: { type: "measured", kg: 0.25 },
    },
    ports: { socket: { frame, accepts: "base" } },
    sites: { sole: AutoMovieArchetypeContact.of({ frame, shape: { type: "pad", width: 0.1, depth: 0.1 } }) },
  });
  const actual = AutoMovieArchetypeRunner.part({
    base: "platform", body,
    gear: { feet: {
      part: foot, at: AutoMovieArchetypePart.ref("platform", "mount"), demand: { mount: "socket" },
      publish: { sites: { floor: "sole" } },
    } },
  });
  assert.deepEqual(actual, AutoMovieArchetypePart.assemble({
    base: "platform",
    uses: {
      platform: AutoMovieArchetypePart.use(body),
      feet: AutoMovieArchetypePart.use(foot, { slot: { demand: { mount: "socket" } } }),
    },
    joins: { feet: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("platform", "mount"), AutoMovieArchetypePart.ref("feet", "socket")) },
    ports: {}, controls: {}, sites: { floor: AutoMovieArchetypePart.ref("feet", "sole") }, bands: {},
  }));
});

test("a runner fork adds mass and turns with the stated steer control", () => {
  const fork = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.04, height: 0.1, depth: 0.03 },
      material: "steel", weight: { type: "measured", kg: 0.2 },
    },
    ports: {
      top: { frame, accepts: "base" },
      rest: { frame: { ...frame, xyz: [0.1, 0, 0] }, accepts: "both" },
    },
    sites: { rest: { frame: { ...frame, xyz: [0.1, 0, 0] }, surface: { type: "point" } } },
  });
  const withFork = AutoMovieArchetypeRunner.part({
    base: "carrier",
    body: AutoMovieArchetypePart.frame({ kingpin: { frame, accepts: "support" } }),
    gear: {
      wheel: {
        part: wheelPart(), at: AutoMovieArchetypePart.ref("carrier", "kingpin"),
        demand: { mount: "seat" },
        publish: { ports: { middle: "hub", mark: "tread" } },
        joinName: "roll", joint: { type: "hinge", range: "endless" },
        steer: {
          name: "kingpinSteer", range: "endless",
          axle: { xyz: [0, -DROP, -TRAIL] as const, xyzw: axleTurn },
          fork: { part: fork, mount: "top", publish: { ports: { footRest: "rest" }, sites: { footRest: "rest" } } },
        },
      },
    },
  });
  readPart(withFork, (r) => {
    assertNear(r.weigh().mass, KG + 0.2, "fork mass");
    for (const steer of [0, 90, 180]) {
      assertTriple(
        r.port("middle", { kingpinSteer: steer }).at,
        [
          -TRAIL * Math.sin(steer * Math.PI / 180),
          -DROP,
          -TRAIL * Math.cos(steer * Math.PI / 180),
        ],
        `forked wheel at ${steer}`,
      );
    }
    assert.ok(r.sites().includes("footRest"));
    assertTriple(r.port("footRest", { kingpinSteer: 90 }).at, [0, 0, -0.1], "fork site turns");
    r.stands("footRest", [0.1, 0, 0]);
  });
  readPart(caster(), (r) => assertNear(r.weigh().mass, KG, "wheel alone"));
});

test("a runner gear without its stated mount reports the slot and keeps the other gear", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const slot = (mount: string, name: string, kg = KG) => ({
      part: wheelPart(kg), at: AutoMovieArchetypePart.ref("frame", "left"),
      demand: { mount },
      publish: { ports: { [name]: "hub" } },
      joinName: name + "Roll",
    });
    const part = AutoMovieArchetypeRunner.part({
      base: "frame",
      body: AutoMovieArchetypePart.frame({ left: { frame, accepts: "support" } }),
      gear: {
        broken: {
          ...slot("absent", "broken"),
          steer: {
            name: "brokenSteer", range: "endless" as const,
            axle: { xyz: [0, -DROP, -TRAIL] as const, xyzw: axleTurn },
          },
          joint: { type: "hinge" as const, range: "endless" as const },
        },
        good: { ...slot("seat", "good"), publish: { ports: { goodMiddle: "hub" } } },
      },
    });
    const product = readPartProducts(compiler, part);
    assert.ok(product.errors.some(({ path }) => path.endsWith("slot.demand.mount")), JSON.stringify(product.errors));
    const assembled = AutoMovieGeometryModel.assemblePart({ id: "thing", root: AutoMovieArchetypePart.use(part) });
    assert.equal(assembled.success, false);
    assert.ok(assembled.value);
    const parts = assembled.value.model.parts.map(({ id }) => id);
    assert.ok(parts.some((id) => id.startsWith("good:") || id.startsWith("good[")),
      "the other gear stays among " + parts.join(", "));
  } finally {
    compiler.close();
  }
});
