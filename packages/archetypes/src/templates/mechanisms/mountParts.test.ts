import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeChain } from "./AutoMovieArchetypeChain";
import { AutoMovieArchetypeFrame } from "./AutoMovieArchetypeFrame";
import { AutoMovieArchetypeHeldTool } from "./AutoMovieArchetypeHeldTool";
import { AutoMovieArchetypeKeyField } from "./AutoMovieArchetypeKeyField";
import { AutoMovieArchetypeLeaves } from "./AutoMovieArchetypeLeaves";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeRotor } from "./AutoMovieArchetypeRotor";
import { AutoMovieArchetypeRunner } from "./AutoMovieArchetypeRunner";
import { AutoMovieArchetypeShell } from "./AutoMovieArchetypeShell";
import { AutoMovieArchetypeWheelModule } from "../vehicles/AutoMovieArchetypeWheelModule";

const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
const port = { frame, accepts: "both" } as const;
const point = { frame, surface: { type: "point" } } as const;
const body = AutoMovieArchetypePart.frame({ first: port, second: port }, { grip: point, end: point });
const item = {
  part: AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
      material: "oak", weight: { type: "measured", kg: 1 },
    },
    ports: { foot: port, face: port },
  }),
  demand: { mount: "foot" },
};

function conflicts(part: IAutoMoviePartAssembly) {
  const compiler = new AutoMovieCompiler();
  try {
    return readPartProducts(compiler, part).errors
      .filter(({ kind }) => kind === "conflict")
      .map(({ path, value }) => [path.match(/variants\[\d+\]\.(\w+)/)?.[1], value]);
  } finally {
    compiler.close();
  }
}

test("a frame cannot silently replace its base with a repeated member", () => {
  const part = AutoMovieArchetypeFrame.part({
    base: "unit", body,
    members: { unit: { ...item, at: { copies: { a: AutoMovieArchetypePart.ref("unit", "first") } } } },
  });
  assert.deepEqual(conflicts(part), [["uses", "unit"]]);
  assert.deepEqual(part.uses.unit!.part, body);
});

test("a rotor keeps the hub when a blade has its name", () => {
  const part = AutoMovieArchetypeRotor.part({
    base: "stand", body, hub: { ...item, at: AutoMovieArchetypePart.ref("stand", "first") },
    members: { hub: { ...item, socket: "face" } },
  });
  assert.deepEqual(conflicts(part), [["uses", "hub"], ["joins", "hub"]]);
  assert.equal(part.joins.hub!.type, "hinge");
});

test("a copied member cannot overwrite a join or a forwarded port", () => {
  const part = AutoMovieArchetypeFrame.part({ base: "root", body, members: {
    first: { ...item, at: AutoMovieArchetypePart.ref("root", "first"), joinName: "fit-a",
      publish: { ports: { "tip-a": "face" } } },
    next: { ...item, at: { copies: { a: AutoMovieArchetypePart.ref("root", "second") } }, joinName: "fit",
      publish: { ports: { tip: "face" } } },
  } });
  assert.deepEqual(conflicts(part), [["joins", "fit-a"], ["ports", "tip-a"]]);
  assert.equal(part.joins["fit-a"]!.to.use, "first");
  assert.deepEqual(part.ports!["tip-a"], AutoMovieArchetypePart.ref("first", "face"));
});

test("a working end cannot replace a grip at the same public site", () => {
  const grip = AutoMovieArchetypePart.ref("tool", "grip");
  const part = AutoMovieArchetypeHeldTool.part({ base: "tool", handle: body, fittings: {},
    grips: { contact: grip }, ends: { contact: AutoMovieArchetypePart.ref("tool", "end") } });
  assert.deepEqual(conflicts(part), [["sites", "contact"]]);
  assert.deepEqual(part.sites!.contact, grip);
});

