import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartMount,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "./AutoMovieGeometryModel";
import { AutoMovieGeometryPartLaws } from "./AutoMovieGeometryPartLaws";
import type { IAutoMovieGeometryPartCompiled } from "./IAutoMovieGeometryPartCompiled";

const frame = (x: number, y: number, z: number) =>
  ({ xyz: [x, y, z], xyzw: [0, 0, 0, 1] }) as const;
const block: IAutoMoviePartLeaf = {
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.5, height: 0.5, depth: 0.5 },
    color: "#707070", roughness: 0.5, weight: { type: "measured", kg: 1 },
  },
  ports: { pin: { accepts: "both", frame: frame(0, 0, 0) } },
};
const ball: IAutoMoviePartLeaf = {
  ...block,
  element: { ...block.element, shape: { type: "sphere", radius: 0.125 } },
  sites: { pole: { frame: frame(0, 0.125, 0), surface: { type: "point" } } },
};
function track(x: number, y: number): IAutoMoviePartAssembly {
  return {
    type: "assembly", base: "stop",
    uses: {
      stop: { part: { ...block, ports: { seat: { accepts: "both", frame: frame(x, y, 0) } } } },
      car: { part: ball },
    },
    joins: { travel: {
      type: "slide", range: [0, 2],
      from: { use: "stop", name: "seat" }, to: { use: "car", name: "pin" },
    } },
    sites: { pole: { use: "car", name: "pole" } },
  };
}

function assemble(root: IAutoMoviePartUse): IAutoMovieGeometryPartCompiled {
  const result = AutoMovieGeometryModel.assemblePart({ id: "body", root });
  assert.ok(result.success, JSON.stringify(result.success || result.errors));
  return result.value;
}

test("ground uses the sphere support, centres a site offset and leaves its port one radius above ground", () => {
  const made = assemble({ part: { ...ball, ground: {
    stands: true, origin: { part: null, contact: "pole", offset: { x: 2, z: -3 } },
  } } });
  assert.ok(vclose(made.sites.pole!.restFrame.translation, { x: -2, y: 0.25, z: 3 }, 1e-12));
  assert.ok(vclose(made.ports.pin!.restFrame.translation, { x: -2, y: 0.125, z: 3 }, 1e-12));
});

test("an asymmetric box centres its selected extrema and inherits no height from its origin", () => {
  const made = assemble({
    part: { ...block, element: { ...block.element, shape: { type: "box", width: 4, height: 3, depth: 1 } } },
    ground: { stands: ["."], origin: { part: ".", align: { x: "min", y: "max", z: "max" } } },
  });
  assert.ok(vclose(made.ports.pin!.restFrame.translation, { x: 2, y: 1.5, z: -0.5 }, 1e-12));
});

test("the slide and its site move together whether all solids or only the stop set the floor", () => {
  const part = track(2, -1);
  const before = assemble({ part });
  for (const [stands, height] of [[true, 1.125], [["stop"], 0.25]] as const) {
    const made = assemble({ part, ground: { stands, origin: { part: "car" } } });
    assert.equal(made.joints.length, 1);
    const joint = made.joints[0]!;
    assert.deepEqual(joint.axes, before.joints[0]!.axes);
    assert.ok(vclose(joint.rest.translation, { x: 0, y: height - 1, z: 0 }, 1e-12));
    assert.ok(vclose(made.sites.pole!.restFrame.translation, { x: 0, y: height - 0.875, z: 0 }, 1e-12));
    assert.deepEqual(made.sites.pole!.frame, before.sites.pole!.frame);
    const base = made.features.find(({ source }) => source.path[1] === "stop")!;
    assert.ok(vclose(made.solids[base.partId]![0]!.transform.position, { x: -2, y: height, z: 0 }, 1e-12));
  }
});

