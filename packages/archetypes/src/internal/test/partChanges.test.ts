import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeWheelHub } from "../../models/vehicles/land/AutoMovieArchetypeWheelHub";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { IPartComparison } from "./part-changes/IPartComparison";
import type { IPartProducts } from "./part-changes/IPartProducts";
import { comparePartProducts } from "./part-changes/comparePartProducts";
import { fillUse } from "./part-changes/fillUse";
import { listChangedProducts } from "./part-changes/listChangedProducts";
import { listIdleInputs } from "./part-changes/listIdleInputs";
import { listJointStops } from "./part-changes/listJointStops";
import { listMirrorMisses } from "./part-changes/listMirrorMisses";
import { listValueFaults } from "./part-changes/listValueFaults";
import { nameInput } from "./part-changes/nameInput";
import { omitUse } from "./part-changes/omitUse";
import { readPartProducts } from "./part-changes/readPartProducts";
import { turnParent } from "./part-changes/turnParent";

type Measure = IStandingBodies.Measure;
type Triple = readonly [number, number, number];

const POINT = { type: "point" } as const;
const SEAT = {
  type: "squeeze", area: 0.01, readings: [{ load: 40, depth: 0.01 }], greatest: 0.02, source: "A test pad.",
} as const;

/** A post with an arm that turns about it and has a handle at its end. */
function arm({
  length = 0.8, thickness = 0.04, turn = PART_FRAMES.IDENTITY, slide = false, color = "#997733",
  soft = true, relation = true, outcome = true,
}: {
  readonly length?: Measure;
  readonly thickness?: Measure;
  readonly turn?: IStandingBodies.Turn;
  readonly slide?: boolean;
  readonly color?: string;
  readonly soft?: boolean;
  readonly relation?: boolean;
  readonly outcome?: boolean;
} = {}): IAutoMoviePartAssembly {
  const wood = { material: "wood", weight: { type: "measured", kg: 1 } } as const;
  const part = declareStandingBodies({
    base: "post",
    bodies: {
      post: {
        solids: {
          block: { ...wood, color: "#444444", shape: { type: "box", width: 0.1, height: 0.2, depth: 0.1 } },
        },
      },
      arm: {
        solids: {
          beam: {
            ...wood,
            color,
            shape: { type: "box", width: length, height: thickness, depth: 0.04 },
            at: [MEASURE.times(0.5, length), 0.3, 0],
          },
          pad: {
            ...wood,
            color: "#222222",
            shape: { type: "box", width: 0.1, height: 0.04, depth: 0.1 },
            at: [MEASURE.times(0.5, length), 0.4, 0],
            ...(soft ? { yields: SEAT } : {}),
          },
        },
        sites: { handle: { at: [length, 0.3, 0], surface: POINT } },
      },
    },
    joints: {
      travel: slide
        ? { type: "slide", parent: "post", child: "arm", at: [0, 0.3, 0], turn: PART_FRAMES.Y_TO_POS_X, range: [0, 0.3] }
        : { type: "hinge", parent: "post", child: "arm", at: [0, 0.3, 0], turn, range: [0, 90] },
    },
    ...(relation
      ? { rig: { relations: [{ type: "apart", id: "clear", a: ["post/block"], b: ["arm/beam", "arm/pad"], gap: 0.05, tolerance: 0.001 }] } }
      : {}),
  });
  return outcome ? { ...part, flight: { outcome: { passLoss: 0.25 } } } : part;
}

/** Two arms that a mirror at `X = 0` exchanges. */
function pair(opposite: boolean): IAutoMoviePartAssembly {
  const body = (side: 1 | -1, name: string): IStandingBodies.IBody => ({
    solids: {
      beam: {
        material: "wood", color: "#997733", weight: { type: "measured", kg: 1 },
        shape: { type: "box", width: 0.4, height: 0.04, depth: 0.04 }, at: [side * 0.3, 0.3, 0],
      },
    },
    sites: { [`${name}Handle`]: { at: [side * 0.5, 0.3, 0], surface: POINT } },
  });
  return declareStandingBodies({
    base: "post",
    bodies: { post: {}, left: body(1, "left"), right: body(-1, "right") },
    joints: {
      leftTurn: { type: "hinge", parent: "post", child: "left", at: [0, 0.3, 0], range: [-90, 90] },
      rightTurn: { type: "hinge", parent: "post", child: "right", at: [0, 0.3, 0], range: [-90, 90] },
    },
    rig: {
      symmetries: [declareMirrorSymmetry(
        [["leftTurn", "rightTurn"], ["leftHandle", "rightHandle"]],
        opposite ? ["leftTurn", "rightTurn"] : [],
      )],
    },
  });
}