test("two pressed rows cannot publish the same control or site", () => {
  const key = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.02, height: 0.014, depth: 0.1 },
      material: "plastic", weight: { type: "measured", kg: 0.04 },
    },
    ports: {
      base: { frame, accepts: "base" },
      joint: { frame, accepts: "base" },
    },
    sites: { push: point },
  });
  const part = AutoMovieArchetypeKeyField.part({ base: "bed", body, keys: {
    upper: { type: "pressed", part: key, copies: [{ key: "c", site: "upperFace", at: AutoMovieArchetypePart.ref("bed", "first") }] },
    lower: { type: "pressed", part: key, copies: [{ key: "c", site: "lowerFace", at: AutoMovieArchetypePart.ref("bed", "second") }] },
  } });
  assert.deepEqual(conflicts(part), [["joins", "key:c"], ["controls", "c"]]);
  assert.deepEqual(part.controls!.c, AutoMovieArchetypePart.ref("upper", "press", "c"));
  assert.deepEqual(part.sites!.upperFace, AutoMovieArchetypePart.ref("upper", "face", "c"));
  assert.deepEqual(part.sites!.lowerFace, AutoMovieArchetypePart.ref("lower", "face", "c"));
});

const portAt = (x: number, y = 0) => ({
  frame: { xyz: [x, y, 0], xyzw: [0, 0, 0, 1] }, accepts: "both",
} as const);
const spot = (x: number) => ({ frame: portAt(x).frame, surface: { type: "point" } } as const);
const beam = AutoMovieArchetypePart.leaf({
  element: {
    shape: { type: "box", width: 0.8, height: 0.1, depth: 0.08 },
    material: "oak", weight: { type: "measured", kg: 2 },
  },
  ports: { east: portAt(0.4), west: portAt(-0.4) },
  sites: { centre: spot(0) },
});
const root = { base: "beam", body: beam };
const east = AutoMovieArchetypePart.ref("beam", "east");
const west = AutoMovieArchetypePart.ref("beam", "west");
function block(length = 0.2, kg = 0.5) {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: length, height: 0.06, depth: 0.06 },
      material: "oak", weight: { type: "measured", kg },
    },
    ports: { socket: portAt(-length / 2), edge: portAt(length / 2) },
    sites: { contact: spot(length / 2) },
  });
}

const member = {
  part: block(), demand: { mount: "socket" },
  publish: { ports: { tip: "edge" }, sites: { point: "contact" } },
};
const bad = { ...member, demand: { mount: "absent" } };

function assemble(part: IAutoMoviePartAssembly) {
  return AutoMovieGeometryModel.assemblePart({ id: "bench", root: AutoMovieArchetypePart.use(part) });
}

function missing(part: IAutoMoviePartAssembly, slot: string, sibling: string, field = "mount", name = "absent") {
  const result = assemble(part);
  assert.equal(result.success, false);
  const findings = result.errors.filter(({ segments }) => segments.includes("slot"));
  assert.deepEqual(findings.map(({ kind, segments, value }) => [
    kind, segments.includes(slot), segments.slice(segments.indexOf("slot") + 1).join("."), value,
  ]), [["reference", true, "demand." + field, name]]);
  assert.ok(result.value);
  const parts = result.value.model.parts;
  const from = (use: string) => parts.filter(({ id }) => id.startsWith(use + ":") || id.startsWith(use + "["));
  const ids = parts.map(({ id }) => id).join(", ");
  assert.ok(from(sibling).length, `lost sibling ${sibling} among ${ids}`);
  const supplied = from(slot);
  assert.ok(supplied.length, `lost filling ${slot} among ${ids}`);
  if (field === "mount" && slot !== "testRow") {
    const { x, y, z } = supplied[0]!.transform?.translation ?? { x: 0, y: 0, z: 0 };
    assertTriple([x, y, z], [0, 0, 0], "unmounted block");
  }
  return result.value;
}

test("a frame member renames both contacts and keeps each keyed place independent", () => {
  const row = (socket: string, both: boolean) => AutoMovieArchetypeFrame.part({
    ...root,
    members: {
      unit: {
        part: AutoMovieArchetypePart.use(block(), { slot: { names: {
          ports: { pin: socket, end: "edge" }, sites: { touch: "contact" },
        } } }),
        demand: { mount: "pin", ports: { end: {} }, sites: { touch: { surface: "point" } } },
        at: { copies: both ? { a: east, b: west } : { a: east } },
        publish: { ports: { tip: "end" }, sites: { point: "touch" } },
      },
    },
  });
  for (const both of [true, false]) {
    const bundle = row("socket", both);
    assert.deepEqual(bundle.uses.unit?.copies, both ? [{ key: "a" }, { key: "b" }] : [{ key: "a" }]);
    assert.deepEqual(bundle.ports?.["tip-a"], { use: "unit", name: "end", key: "a" });
    assert.deepEqual(bundle.sites?.["point-b"], both ? { use: "unit", name: "touch", key: "b" } : undefined);
    readPart(bundle, (r) => {
      r.stands("tip-a", [0.6, 0, 0]);
      if (both) r.stands("tip-b", [-0.2, 0, 0]);
      assert.deepEqual(r.sites().slice().sort(), both ? ["point-a", "point-b"] : ["point-a"]);
      assertNear(r.weigh().mass, both ? 3 : 2.5, "occupied places");
    });
  }
  missing(row("absent", false), "unit", "beam");
});

