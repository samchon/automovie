import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeWheelHub } from "../../templates/vehicles/AutoMovieArchetypeWheelHub";
import type { IPartProducts } from "./part-changes/IPartProducts";
import { comparePartProducts } from "./part-changes/comparePartProducts";
import { fillUse } from "./part-changes/fillUse";
import { listChangedProducts } from "./part-changes/listChangedProducts";
import { listIdleInputs } from "./part-changes/listIdleInputs";
import { listJointStops } from "./part-changes/listJointStops";
import { listMirrorMisses } from "./part-changes/listMirrorMisses";
import { listValueFaults } from "./part-changes/listValueFaults";
import { gapOf, measurePartGaps } from "./part-changes/measurePartGaps";
import { nameInput } from "./part-changes/nameInput";
import { omitUse } from "./part-changes/omitUse";
import { compareFindingStages, comparePartFindingStages, readPartFindings } from "./part-changes/readPartFindings";
import { readPartProducts } from "./part-changes/readPartProducts";
import { turnParent } from "./part-changes/turnParent";

type Measure = import("@automovie/interface").IAutoMovieModelDeclaration.IExpression<string>;
type Triple = readonly [number, number, number];

const POINT = { type: "point" } as const;
const SEAT = {
  type: "squeeze", area: 0.01, readings: [{ load: 40, depth: 0.01 }], greatest: 0.02, source: "A test pad.",
} as const;

const IDENTITY = [0, 0, 0, 1] as const;
const Y_TO_POS_X = [-0.5, -0.5, -0.5, 0.5] as const;

/** A post with an arm that turns about it and has a handle at its end. */
function arm({
  length = 0.8, thickness = 0.04, turn = IDENTITY, slide = false, color = "#997733",
  soft = true, relation = true, outcome = true,
}: {
  readonly length?: Measure;
  readonly thickness?: Measure;
  readonly turn?: readonly [number, number, number, number];
  readonly slide?: boolean;
  readonly color?: string;
  readonly soft?: boolean;
  readonly relation?: boolean;
  readonly outcome?: boolean;
} = {}): IAutoMoviePartAssembly {
  const wood = { material: "wood", roughness: 0.7, weight: { type: "measured" as const, kg: 1 } };
  const half = typeof length === "number" ? 0.5 * length : AutoMovieArchetypeMeasure.product([0.5, length]);
  const joint = slide
    ? AutoMovieArchetypeLocalFrame.quaternion([0, 0.3, 0], Y_TO_POS_X)
    : AutoMovieArchetypeLocalFrame.quaternion([0, 0.3, 0], turn);
  const post = AutoMovieArchetypePart.leaf({
    element: { ...wood, color: "#444444", shape: { type: "box", width: 0.1, height: 0.2, depth: 0.1 } },
    ports: {
      base: { frame: { xyz: [0, 0, 0], xyzw: IDENTITY }, accepts: "both" },
      travel: { frame: joint, accepts: "both" },
    },
  });
  const beam = AutoMovieArchetypePart.leaf({
    element: { ...wood, color, shape: { type: "box", width: length, height: thickness, depth: 0.04 } },
    ports: {
      base: { frame: { xyz: [typeof half === "number" ? -half : AutoMovieArchetypeMeasure.product([-1, half]), 0, 0], xyzw: IDENTITY }, accepts: "both" },
      handle: { frame: { xyz: [half, 0, 0], xyzw: IDENTITY }, accepts: "both" },
    },
    sites: { handle: { frame: { xyz: [half, 0, 0], xyzw: IDENTITY }, surface: POINT } },
  });
  const pad = AutoMovieArchetypePart.leaf({
    element: { ...wood, color: "#222222", shape: { type: "box", width: 0.1, height: 0.04, depth: 0.1 } },
    ports: { base: { frame: { xyz: [0, 0, 0], xyzw: IDENTITY }, accepts: "both" } },
    ...(soft ? { yields: SEAT } : {}),
  });
  const part = AutoMovieArchetypePart.assemble({
    base: "post",
    uses: {
      post: AutoMovieArchetypePart.use(post),
      arm: AutoMovieArchetypePart.use(beam),
      pad: AutoMovieArchetypePart.use(pad),
    },
    joins: {
      travel: slide
        ? AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("post", "travel"), AutoMovieArchetypePart.ref("arm", "base"), [0, 0.3])
        : AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("post", "travel"), AutoMovieArchetypePart.ref("arm", "base"), [0, 90]),
      seat: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("arm", "handle"), AutoMovieArchetypePart.ref("pad", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("post", "base"),
      handle: AutoMovieArchetypePart.ref("arm", "handle"),
    },
    sites: { handle: AutoMovieArchetypePart.ref("arm", "handle") },
    controls: { travel: { joint: "travel" } },
    ...(relation
      ? { rig: { relations: [{ type: "apart", id: "clear", a: ["post"], b: ["arm", "pad"], gap: 0.05, tolerance: 0.001 }] } }
      : {}),
  });
  return outcome ? { ...part, flight: { outcome: { passLoss: 0.25 } } } : part;
}