function withCompiler(run: (compiler: AutoMovieCompiler) => void): void {
  const compiler = new AutoMovieCompiler({ brands: types });
  try {
    run(compiler);
  } finally {
    compiler.close();
  }
}

const changed = (expected: IPartProducts, actual: IPartProducts) =>
  listChangedProducts(comparePartProducts(expected, actual));

function near(actual: readonly number[] | undefined, expected: Triple, label: string): void {
  assert.ok(
    actual !== undefined && expected.every((value, i) => Math.abs(actual[i]! - value) < 1e-9),
    `${label}: ${actual?.join(", ")} for ${expected.join(", ")}`,
  );
}

test("finds nothing between two readings of one part and reads it without a finding", () =>
  withCompiler((compiler) => {
    const first = readPartProducts(compiler, arm());
    const comparison = comparePartProducts(first, readPartProducts(compiler, arm()));
    assert.deepEqual(listChangedProducts(comparison), []);
    assert.equal(Object.keys(comparison).length, Object.keys(first).length);
    assert.deepEqual([first.errors, first.warnings], [[], []]);
    assert.deepEqual(Object.keys(first.ports!).sort(), ["base", "handle"]);
    assert.deepEqual(first.controls, { travel: 0 });
    assert.equal(first.weight?.mass, 3);
    assert.equal(first.outcome?.passLoss, 0.25);
    assert.equal(first.relations?.length, 1);
    assert.equal(Object.keys(first.yields!).length, 1);
  }));

test("rejects an input without an effect", () =>
  withCompiler((compiler) => {
    const input = { length: 0.8, thickness: 0.04 };
    const raised = { length: 1, thickness: 0.05 };
    assert.deepEqual(listIdleInputs(compiler, arm, input, raised), []);
    const deaf = ({ length }: typeof input) => arm({ length });
    assert.deepEqual(listIdleInputs(compiler, deaf, input, raised), ["thickness"]);
    // What does not depend on the thickness stays. The pad reaches higher than the beam.
    const before = readPartProducts(compiler, arm(input));
    const after = readPartProducts(compiler, arm({ ...input, thickness: 0.05 }));
    assert.deepEqual(changed(before, after), ["solids", "weight"]);
  }));

test("rejects a named size that differs from its number", () =>
  withCompiler((compiler) => {
    const literal = readPartProducts(compiler, arm({ length: 1 }));
    const good = readPartProducts(compiler, nameInput((length) => arm({ length }), "m", 1));
    assert.deepEqual(changed(literal, good), []);
    const wrong = readPartProducts(compiler, nameInput(
      (length) => arm({ length: typeof length === "number" ? length : MEASURE.plus(length, 0.01) }), "m", 1,
    ));
    const found = comparePartProducts(literal, wrong);
    assert.ok(listChangedProducts(found).includes("ports"));
    const [reach] = found.ports.filter(({ at }) => at === "handle.xyz.0");
    assert.deepEqual(reach, { at: "handle.xyz.0", expected: 1, actual: 1.01 });
  }));

/** Where the handle has to stand at both limits and in the middle, worked out by hand. */
const HALF = Math.SQRT1_2 * 0.8;
const TURNED: readonly Triple[] = [[0.8, 0.3, 0], [HALF, 0.3, -HALF], [0, 0.3, -0.8]];