test("a joint mount settles on the named sphere and retains the exact frame on a missed approach", () => {
  const carrier = assemble({ part: track(2, 1) });
  const key = carrier.features.find(({ source }) => source.path[1] === "car")!.partId;
  let other = 0;
  const resolveCarrier = (): AutoMovieGeometryPartLaws.IRest => ({
    joints: carrier.joints, affordances: carrier.model.affordances, features: carrier.features,
    solids: {
      [key]: carrier.solids[key]!,
      get unrelated() { ++other; return []; },
    },
  });
  const mount = (x: number, parts: readonly string[]) => {
    const attach: IAutoMoviePartMount = {
      wearer: { type: "reference", target: "part-model", id: "body" },
      target: "joint", id: carrier.joints[0]!.id, frame: frame(x, 2, 0),
      clear: { parts, toward: [0, 2, 0], gap: 0.0625 },
    };
    return AutoMovieGeometryModel.assemblePart({ id: "cap", root: { part: ball, attach }, resolveCarrier });
  };
  const hit = mount(0, ["car"]);
  assert.ok(hit.success, JSON.stringify(hit.success || hit.errors));
  assert.ok(vclose(hit.value.ports.pin!.restFrame.translation, { x: 2, y: 1.3125, z: 0 }, 1e-12));
  const miss = mount(1, ["missing", "car"]);
  assert.ok(!miss.success && miss.value);
  assert.deepEqual(miss.errors.map(({ segments }) => segments), [
    ["root", "attach", "clear", "parts", 0], ["root", "attach", "clear"],
  ]);
  assert.deepEqual(miss.value.ports.pin!.restFrame.translation, { x: 3, y: 3, z: 0 });
  assert.equal(other, 0);
});

test("a supplied site needs no solids and a generator uses its named bone in parent coordinates", () => {
  const carrier = assemble({ part: track(2, 1) });
  const fixed = AutoMovieGeometryModel.assemblePart({
    id: "cap", root: { part: block, attach: {
      wearer: { type: "reference", target: "supplied-model", id: "base" },
      target: "site", id: "pole", frame: frame(0.5, 0, 0),
    } },
    resolveCarrier: (_, source) => {
      assert.deepEqual(source, ["root", "attach"]);
      return {
        joints: carrier.joints, affordances: carrier.model.affordances,
        get solids(): never { throw new Error("A fixed mount read carrier solids."); },
      };
    },
  });
  assert.ok(fixed.success, JSON.stringify(fixed.success || fixed.errors));
  assert.deepEqual(fixed.value.ports.pin!.restFrame.translation, { x: 2.5, y: 1.125, z: 0 });
  const rest = carrier.joints[0]!.rest;
  const sphere = assemble({ part: ball });
  const placed = AutoMovieGeometryModel.assemblePart({
    id: "mounted", root: { part: ball, attach: {
      wearer: { type: "reference", target: "human", id: "carrier" },
      target: "joint", id: "pad", frame: frame(0, 0, 0),
      clear: { parts: ["pad"], toward: [0, 1, 0], gap: 0.125 },
    } },
    resolveCarrier: () => ({ carrier: {
      measured: {}, unknown: false, site: null,
      bones: [
        { bone: "base", parent: null, rest },
        { bone: "pad", parent: "base", rest: { ...rest, translation: { x: 0, y: 1, z: 0 } } },
      ],
      solids: { pad: sphere.solids[sphere.features[0]!.partId]! },
    } }),
  });
  assert.ok(placed.success, JSON.stringify(placed.success || placed.errors));
  assert.ok(vclose(placed.value.ports.pin!.restFrame.translation, { x: 2, y: 2.375, z: 0 }, 1e-12));
});

test("two coupled heights determine the dimensions before the shape binds", () => {
  const up = { x: 0, y: 1, z: 0 };
  const use: IAutoMoviePartUse = {
    part: { ...block, element: { ...block.element, shape: {
      type: "box", width: { dimension: "x" }, height: { dimension: "y" }, depth: 1,
    } } },
    unknowns: [{ id: "x", min: 0, max: 8 }, { id: "y", min: 0, max: 8 }],
    equations: [
      { type: "on", of: { part: null, moves: [{ by: "x", slide: up }, { by: "y", slide: up }] },
        plane: { part: null }, height: 7 },
      { type: "on", of: { part: null, moves: [{ by: "x", slide: up }] },
        plane: { part: null, moves: [{ by: "y", slide: up }] }, height: 3 },
    ],
  };
  const solved = AutoMovieGeometryPartLaws.bind(use, {}, {}, {});
  assert.ok(solved.success, JSON.stringify(solved));
  assert.deepEqual(solved.value.values, { x: 5, y: 2 });
  assert.deepEqual(solved.value.units, { x: "m", y: "m" });
  assert.equal(solved.value.use.equations, undefined);
  assert.equal(use.equations!.length, 2);
  const made = assemble({ ...use, ground: { stands: true, origin: { part: ".", align: { x: "max" } } } });
  assert.ok(vclose(made.ports.pin!.restFrame.translation, { x: -2.5, y: 1, z: 0 }, 1e-12));
});