/** Two arms that a mirror at `X = 0` exchanges. */
function pair(opposite: boolean): IAutoMoviePartAssembly {
  const body = (side: 1 | -1, name: string) => AutoMovieArchetypePart.leaf({
    element: {
      material: "wood", color: "#997733", weight: { type: "measured", kg: 1 },
      shape: { type: "box", width: 0.4, height: 0.04, depth: 0.04 },
    },
    ports: {
      base: { frame: { xyz: [0, 0, 0], xyzw: IDENTITY }, accepts: "both" },
      [`${name}Handle`]: { frame: { xyz: [side * 0.2, 0, 0], xyzw: IDENTITY }, accepts: "both" },
    },
    sites: { [`${name}Handle`]: { frame: { xyz: [side * 0.2, 0, 0], xyzw: IDENTITY }, surface: POINT } },
  });
  const post = AutoMovieArchetypePart.frame({
    base: { frame: { xyz: [0, 0, 0], xyzw: IDENTITY }, accepts: "both" },
    leftTurn: { frame: { xyz: [0, 0.3, 0], xyzw: IDENTITY }, accepts: "both" },
    rightTurn: { frame: { xyz: [0, 0.3, 0], xyzw: IDENTITY }, accepts: "both" },
  });
  return AutoMovieArchetypePart.assemble({
    base: "post",
    uses: {
      post: AutoMovieArchetypePart.use(post),
      left: AutoMovieArchetypePart.use(body(1, "left")),
      right: AutoMovieArchetypePart.use(body(-1, "right")),
    },
    joins: {
      leftTurn: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("post", "leftTurn"), AutoMovieArchetypePart.ref("left", "base"), [-90, 90]),
      rightTurn: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("post", "rightTurn"), AutoMovieArchetypePart.ref("right", "base"), [-90, 90]),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("post", "base"),
      leftHandle: AutoMovieArchetypePart.ref("left", "leftHandle"),
      rightHandle: AutoMovieArchetypePart.ref("right", "rightHandle"),
    },
    sites: {
      leftHandle: AutoMovieArchetypePart.ref("left", "leftHandle"),
      rightHandle: AutoMovieArchetypePart.ref("right", "rightHandle"),
    },
    controls: {
      leftTurn: { joint: "leftTurn" },
      rightTurn: { joint: "rightTurn" },
    },
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({
        id: "mirror",
        across: "x",
        pairs: [["leftTurn", "rightTurn"], ["leftHandle", "rightHandle"]],
        opposed: opposite ? ["leftTurn", "rightTurn"] : [],
      })],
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
    assert.deepEqual(changed(before, after), ["bounds", "solids", "weight"]);
  }));