test("a frame keeps the supplied length and mass and reports the exact receiving slot", () => {
  const fixed = { part: block(), demand: member.demand, at: west, publish: { ports: { other: "edge" } } };
  const build = (length: number, kg: number) => AutoMovieArchetypeFrame.part({ ...root, members: {
    fixed, insert: { ...member, part: block(length, kg), at: east, demand: { mount: "socket", maxSize: { x: 0.35 } } },
  } });
  for (const [length, kg] of [[0.2, 0.5], [0.3, 1.2]] as const)
    readPart(build(length, kg), (r) => {
      r.stands("tip", [0.4 + length, 0, 0]);
      r.stands("other", [-0.2, 0, 0]);
      assertNear(r.weigh().mass, 2.5 + kg, "replacement");
    });
  readPart(AutoMovieArchetypeFrame.part({ ...root, members: { fixed } }), (r) => {
    r.stands("other", [-0.2, 0, 0]);
    assert.deepEqual(r.sites(), []);
    assertNear(r.weigh().mass, 2.5, "one insert");
  });
  const over = build(0.4, 1.2);
  assert.deepEqual(over.uses.insert?.slot?.demand, { mount: "socket", maxSize: { x: 0.35 } });
  const failed = assemble(over);
  assert.equal(failed.success, false);
  assert.deepEqual(failed.errors.map(({ kind, segments }) => [kind, ...segments.slice(-5)]),
    [["range", "insert", "slot", "demand", "maxSize", "x"]]);
  assert.ok(failed.value);
  const oversized = failed.value.model.parts.find(({ id }) => id.startsWith("insert:"));
  assert.ok(oversized?.geometry.type === "primitive" && oversized.geometry.shape.type === "box");
  assertNear(oversized.geometry.shape.width, 0.4, "untrimmed filling");
  assert.ok(failed.value.ports.other);
});

test("a missing mount on the second link leaves the first link in place", () => {
  const link = { ...member, tip: "edge", publish: { ports: { elbow: "edge" } } };
  const arm = AutoMovieArchetypeChain.arm({ ...root, socket: "east", links: {
    upper: link, lower: { ...bad, tip: "edge", publish: {} },
  } });
  assert.deepEqual(arm.joins.lower?.from, { use: "upper", name: "edge" });
  assert.deepEqual(arm.joins.lower?.to, { use: "lower", name: "absent" });
  const remaining = missing(arm, "lower", "upper");
  assert.ok(remaining.ports.elbow);
  const first = requireArchetypeFixture(assemble(AutoMovieArchetypeChain.arm({ ...root, socket: "east", links: { upper: link } })));
  assert.deepEqual(remaining.ports.elbow, first.ports.elbow);
});

test("a rejected twig preserves the separate branch and its end", () => {
  const branch = { ...member, at: west };
  const bare = requireArchetypeFixture(assemble(AutoMovieArchetypeChain.growth(root, { branch })));
  const tree = AutoMovieArchetypeChain.growth(root, {
    branch, twig: { ...bad, at: east, publish: { ports: { bud: "edge" } } },
  });
  assert.deepEqual(tree.joins.branch?.from, west);
  assert.deepEqual(tree.joins.twig?.from, east);
  const failed = missing(tree, "twig", "branch");
  assert.deepEqual(failed.ports.tip, bare.ports.tip);
  assert.deepEqual(failed.sites.point, bare.sites.point);
});