test("two distances locate a point on the chosen side of the baseline", () => {
  const point = { part: null, moves: [
    { by: "x", slide: { x: 1, y: 0, z: 0 } },
    { by: "y", slide: { x: 0, y: 1, z: 0 } },
  ] };
  const solved = AutoMovieGeometryPartLaws.bind({
    part: ball, unknowns: [{ id: "x", min: 0, max: 6 }, { id: "y", min: 0, max: 8 }],
    equations: [
      { type: "distance", of: point, from: { part: null }, distance: 5 },
      { type: "distance", of: point, from: { part: null, offset: { x: 6 } }, distance: 5 },
    ],
  }, {}, {}, {});
  assert.ok(solved.success, JSON.stringify(solved));
  assert.deepEqual(solved.value.values, { x: 3, y: 4 });
});

test("a circle and a diagonal distance keep only paired roots and choose the nearest draw", () => {
  const horizontal = { x: 1, y: 0, z: 0 };
  const vertical = { x: 0, y: 1, z: 0 };
  for (const [start, expected] of [[2, { x: 3, y: 4 }], [5, { x: 4, y: 3 }]] as const) {
    const solved = AutoMovieGeometryPartLaws.bind({
      part: block, unknowns: [{ id: "x", min: 0, max: 8, start }, { id: "y", min: 0, max: 8 }],
      equations: [vertical, horizontal].map((slide, i) => ({
        type: "distance" as const, distance: i === 0 ? 5 : 7, from: { part: null },
        of: { part: null, moves: [{ by: "x", slide: horizontal }, { by: "y", slide }] },
      })),
    }, {}, {}, {});
    assert.ok(solved.success, JSON.stringify(solved));
    assert.deepEqual(solved.value.values, expected);
    assert.deepEqual(solved.warnings?.map(({ kind }) => kind), ["range", "range"]);
  }
});

test("a turning arm grazes a plane between sign probes on consecutive revolutions", () => {
  const by = "bearing";
  const arm = { part: null, moves: [{ by, turn: { x: 0, y: 0, z: 1 } }], reach: { x: 3, y: 4 } };
  const solved = AutoMovieGeometryPartLaws.bind({
    part: block, unknowns: [{ id: by, min: -180, max: 540, start: 350 }],
    equations: [{ type: "on", of: arm, plane: { part: null }, height: 5 }],
  }, {}, {}, {});
  assert.ok(solved.success, JSON.stringify(solved));
  // The 3-4-5 arm points straight up after atan(3/4), nearest here on the second turn.
  assert.ok(nclose(solved.value.values.bearing!, 396.869897645844, 1e-10));
  assert.equal(solved.value.units.bearing, "degrees");
  assert.deepEqual(solved.warnings?.map(({ kind }) => kind), ["range"]);
});

test("two rotating arms meet above their baseline even from a collinear start", () => {
  const arm = (by: string, x: number) => ({
    part: null, offset: { x }, moves: [{ by, turn: { x: 0, y: 0, z: 1 } }], reach: { x: 5 },
  });
  const solved = AutoMovieGeometryPartLaws.bind({
    part: block,
    unknowns: [{ id: "a", min: 0, max: 90, start: 0 }, { id: "b", min: 90, max: 180, start: 180 }],
    equations: [{ type: "meet", of: arm("a", 0), with: arm("b", 6) }],
  }, {}, {}, {});
  assert.ok(solved.success, JSON.stringify(solved));
  assert.ok(nclose(solved.value.values.a!, 53.130102354156, 1e-10));
  assert.ok(nclose(solved.value.values.b!, 126.869897645844, 1e-10));
  assert.deepEqual(solved.warnings ?? [], []);
});