test("rejects a named size that differs from its number", () =>
  withCompiler((compiler) => {
    const literal = readPartProducts(compiler, arm({ length: 1 }));
    const good = readPartProducts(compiler, nameInput((length) => arm({ length }), "m", 1));
    assert.deepEqual(changed(literal, good).filter((field) => field !== "dimensions"), []);
    const wrong = readPartProducts(compiler, nameInput(
      (length) => arm({ length: typeof length === "number" ? length : AutoMovieArchetypeMeasure.sum([length, 0.01]) }), "m", 1,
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
    follow(arm({ slide: true }), [[0, 0.3, 0.8], [0.15, 0.3, 0.8], [0.3, 0.3, 0.8]]);
    assert.throws(() => follow(arm({ turn: Y_TO_POS_X }), TURNED), /at 0/);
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
    draw: AutoMovieArchetypeDraw.draw({
      family: "arm", units: { reach: "m" }, fixed: { reach: length },
      ...(limit
        ? { limits: { reach: { minimum: 0, maximum: 1, open: "minimum", unit: "m", source: "A test limit." } } }
        : {}),
    }),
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
      return length > 1 ? { ...part, part: omitUse(arm({ length: 1 }), "pad") } : part;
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
    const things = (width: number, x: number, wall: number) => AutoMovieArchetypePart.assemble({
      base: "ground",
      uses: {
        ground: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
          element: {
            material: "wood", color: "#997733", weight: { type: "measured", kg: 1 },
            shape: { type: "box", width, height: 0.1, depth: 0.1 },
          },
          ports: {
            base: { frame: { xyz: [x, 0, 0], xyzw: IDENTITY }, accepts: "both" },
            grip: { frame: { xyz: [x, 0, 0], xyzw: IDENTITY }, accepts: "both" },
          },
          sites: { grip: { frame: { xyz: [x, 0, 0], xyzw: IDENTITY }, surface: POINT } },
        })),
        wall: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
          element: {
            material: "wood", color: "#997733", weight: { type: "measured", kg: 1 },
            shape: { type: "box", width: wall, height: 0.1, depth: 0.1 },
          },
          ports: { base: { frame: { xyz: [0, 5, 0], xyzw: IDENTITY }, accepts: "both" } },
        })),
      },
      joins: {},
      ports: { grip: AutoMovieArchetypePart.ref("ground", "grip") },
      sites: { grip: AutoMovieArchetypePart.ref("ground", "grip") },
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
      assert.deepEqual(missed(0.1, 2.001), [false, true, true], `1 mm aside beside ${wall} m`);
    }
  }));

test("reads the published products of the wheel hub part", () =>
  withCompiler((compiler) => {
    const part = readPartProducts(compiler, AutoMovieArchetypeWheelHub.part({ mass: 12 }));
    const again = readPartProducts(compiler, AutoMovieArchetypeWheelHub.part({ mass: 12 }));
    assert.deepEqual(listChangedProducts(comparePartProducts(part, again)), []);
    assert.deepEqual([part.errors, part.warnings], [[], []]);
    assert.equal(part.weight?.mass, 12);
    for (const port of ["base", "liftMount", "mount", "fastenerMount"])
      assert.ok(part.ports !== null && Object.hasOwn(part.ports, port), port);
    for (const site of ["mount", "fastenerMount", "liftMount"])
      assert.ok(part.sites?.some(({ id }) => id === site), site);
  }));
test("compares clearance products and signed zeros independently", () =>
  withCompiler((compiler) => {
    const base = readPartProducts(compiler, arm());
    assert.ok(Array.isArray(base.relations) && base.relations.length === 1);
    assert.ok(Array.isArray(base.boundRelations));
    assert.ok(Array.isArray(base.fits));
    assert.ok(Array.isArray(base.contacts));
    const fits = comparePartProducts(base, { ...base, fits: [{ parts: ["a", "b"] }] });
    assert.ok(fits.fits.length > 0);
    const relations = comparePartProducts(base, {
      ...base,
      boundRelations: [{ type: "apart", things: ["a"], from: ["b"], distance: 0.1 }],
    });
    assert.ok(relations.boundRelations.length > 0);
    const contacts = comparePartProducts(base, {
      ...base,
      contacts: [{ id: "c", part: "a", point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } }],
    });
    assert.ok(contacts.contacts.length > 0);
    const zero = { ...base, controls: { ...(base.controls ?? {}), travel: 0 } };
    const negative = { ...base, controls: { ...(base.controls ?? {}), travel: -0 } };
    assert.deepEqual(comparePartProducts(zero, zero).controls, []);
    const signed = comparePartProducts(zero, negative).controls;
    assert.equal(signed.length, 1);
    assert.ok(Object.is(signed[0]!.expected, 0) && Object.is(signed[0]!.actual, -0));
    const missingKey = comparePartProducts(
      { ...base, limits: { travel: 0 } },
      { ...base, limits: { travel: 0, extra: undefined } },
    );
    assert.equal(missingKey.limits.length, 1);
    assert.equal(missingKey.limits[0]!.at, "extra");
  }));