test("a leaf turns by the difference from home and disappears with its control", () => {
  const page = { ...member, at: east, swing: [-30, 90], home: 30 } as const;
  const book = AutoMovieArchetypeLeaves.part({ ...root, leaves: { page } });
  assert.deepEqual(book.joins.page, {
    type: "hinge", from: east, to: { use: "page", name: "socket" }, range: [-30, 90], home: 30,
  });
  readPart(book, (r) => {
    r.stands("tip", [0.6, 0, 0]);
    for (const angle of [-30, 0, 30, 60, 90]) {
      const a = (angle - 30) * Math.PI / 180;
      assertTriple(r.port("tip", { page: angle }).at, [0.4 + 0.2 * Math.cos(a), 0, -0.2 * Math.sin(a)], "edge");
    }
    r.refuses({ page: -30.01 }, { page: 90.01 });
  });
  readPart(AutoMovieArchetypeLeaves.part({ ...root, leaves: {} }), (r) => {
    r.omits("page");
    assert.deepEqual(r.sites(), []);
    assertNear(r.weigh().mass, 2, "bare beam");
  });
  missing(AutoMovieArchetypeLeaves.part({ ...root, leaves: { page: { ...page, demand: bad.demand } } }), "page", "beam");
});

test("a rotor carries the socket and blade through signed turns and loses only the omitted blade", () => {
  const hub = { part: block(), at: east, demand: member.demand, publish: { ports: { rim: "edge" } } };
  const housing = { ...root, hub, hubName: "shaft" };
  for (const fitted of [true, false]) {
    const rotor = AutoMovieArchetypeRotor.part({ ...housing, members: fitted ? { blade: { ...member, socket: "edge" } } : {} });
    assert.deepEqual(rotor.joins.blade?.from, fitted ? { use: "shaft", name: "edge" } : undefined);
    assert.deepEqual(rotor.controls?.shaft, { joint: "shaft" });
    readPart(rotor, (r) => {
      for (const shaft of [-90, 0, 90, 180, 450]) {
        const a = shaft * Math.PI / 180;
        const point = (radius: number) => [0.4 + radius * Math.cos(a), 0, -radius * Math.sin(a)] as const;
        assertTriple(r.port("rim", { shaft }).at, point(0.2), "hub");
        if (fitted) assertTriple(r.port("tip", { shaft }).at, point(0.4), "blade");
      }
      assert.deepEqual(r.sites(), fitted ? ["point"] : []);
      assertNear(r.weigh().mass, fitted ? 3 : 2.5, "rotor");
    });
  }
  missing(AutoMovieArchetypeRotor.part({ ...housing, members: { blade: { ...bad, socket: "edge" } } }), "blade", "shaft");
});

function plainKey(stroke: number, kg: number): IAutoMoviePartAssembly {
  const [width, height, length] = [0.02, 0.014, 0.1];
  const half = height / 2;
  const up = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const down = { xyz: [0, 0, 0], xyzw: [1, 0, 0, 0] } as const;
  return AutoMovieArchetypePart.assemble({
    base: "slot",
    uses: {
      slot: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: { frame: up, accepts: "base" },
        track: { frame: down, accepts: "support" },
      })),
      cap: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width, height, depth: length },
          material: "plastic",
          weight: { type: "measured", kg },
        },
        ports: { mount: { frame: { xyz: [0, -half, 0], xyzw: down.xyzw }, accepts: "base" } },
        sites: {
          face: {
            frame: { xyz: [0, half, 0], xyzw: up.xyzw },
            surface: { type: "rectangle", width, depth: length },
          },
        },
      })),
    },
    joins: {
      press: { type: "slide", from: AutoMovieArchetypePart.ref("slot", "track"), to: AutoMovieArchetypePart.ref("cap", "mount"), range: [0, stroke] },
    },
    controls: { press: { joint: "press" } },
    ports: { base: AutoMovieArchetypePart.ref("slot", "base") },
    sites: { face: AutoMovieArchetypePart.ref("cap", "face") },
  });
}

test("each missing key role identifies its row and preserves the other key", () => {
  const key = plainKey(0.006, 0.04);
  const build = (part: IAutoMoviePartAssembly) => AutoMovieArchetypeKeyField.part({ ...root, keys: {
    sound: { type: "pressed", part: key, copies: [{ key: "one", site: "oneFace", at: east }] },
    testRow: { type: "pressed", part, copies: [{ key: "two", site: "twoFace", at: west }] },
  } });
  const keyboard = build(key);
  assert.deepEqual(keyboard.controls?.one, { use: "sound", name: "press", key: "one" });
  assert.deepEqual(keyboard.sites?.twoFace, { use: "testRow", name: "face", key: "two" });
  assert.deepEqual(keyboard.joins["key:two"]?.from, west);
  const good = requireArchetypeFixture(assemble(keyboard));
  assert.ok(good.sites.twoFace && good.controls.one);
  for (const [part, field, name] of [
    [{ ...key, controls: {} }, "controls.press", "press"],
    [{ ...key, sites: {} }, "sites.face", "face"],
    [{ ...key, ports: {} }, "mount", "base"],
  ] as const) {
    const kept = missing(build(part), "testRow", "sound", field, name);
    assert.deepEqual(kept.sites.oneFace, good.sites.oneFace);
    assert.deepEqual(kept.controls.one, good.controls.one);
  }
});