test("rejects a joint about the wrong axis", () =>
  withCompiler((compiler) => {
    const follow = (part: IAutoMoviePartAssembly, stands: readonly Triple[]) => {
      const stops = Object.values(listJointStops(readPartProducts(compiler, part)));
      assert.equal(stops.length, 1);
      stops[0]!.forEach((travel, i) =>
        near(readPartProducts(compiler, part, { travel }).ports?.handle?.xyz, stands[i]!, `at ${travel}`));
    };
    follow(arm(), TURNED);
    follow(arm({ slide: true }), [[0.8, 0.3, 0], [0.95, 0.3, 0], [1.1, 0.3, 0]]);
    assert.throws(() => follow(arm({ turn: PART_FRAMES.Y_TO_POS_X }), TURNED), /at 45/);
    // A turned parent takes the axis with it: +X of the arm now points along -Z.
    const quarter = [0, Math.SQRT1_2, 0, Math.SQRT1_2] as const;
    follow(
      turnParent(arm(), { xyz: [1, 0, 0], xyzw: quarter }),
      [[1, 0.3, -0.8], [1 - HALF, 0.3, -HALF], [0.2, 0.3, 0]],
    );
  }));

test("rejects a mirrored pair with the wrong sign", () =>
  withCompiler((compiler) => {
    const state = { leftTurn: 30, rightTurn: 0 };
    assert.deepEqual(listMirrorMisses(compiler, pair(true), state), []);
    assert.deepEqual(listMirrorMisses(compiler, pair(false), state), ["mirror: leftHandle"]);
    // The use itself mirrored: the arm stands on the other side and turns the other way.
    const other: IAutoMoviePartUse = AutoMovieArchetypePart.use(arm(), { mirror: "x" });
    near(readPartProducts(compiler, other).ports?.handle?.xyz, [-0.8, 0.3, 0], "mirrored at rest");
    near(readPartProducts(compiler, other, { travel: 90 }).ports?.handle?.xyz, [0, 0.3, -0.8], "mirrored");
  }));

test("rejects a lost color", () =>
  withCompiler((compiler) => {
    const whole = readPartProducts(compiler, arm());
    const grey = comparePartProducts(whole, readPartProducts(compiler, arm({ color: "#997734" })));
    assert.deepEqual(listChangedProducts(grey), ["looks"]);
    assert.deepEqual(grey.looks.map(({ expected, actual }) => [expected, actual]), [["#997733", "#997734"]]);
  }));

test("rejects a lost soft part", () =>
  withCompiler((compiler) => {
    const found = changed(readPartProducts(compiler, arm()), readPartProducts(compiler, arm({ soft: false })));
    assert.ok(found.includes("yields"), found.join());
  }));

/** The arm under a draw that limits its length. */
function limited(length: number, limit: boolean): IAutoMoviePartUse {
  return AutoMovieArchetypePart.use(arm({ length: { dimension: "reach" } }), {
    draw: {
      family: "arm", units: { reach: "m" }, fixed: { reach: length },
      ...(limit
        ? { limits: { reach: { minimum: 0, maximum: 1, open: "minimum", unit: "m", source: "A test limit." } } }
        : {}),
    },
  });
}

test("rejects a dropped limit or relation", () =>
  withCompiler((compiler) => {
    const read = (part: IAutoMoviePartUse | IAutoMoviePartAssembly) => readPartProducts(compiler, part);
    assert.deepEqual(changed(read(limited(0.8, true)), read(limited(0.8, false))), ["limits"]);
    const [kept, dropped] = [read(limited(1.2, true)), read(limited(1.2, false))];
    assert.equal(kept.errors.length, 1);
    assert.deepEqual(changed(kept, dropped), ["limits", "errors"]);
    assert.deepEqual(changed(read(arm()), read(arm({ relation: false }))), ["relations"]);
  }));