test("turn isolation includes the half-angle pole, the interval ends and both orientations", () => {
  const of = { part: null, moves: [{ by: "q", turn: { x: 0, y: 0, z: 1 } }] };
  const unknowns = [{ id: "q", min: -180, max: 180, start: -170 }];
  const parallel = AutoMovieGeometryPartLaws.bind({
    part: block, unknowns, equations: [{ type: "parallel", of, to: { part: null } }],
  }, {}, {}, {});
  assert.ok(parallel.success);
  assert.equal(parallel.value.values.q, -180);
  const angle = AutoMovieGeometryPartLaws.bind({
    part: block, unknowns, equations: [{ type: "angle", of, to: { part: null }, angle: 60 }],
  }, {}, {}, {});
  assert.ok(angle.success);
  assert.ok(nclose(angle.value.values.q!, -60, 1e-10));
  assert.deepEqual(angle.warnings?.map(({ kind }) => kind), ["range"]);
});

test("two coupled turn sums isolate the tangent and the crossing together", () => {
  const point = (sign: number) => ({
    part: null, moves: [
      { by: "a", turn: { x: 0, y: 0, z: 1 } },
      { by: "b", turn: { x: 0, y: 0, z: sign } },
    ], reach: { x: 1 },
  });
  const result = AutoMovieGeometryPartLaws.bind({
    part: block,
    unknowns: [{ id: "a", min: 0, max: 90, start: 10 }, { id: "b", min: 0, max: 90, start: 70 }],
    equations: [
      { type: "on", of: point(1), plane: { part: null }, height: 1 },
      { type: "on", of: point(-1), plane: { part: null }, height: 0 },
    ],
  }, {}, {}, {});
  assert.ok(result.success);
  assert.ok(nclose(result.value.values.a!, 45, 1e-10));
  assert.ok(nclose(result.value.values.b!, 45, 1e-10));
  assert.deepEqual(result.warnings ?? [], []);
});

test("a coupled rotation and translation isolate the intersection of a circle and a line", () => {
  const result = AutoMovieGeometryPartLaws.bind({
    part: block,
    unknowns: [{ id: "lift", min: 0, max: 2, start: 0 }, { id: "turn", min: 0, max: 180, start: 30 }],
    equations: [{ type: "meet", of: {
      part: null, moves: [
        { by: "lift", slide: { x: 0, y: 1, z: 0 } },
        { by: "turn", turn: { x: 0, y: 0, z: 1 } },
      ], reach: { x: 1 },
    }, with: { part: null, offset: { y: 2 } } }],
  }, {}, {}, {});
  assert.ok(result.success);
  assert.deepEqual(result.value.values, { lift: 1, turn: 90 });
  assert.deepEqual(result.warnings ?? [], []);
});

test("three simultaneous moves isolate the lift and both turns within their bounds", () => {
  const result = AutoMovieGeometryPartLaws.bind({
    part: block,
    unknowns: [
      { id: "lift", min: 0, max: 2, start: 0.8 },
      { id: "a", min: -30, max: 30, start: 5 },
      { id: "b", min: -30, max: 30, start: -5 },
    ],
    equations: [{ type: "meet", of: {
      part: null, moves: [
        { by: "lift", slide: { x: 0, y: 1, z: 0 } },
        { by: "a", turn: { x: 0, y: 0, z: 1 } },
        { by: "b", turn: { x: 1, y: 0, z: 0 } },
      ], reach: { y: 1 },
    }, with: { part: null, offset: { y: 2 } } }],
  }, {}, {}, {});
  assert.ok(result.success, JSON.stringify(result));
  assert.ok(nclose(result.value.values.lift!, 1, 1e-9));
  assert.ok(nclose(result.value.values.a!, 0, 1e-9 * 180 / Math.PI));
  assert.ok(nclose(result.value.values.b!, 0, 1e-9 * 180 / Math.PI));
  assert.deepEqual(result.warnings ?? [], []);
});