test("a held brush aligns its replaceable end with an offset handle and carries the mass budget", () => {
  const brush = AutoMovieArchetypeHeldTool.part({
    base: "beam", handle: beam,
    fittings: { head: {
      ...member, at: east, part: AutoMovieArchetypePart.leaf({
        ...block(), element: { ...block().element, weight: { type: "allocated" } },
      }),
    } },
    grips: { hold: AutoMovieArchetypePart.ref("beam", "centre") }, ends: { brush: AutoMovieArchetypePart.ref("head", "contact") },
    totalKg: 2.9,
  });
  assert.deepEqual(brush.sites?.hold, { use: "beam", name: "centre" });
  assert.deepEqual(brush.sites?.brush, { use: "head", name: "contact" });
  assert.equal(brush.totalKg, 2.9);
  const fixture = openPartFixture({ brush });
  try {
    const ref = { target: "part-model", id: "brush" } as const;
    const sites = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "affordances" }));
    assertNear(sites.find(({ id }) => id === "brush")!.frame.translation.x, 0.6, "bristles");
    assertNear(sites.find(({ id }) => id === "hold")!.frame.translation.x, 0, "handle");
    assertTriple(fixture.port("brush", "tip").at, [0.6, 0, 0], "mounted end");
    assertNear(fixture.weigh("brush").mass, 2.9, "loaded brush");
  } finally {
    fixture.close();
  }
});

test("a runner forwards a tyre band and its allocated weight only while the wheel is present", () => {
  const deck = AutoMovieArchetypePart.leaf({ ...beam, element: { ...beam.element, weight: { type: "allocated" } } });
  for (const rolling of [true, false]) {
    const runner = AutoMovieArchetypeRunner.part({
      base: "beam", body: deck, totalKg: 42,
      gear: { wheel: rolling ? {
        part: AutoMovieArchetypeWheelModule.compose(), at: east, demand: { mount: "base" },
        publish: { ports: { mark: "mark" }, controls: { roll: "spin" } },
      } : undefined },
      ...(rolling ? { bands: { tread: AutoMovieArchetypePart.ref("wheel", "road") } } : {}),
    });
    assert.deepEqual(runner.bands?.tread, rolling ? { use: "wheel", name: "road" } : undefined);
    assert.deepEqual(runner.controls?.roll, rolling ? { use: "wheel", name: "spin" } : undefined);
    const result = requireArchetypeFixture(assemble(runner));
    assert.deepEqual(Object.keys(result.bands), rolling ? ["tread"] : []);
    if (rolling) assertNear(result.bands.tread!.radius, 0.3, "tyre");
    readPart(runner, (r) => {
      assertNear(r.weigh().mass, 42, "total");
      if (rolling) assertTriple(r.port("mark", { roll: 90 }).at, [0.4, 0.14, -0.3], "wheel");
      else r.omits("roll");
    });
  }
});

test("a shell keeps the body when a sliding cover is absent or ill fitting", () => {
  const track = { type: "slide", range: [0, 0.3] } as const;
  const shell = AutoMovieArchetypeShell.part({ ...root, panels: { cover: { ...member, at: east, joint: track } } });
  assert.deepEqual(shell.joins.cover, { ...track, from: east, to: { use: "cover", name: "socket" } });
  readPart(shell, (r) => {
    r.shifts("tip", { cover: 0.3 }, [0, 0.3, 0]);
    r.refuses({ cover: 0.301 });
  });
  readPart(AutoMovieArchetypeShell.part({ ...root, panels: {} }), (r) => {
    r.omits("cover");
    assert.deepEqual(r.sites(), []);
    assertNear(r.weigh().mass, 2, "bare shell");
  });
  missing(AutoMovieArchetypeShell.part({ ...root, panels: { cover: { ...bad, at: east, joint: track } } }), "cover", "beam");
});