test("a counted child keeps its own draw limits under the published use name", () =>
  withCompiler((compiler) => {
    const read = (limit: boolean) => readPartProducts(compiler, AutoMovieArchetypePart.assemble({
      base: "stand",
      flight: { use: "stand" },
      uses: { stand: AutoMovieArchetypePart.use(arm({ length: 0.5 })) },
      joins: {},
      ports: { base: AutoMovieArchetypePart.ref("stand", "base") },
      groups: [{
        count: { name: "arms", value: 1, least: 1, reason: "The stand carries an arm." },
        index: "arm",
        each: {
          uses: { "held{arm}": limited(0.8, limit) },
          joins: { "mount{arm}": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("stand", "handle"), AutoMovieArchetypePart.ref("held{arm}", "base")) },
          ports: { "grip{arm}": AutoMovieArchetypePart.ref("held{arm}", "handle") },
          controls: { "swing{arm}": AutoMovieArchetypePart.ref("held{arm}", "travel") },
        },
      }],
    }));
    const kept = read(true);
    const dropped = read(false);
    assert.deepEqual([kept.errors, dropped.errors], [[], []]);
    near(kept.ports?.grip0?.xyz, [1.3, 0.6, 0], "counted arm");
    assert.deepEqual(kept.controls, { swing0: 0 });
    assert.deepEqual(kept.limits, {
      "thing/held0": {
        limits: { reach: { minimum: 0, maximum: 1, open: "minimum", unit: "m", source: "A test limit." } },
      },
    });
    assert.deepEqual(dropped.limits, {});
    assert.deepEqual(changed(kept, dropped), ["limits"]);
  }));

test("rejects a dropped outcome of a flight", () =>
  withCompiler((compiler) => {
    const found = comparePartProducts(
      readPartProducts(compiler, arm()),
      readPartProducts(compiler, arm({ outcome: false })),
    );
    assert.deepEqual(listChangedProducts(found), ["outcome"]);
  }));

test("rejects a declaration that throws or leaves a piece out for a wrong value", () =>
  withCompiler((compiler) => {
    const faults = (make: (length: number) => IAutoMoviePartUse) => listValueFaults(compiler, make, 0.8, 1.2);
    assert.deepEqual(faults((length) => limited(length, true)), []);
    assert.deepEqual(faults((length) => {
      if (length > 1) throw new RangeError("too long");
      return limited(length, true);
    }), ["throws RangeError: too long"]);
    const silent = faults((length) => {
      const part = limited(length, false);
      return length > 1 ? { ...part, part: omitUse(arm({ length: 1 }), "arm/pad") } : part;
    });
    assert.ok(silent.some((fault) => /^lacks soft part/.test(fault)), silent.join());
    assert.equal(silent.at(-1), "tells nothing");
  }));

test("follows a filling of another size and takes an omitted part away with all of it", () =>
  withCompiler((compiler) => {
    const hold = AutoMovieArchetypePart.assemble({
      base: "stand",
      flight: { use: "stand" },
      uses: { stand: AutoMovieArchetypePart.use(arm({ length: 0.5 })), held: AutoMovieArchetypePart.use(arm()) },
      joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("stand", "handle"), AutoMovieArchetypePart.ref("held", "base")) },
      ports: { base: AutoMovieArchetypePart.ref("stand", "base"), grip: AutoMovieArchetypePart.ref("held", "handle") },
      sites: { grip: AutoMovieArchetypePart.ref("held", "handle") },
      controls: { swing: AutoMovieArchetypePart.ref("held", "travel") },
    });
    const own = readPartProducts(compiler, hold);
    near(own.ports?.grip?.xyz, [1.3, 0.6, 0], "own filling");
    const other = readPartProducts(compiler, fillUse(hold, "held", arm({ length: 0.6 })));
    near(other.ports?.grip?.xyz, [1.1, 0.6, 0], "shorter filling");
    assert.deepEqual(Object.keys(other.ports!), Object.keys(own.ports!));
    const bare = readPartProducts(compiler, omitUse(hold, "held"));
    for (const product of [own, other, bare])
      assert.equal(product.outcome?.passLoss, 0.25, "the stand still determines the flight");
    assert.deepEqual([bare.sites, bare.controls, bare.weight?.mass], [[], {}, 3]);
    assert.deepEqual(Object.keys(bare.ports!), ["base"]);
    assert.equal(bare.relations?.length, 1);
    assert.deepEqual([bare.errors, bare.warnings], [[], []]);
  }));