test("measures actual separation and reports a swept clearance finding across joint travel", () =>
  withCompiler((compiler) => {
    const box = AutoMovieArchetypePart.leaf({
      element: {
        material: "wood", color: "#997733", roughness: 0.5,
        weight: { type: "measured", kg: 1 },
        shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
      },
      ports: { base: { frame: { xyz: [0, 0, 0], xyzw: IDENTITY }, accepts: "both" } },
    });
    const make = (distance: number) => AutoMovieArchetypePart.use(AutoMovieArchetypePart.assemble({
      base: "frame",
      uses: {
        frame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
          left: { frame: { xyz: [0, 0, 0], xyzw: IDENTITY }, accepts: "both" },
          right: { frame: { xyz: [0.3, 0, 0], xyzw: [0, 0, Math.SQRT1_2, Math.SQRT1_2] }, accepts: "both" },
        })),
        left: AutoMovieArchetypePart.use(box),
        right: AutoMovieArchetypePart.use(box),
      },
      joins: {
        left: AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("frame", "left"),
          AutoMovieArchetypePart.ref("left", "base"),
        ),
        right: AutoMovieArchetypePart.slide(
          AutoMovieArchetypePart.ref("frame", "right"),
          AutoMovieArchetypePart.ref("right", "base"),
          [0, 0.2],
        ),
      },
      controls: { right: { joint: "right" } },
    }), {
      relations: [{ type: "apart", things: ["left"], from: ["right"], distance }],
    });
    const valid = readPartProducts(compiler, make(0));
    assert.deepEqual([valid.errors, valid.warnings], [[], []]);
    assert.ok(Array.isArray(valid.boundRelations) && valid.boundRelations.length === 1);
    assert.ok(valid.solids !== null);
    const keys = Object.keys(valid.solids);
    const leftKey = keys.find((key) => key === "left" || key.endsWith("/left") || key.endsWith(":left"));
    const rightKey = keys.find((key) => key === "right" || key.endsWith("/right") || key.endsWith(":right"));
    assert.ok(leftKey !== undefined && rightKey !== undefined, JSON.stringify(keys));
    const measured = measurePartGaps(valid.solids, [[leftKey, rightKey]]);
    assert.equal(measured.success, true, JSON.stringify(measured.reasons));
    const gap = gapOf(measured.gaps, leftKey, rightKey);
    assert.ok(gap !== null);
    assert.ok(Math.abs(gap - 0.2) <= 8 * Number.EPSILON * 0.2, `gap ${gap}`);

    // The relation holds at rest (0.2 m gap) but the right box slides to meet the left one.
    const faulty = readPartProducts(compiler, make(0.15));
    assert.ok(
      faulty.errors.some(({ path, reason }) => path.includes("relations") || reason.includes("clear")),
      JSON.stringify({ errors: faulty.errors, warnings: faulty.warnings }),
    );
  }));

test("keeps ordered findings by stage, duplicates and order", () =>
  withCompiler((compiler) => {
    const broken = AutoMovieArchetypePart.leaf({
      element: {
        material: "wood",
        shape: { type: "box", width: -0.1, height: 0.1, depth: 0.1 },
        weight: { type: "measured", kg: 1 },
      },
      ports: { base: { frame: { xyz: [0, 0, 0], xyzw: IDENTITY }, accepts: "both" } },
    });
    const stages = readPartFindings(compiler, broken);
    const first = [stages.admission, stages.compile, stages.prepare, stages.pose]
      .flatMap((stage) => stage.errors)[0];
    assert.ok(first !== undefined);
    assert.deepEqual(comparePartFindingStages(stages, stages), []);
    const duplicate = { errors: [first, first], warnings: [] };
    const single = { errors: [first], warnings: [] };
    assert.equal(compareFindingStages(duplicate, single).length, 1);
    const reversed = { errors: [...duplicate.errors].reverse(), warnings: [] };
    const two = { errors: [first, { ...first, reason: "other" }], warnings: [] };
    assert.equal(compareFindingStages(two, { errors: [...two.errors].reverse(), warnings: [] }).length > 0, true);
    assert.deepEqual(compareFindingStages(single, { ...single, warnings: [] }), []);
    assert.deepEqual(compareFindingStages(reversed, duplicate), []);
    const warning = { ...first, severity: "warning" as const };
    assert.ok(compareFindingStages(
      { errors: [first], warnings: [] },
      { errors: [], warnings: [warning] },
    ).length >= 2);
  }));