test("three simultaneous moves compare all branches, exact ties and the other equations", () => {
  const slide = { by: "lift", slide: { x: 0, y: 1, z: 0 } };
  const meet = {
    type: "meet" as const,
    of: { part: null, moves: [
      slide, { by: "a", turn: { x: 0, y: 0, z: 1 } }, { by: "b", turn: { x: 1, y: 0, z: 0 } },
    ], reach: { y: 1 } },
    with: { part: null, offset: { y: 2 } },
  };
  const select = (lift: number, a: number, pin: boolean = false) => {
    const result = AutoMovieGeometryPartLaws.bind({
      part: block,
      unknowns: [
        { id: "lift", min: 0, max: 4, start: lift },
        { id: "a", min: -180, max: 180, start: a },
        { id: "b", min: -180, max: 180, start: 0 },
      ],
      equations: pin ? [meet, {
        type: "on", of: { part: null, moves: [slide] }, plane: { part: null }, height: 1,
      }] : [meet],
    }, {}, {}, {});
    assert.ok(result.success, JSON.stringify(result));
    assert.deepEqual(result.warnings?.map(({ kind, segments }) => [kind, ...segments]),
      (pin ? [1, 2] : [0, 1, 2]).map((index) => ["range", "unknowns", index]));
    if (!pin) assert.equal(result.warnings![0]!.reason,
      `Other solutions for lift include ${result.value.values.lift === 1 ? 3 : 1}.`);
    return result.value.values;
  };
  // A unit vertical arm ends up at lift 1 with even half-turn parity,
  // or down at lift 3 with odd parity. Either angle can supply a half turn.
  assert.deepEqual(select(1.9, 175), { lift: 3, a: 180, b: 0 });
  assert.deepEqual(select(2.1, 0), { lift: 1, a: 0, b: 0 });
  assert.deepEqual(select(2, 90), { lift: 1, a: 0, b: 0 });
  assert.deepEqual(select(3, Number.MIN_VALUE), { lift: 3, a: 180, b: 0 });
  assert.deepEqual(select(3, -Number.MIN_VALUE), { lift: 3, a: -180, b: 0 });
  assert.deepEqual(select(1.9, 175, true), { lift: 1, a: 0, b: 0 });
});

test("three simultaneous moves reject mismatched angles even below placement accuracy", () => {
  const unit = 1 / 68719476736;
  const result = AutoMovieGeometryPartLaws.bind({
    part: block,
    unknowns: [
      { id: "lift", min: 0, max: 4, start: 2 },
      { id: "a", min: -60, max: 60, start: 36 },
      { id: "b", min: 0, max: 180, start: 0 },
    ],
    equations: [{ type: "meet", of: {
      part: null, moves: [
        { by: "lift", slide: { x: 0, y: 1, z: 0 } },
        { by: "a", turn: { x: 0, y: 0, z: 1 } },
        { by: "b", turn: { x: 1, y: 0, z: 0 } },
      ], reach: { y: 5 * unit },
    }, with: { part: null, offset: { x: 3 * unit, y: 2 } } }],
  }, {}, {}, {});
  // Positive X requires either a clockwise 3-4-5 turn or a reversed arm.
  // Pairing the positive turn with b = 0 misses by only six units.
  assert.ok(result.success, JSON.stringify(result));
  assert.ok(nclose(result.value.values.a!, -36.869897645844, 1e-10));
  assert.equal(result.value.values.b, 0);
  assert.equal(result.value.values.lift, 2 - 4 * unit);
  assert.deepEqual(result.warnings?.map(({ kind, segments }) => [kind, ...segments]),
    [0, 1, 2].map((index) => ["range", "unknowns", index]));
});

test("three simultaneous moves retain a zero slide with a nonrepresentable half angle", () => {
  const result = AutoMovieGeometryPartLaws.bind({
    part: block,
    unknowns: [
      { id: "lift", min: 0, max: 9, start: 1 },
      { id: "a", min: -60, max: 60, start: 0 },
      { id: "b", min: 0, max: 180, start: 0 },
    ],
    equations: [{ type: "meet", of: {
      part: null, moves: [
        { by: "lift", slide: { x: 0, y: 1, z: 0 } },
        { by: "a", turn: { x: 0, y: 0, z: 1 } },
        { by: "b", turn: { x: 1, y: 0, z: 0 } },
      ], reach: { y: 5 },
    }, with: { part: null, offset: { x: 3, y: 4 } } }],
  }, {}, {}, {});
  assert.ok(result.success, JSON.stringify(result));
  assert.equal(result.value.values.lift, 0);
  assert.ok(nclose(result.value.values.a!, -36.869897645844, 1e-10));
  assert.equal(result.value.values.b, 0);
  assert.equal(result.warnings?.[0]?.reason, "Other solutions for lift include 8.");
});