test("lets a replacement miss a feature by half a percent of that feature alone", () =>
  withCompiler((compiler) => {
    /** A box beside a wall whose size must not count. */
    const things = (width: number, x: number, wall: number) => declareStandingBodies({
      base: "ground",
      bodies: {
        ground: {
          solids: Object.fromEntries([["feature", width, x], ["wall", wall, 0]].map(([name, size, at]) => [name, {
            material: "wood", color: "#997733", weight: { type: "measured", kg: 1 } as const,
            shape: { type: "box", width: size as number, height: 0.1, depth: 0.1 } as const,
            at: [at as number, name === "wall" ? 5 : 0, 0] as const,
          }])),
          sites: { grip: { at: [x, 0, 0], surface: POINT } },
        },
      },
    });
    for (const wall of [1, 100]) {
      const own = readPartProducts(compiler, things(0.1, 2, wall));
      const missed = (width: number, x: number) => {
        const { solids, ports, sites } = comparePartProducts(
          own, readPartProducts(compiler, things(width, x, wall)), { approximate: true },
        );
        return [solids, ports, sites].map(({ length }) => length > 0);
      };
      assert.deepEqual(missed(0.1005, 2), [false, false, false], `100.5 mm beside ${wall} m`);
      assert.deepEqual(missed(0.101, 2), [true, false, false], `101 mm beside ${wall} m`);
      assert.deepEqual(missed(0.1, 2.0004), [false, false, false], `0.4 mm aside beside ${wall} m`);
      assert.deepEqual(missed(0.1, 2.001), [true, true, true], `1 mm aside beside ${wall} m`);
    }
  }));

test("lists what the part of the wheel hub lacks", () =>
  withCompiler((compiler) => {
    const older = readPartProducts(compiler, AutoMovieArchetypeWheelHub.create({ mass: 12 }));
    const part = readPartProducts(compiler, AutoMovieArchetypeWheelHub.part({ mass: 12 }));
    const [carrier, flange, pilot] = [
      "body-carrier:body-carrier", "spin-flange:spin-flange", "spin-pilot:spin-pilot",
    ];
    const found = comparePartProducts(older, part, {
      approximate: true,
      renamed: { carrier, flange, pilot },
    });
    assert.deepEqual(
      Object.fromEntries(Object.entries(found).map(([product, rows]) => [product, rows.map(({ at }) => at)])),
      {
        bounds: [], solids: [], controls: [], joints: [], couplings: [], symmetries: [], relations: [],
        rig: [], masses: [], yields: [], lines: [], drag: [], restitution: [], outcome: [],
        fractures: [], errors: [], warnings: [],
        // A model has no ports.
        ports: ["base", "liftMount", "mount", "fastenerMount"],
        // The part states surfaces and holds where the model gave a radius alone.
        sites: [
          "mount.radius", "mount.holds", "fastenerMount.surface",
          "liftMount.width", "liftMount.depth", "liftMount.surface",
        ],
        // The last digit of another order of the same sums, as the next check shows.
        weight: [
          "centerOfMass.x", "inertia.xx", "inertia.yy", "inertia.zz",
          "inertia.xy", "inertia.xz", "inertia.yz",
        ],
        // What the part lacks: the author's colors, every limit and each published size.
        looks: [carrier, flange, pilot].flatMap((id) => [`${id}.color`, `${id}.roughness`]),
        limits: ["thing"],
        dimensions: [
          "boreRadius", "carrierDepth", "carrierDrop", "carrierLength", "flangeRadius",
          "flangeThickness", "pilotLength", "pilotRadius", "radius", "seatThickness",
        ],
      },
    );
    for (const { expected, actual, at } of found.weight)
      assert.ok(Math.abs((expected as number) - (actual as number)) < 1e-15, at);
    assert.deepEqual(
      found.looks.map(({ expected, actual }) => [expected, actual]),
      ["#505761", "#808994", "#a1abb4"].flatMap((color) => [[color, "#8a8d91"], [0.8, 0.45]]),
    );
    const [{ expected, actual }] = found.limits as readonly [IPartComparison.IDifference];
    const { limits, constraints } = expected as {
      readonly limits: object;
      readonly constraints: readonly unknown[];
    };
    assert.deepEqual([Object.keys(limits).length, constraints.length, actual], [11, 4, undefined]);
  }));