test("a slide between two turns follows its rotated axis at the closed lower bound", () => {
  const result = AutoMovieGeometryPartLaws.bind({
    part: block,
    unknowns: [
      { id: "b", min: -45, max: 45, start: 10 },
      { id: "lift", min: 1, max: 3, start: 2 },
      { id: "a", min: 60, max: 110, start: 70 },
    ],
    equations: [{ type: "meet", of: { part: null, offset: { x: 4, y: -2 } }, with: {
      part: null, offset: { x: 7, y: -2 }, moves: [
        { by: "a", turn: { x: 0, y: 0, z: 1 } },
        { by: "lift", slide: { x: 0, y: 2, z: 0 } },
        { by: "b", turn: { x: 1, y: 0, z: 0 } },
      ], reach: { y: 1 },
    } }],
  }, {}, {}, {});
  assert.ok(result.success, JSON.stringify(result));
  assert.deepEqual(result.value.values, { b: 0, lift: 1, a: 90 });
  assert.deepEqual(result.warnings ?? [], []);
});

test("three simultaneous moves recover a signed slide after both rotations", () => {
  const result = AutoMovieGeometryPartLaws.bind({
    part: block,
    unknowns: [
      { id: "extension", min: -6, max: -1, start: -2 },
      { id: "a", min: -60, max: 60, start: 15 },
      { id: "b", min: -45, max: 45, start: -15 },
    ],
    equations: [{ type: "meet", of: {
      part: null, moves: [
        { by: "a", turn: { x: 0, y: 0, z: 1 } },
        { by: "b", turn: { x: 1, y: 0, z: 0 } },
        { by: "extension", slide: { x: 0, y: -1, z: 0 } },
      ],
    }, with: { part: null, offset: { x: 3, y: 4 } } }],
  }, {}, {}, {});
  assert.ok(result.success, JSON.stringify(result));
  assert.equal(result.value.values.extension, -5);
  assert.ok(nclose(result.value.values.a!, -36.869897645844, 1e-10));
  assert.equal(result.value.values.b, 0);
  assert.deepEqual(result.warnings ?? [], []);
});

test("a slide tangent to a two-turn reach retains the repeated root", () => {
  const result = AutoMovieGeometryPartLaws.bind({
    part: block,
    unknowns: [
      { id: "x", min: -2, max: 2, start: -1 },
      { id: "a", min: -45, max: 45, start: 25 },
      { id: "b", min: -45, max: 45, start: -15 },
    ],
    equations: [{ type: "meet", of: {
      part: null, moves: [
        { by: "x", slide: { x: 1, y: 0, z: 0 } },
        { by: "a", turn: { x: 0, y: 0, z: 1 } },
        { by: "b", turn: { x: 1, y: 0, z: 0 } },
      ], reach: { y: 1 },
    }, with: { part: null, offset: { y: 1 } } }],
  }, {}, {}, {});
  assert.ok(result.success, JSON.stringify(result));
  assert.deepEqual(result.value.values, { x: 0, a: 0, b: 0 });
  assert.deepEqual(result.warnings ?? [], []);
});

test("three simultaneous moves with a free axial turn keep the unresolved root finding", () => {
  const result = AutoMovieGeometryPartLaws.bind({
    part: block,
    unknowns: [
      { id: "lift", min: 0, max: 2, start: 1 },
      { id: "a", min: -30, max: 30, start: 0 },
      { id: "b", min: -30, max: 30, start: 15 },
    ],
    equations: [{ type: "meet", of: {
      part: null, moves: [
        { by: "lift", slide: { x: 0, y: 1, z: 0 } },
        { by: "a", turn: { x: 0, y: 0, z: 1 } },
        { by: "b", turn: { x: 0, y: 1, z: 0 } },
      ], reach: { y: 1 },
    }, with: { part: null, offset: { y: 2 } } }],
  }, {}, {}, {});
  assert.ok(result.success, JSON.stringify(result));
  assert.deepEqual(result.value.values, { lift: 1, a: 0, b: 15 });
  assert.deepEqual(result.warnings?.map(({ kind, segments }) => [kind, ...segments]),
    [["missing", "unknowns", 2], ["undecided", "equations", 0]]);
  assert.ok(result.warnings?.some(({ kind, segments }) =>
    kind === "undecided" && segments[0] === "equations" && segments[1] === 0));
});

test("a tangent root, two simple roots, an impossible radius and a free dimension stay distinct", () => {
  const solve = (distance: number) => AutoMovieGeometryPartLaws.bind({
    part: block, unknowns: [{ id: "x", min: -8, max: 8, start: 6 }, { id: "free", min: 2, max: 4 }],
    equations: [{
      type: "distance", distance, from: { part: null },
      of: { part: null, offset: { x: -1, z: 3 }, moves: [{ by: "x", slide: { x: 1, y: 0, z: 0 } }] },
    }],
  }, {}, {}, {});
  const tangent = solve(3);
  assert.ok(tangent.success);
  assert.deepEqual(tangent.value.values, { x: 1, free: 3 });
  assert.deepEqual(tangent.warnings?.map(({ segments }) => segments), [["unknowns", 1]]);
  const nearer = solve(5);
  assert.ok(nearer.success);
  assert.equal(nearer.value.values.x, 5);
  assert.equal(nearer.warnings?.length, 2);
  const impossible = solve(2);
  assert.ok(!impossible.success && impossible.value);
  assert.deepEqual(impossible.errors.map(({ segments }) => segments), [["equations", 0]]);
});

test("posed checks sample limits and the interior only on demand, with each fault at its declaration", () => {
  const root: IAutoMoviePartUse = {
    part: track(0, -1),
    relations: [
      { type: "apart", things: ["car"], from: ["stop"] },
      { type: "clear", things: ["car"], normal: { x: 0, y: -1, z: 0 } },
      { type: "above", things: ["car"] },
      { type: "inside", things: ["car"], of: "stop" },
      { type: "on", things: ["car"], of: "stop" },
      { type: "apart", things: ["car"], from: ["stop"], poses: [[]] },
    ],
    fits: [{ parts: ["stop", "car"], depth: 0.125 }],
    acoustic: "metal",
  };
  const compiled = assemble(root);
  let reads = 0;
  const counted = { ...compiled, get joints() { ++reads; return compiled.joints; } };
  assert.equal(AutoMovieGeometryPartLaws.acoustic(counted).value, "metal");
  assert.equal(reads, 0);
  const relations = AutoMovieGeometryPartLaws.relations(counted);
  assert.ok(reads > 0);
  assert.ok(!relations.success && relations.value);
  assert.equal(relations.value.length, 6);
  assert.deepEqual(relations.errors.map(({ segments }) => segments),
    [0, 1, 2, 3, 4].map((i) => ["root", "relations", i]));
  for (const [i, expected] of [0.375, 1.125, 1.125, 0.875, 0.625].entries()) {
    const { value, reason } = relations.errors[i]!;
    assert.ok(typeof value === "number" && nclose(value, expected, 1e-12), reason);
  }
  const fits = AutoMovieGeometryPartLaws.fits(compiled);
  assert.ok(!fits.success && fits.value);
  assert.deepEqual(fits.errors.map(({ segments }) => segments), [["root", "fits", 0]]);
  assert.equal(fits.value[0]!.depth, 0.125);
  assert.equal(fits.errors[0]!.value, 0.25);
});

test("a later binding error follows an earlier pose fault and disabled inputs stay unread", () => {
  const compiled = assemble({
    part: ball, relations: [
      { type: "above", things: ["."] },
      { type: "above", things: ["."], enabled: 0, distance: { dimension: "absent" } },
      { type: "above", things: ["."], distance: { dimension: "absent" } },
    ],
  });
  const result = AutoMovieGeometryPartLaws.relations(compiled);
  assert.ok(!result.success && result.value);
  assert.equal(result.value.length, 1);
  assert.equal(result.errors[0]!.value, 0.125);
  assert.deepEqual(result.errors.map(({ segments }) => segments),
    [["root", "relations", 0], ["root", "relations", 2]]);
});

test("an explicit contact depth comes from the two rest projections and does not grow with the slide", () => {
  const compiled = assemble({ part: track(0, -0.25), fits: [
    { parts: ["car", "stop"], contact: { x: 0, y: 2, z: 0 } },
  ] });
  const result = AutoMovieGeometryPartLaws.fits(compiled);
  assert.ok(!result.success && result.value);
  assert.equal(result.value[0]!.depth, 0.125);
  assert.equal(result.errors[0]!.value, 0.25);
});

const beam = {
  length: 2, radius: 0.04, tip: 0.01, stiffness: 1e9, density: 600, leaves: 0.5, damping: 0.1,
};
const pair = { against: "stone", source: "measured", static: 0.7, kinetic: 0.5 };

test("the same mass bound scales moments before eager and deferred reads and leaves the other products independent", () => {
  const root: IAutoMoviePartUse = {
    part: block, correction: { type: "bound-mass", minimum: { dimension: "mass" }, source: "specification" },
    frictions: { ".": [{ ...pair, static: { dimension: "coefficient" } }] },
    stems: { ".": { ...beam, length: { dimension: "span" } } },
    acoustic: { type: "modes", contactSeconds: 0.002, modes: [{ hz: 440, gain: 1, decaySeconds: 0.7 }] },
  };
  for (const defer of [true, false]) {
    const result = AutoMovieGeometryModel.assemblePart({
      id: "body", root, bindings: { mass: 3, span: 2, coefficient: 0.7 },
      units: { mass: "kg", span: "m", coefficient: "" }, ...(defer && { mass: "omit" as const }),
    });
    assert.ok(result.success, JSON.stringify(result.success || result.errors));
    const compiled = AutoMovieGeometryModel.finishPartMass(result.value);
    const key = compiled.features[0]!.partId;
    assert.equal(compiled.masses[key], 3);
    const moment = compiled.moments[key]!;
    assert.deepEqual(moment.centerOfMass, { x: 0, y: 0, z: 0 });
    // A uniform cube has principal moment mass * side² / 6.
    assert.ok(vclose(moment.inertia, { x: 0.125, y: 0.125, z: 0.125 }, 1e-12));
    assert.deepEqual(AutoMovieGeometryPartLaws.frictions(compiled).value, { [key]: [pair] });
    assert.deepEqual(AutoMovieGeometryPartLaws.beams(compiled).value, { [key]: beam });
    assert.deepEqual(AutoMovieGeometryPartLaws.acoustic(compiled).value, root.acoustic);
  }
  const untouched = assemble({ part: block });
  assert.equal(Object.values(untouched.masses)[0], 1);
});

test("a failed mass bound preserves the original mass and each requested projection keeps its own faults", () => {
  const result = AutoMovieGeometryModel.assemblePart({ id: "body", root: {
    part: block, correction: { type: "bound-mass", minimum: -1, source: "specification" },
    frictions: { ".": [{ ...pair, kinetic: 1 }, pair], missing: [pair] },
    stems: { ".": { ...beam, density: -1, damping: 1 } },
    acoustic: { type: "modes", contactSeconds: 0.002, modes: [{ hz: -1, gain: 1, decaySeconds: 0.7 }] },
  } });
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [["root", "correction"]]);
  const compiled = result.value;
  const key = compiled.features[0]!.partId;
  assert.equal(compiled.masses[key], 1);
  const friction = AutoMovieGeometryPartLaws.frictions(compiled);
  assert.ok(!friction.success);
  assert.deepEqual(friction.value, { [key]: [pair] });
  assert.deepEqual(friction.errors.map(({ segments }) => segments), [
    ["root", "frictions", ".", 0, "kinetic"], ["root", "frictions", "missing"],
  ]);
  const beams = AutoMovieGeometryPartLaws.beams(compiled);
  assert.ok(!beams.success);
  assert.deepEqual(beams.errors.map(({ segments }) => segments), [
    ["root", "stems", ".", "density"], ["root", "stems", ".", "damping"],
  ]);
  const sound = AutoMovieGeometryPartLaws.acoustic(compiled);
  assert.ok(!sound.success);
  assert.deepEqual(sound.errors.map(({ segments }) => segments), [["root", "acoustic", "modes", 0, "hz"]]);
});
