import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelLine, IAutoMovieModelPart, IAutoMovieModelPlace,
  IAutoMovieModelReader, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelRecord } from "../model-runtime/IModelRecord";
import { modelAttempt } from "../model-runtime/modelAttempt";
import { modelKey } from "../model-runtime/modelKey";
import { modelReader } from "../model-runtime/modelReader";
import { axis, identity } from "../rigid-transforms/transform";
import { assembleTestModel } from "../test/model/assembleTestModel";
import { prepareLines } from "./prepareLines";

// A 3-4-5 triangle with a grip a quarter of the hypotenuse beyond the origin.
const rein: IAutoMovieModelLine = {
  id: "strap", from: { part: null, contact: "hand", overhang: 1.25 },
  to: { part: "bit" }, radius: 0.02, length: 6.25, share: 0,
};
// The same rein without a length of its own, which never hangs.
const { length: _length, ...tight } = rein;
const state: IAutoMovieModelReader.IState = { slide: [3] };
const along: IAutoMovieVector3 = { x: 0.6, y: 0.8, z: 0 };
const start: IAutoMovieVector3 = { x: -0.75, y: -1, z: 0 };
const finish: IAutoMovieVector3 = { x: 3, y: 4, z: 0 };

function compile(lines: readonly IAutoMovieModelLine[]): IModelRecord {
  return assembleTestModel({
    id: "rig", name: "rig", family: "case", dimensions: {}, stands: false,
    provenance: { bands: {}, models: {}, figures: {}, units: {} },
    parts: [{ id: "bit", shape: { type: "box", width: 1, depth: 1, height: 1 } }],
    connections: [{ child: { part: "bit" }, parent: { part: null, offset: { y: 4 } } }],
    joints: [{ id: "slide", kind: "slider", at: { part: null }, carries: ["bit"], travel: 3 }],
    sites: [
      { id: "hand", symmetry: "round", at: { part: null }, length: 2.5 },
      { id: "nock", at: { part: "bit" } },
    ],
    physics: { mass: 8, material: "wood" },
    lines, materials: [], images: [], fragments: [],
  });
}

function cylinder(parts: readonly IAutoMovieModelPart[], id: string, height: number,
  center: IAutoMovieVector3, direction: IAutoMovieVector3): void {
  const part: IAutoMovieModelPart | undefined = parts.find((p) => p.id === id);
  assert.ok(part?.transform && part.geometry.type === "primitive" && part.geometry.shape.type === "cylinder");
  assert.ok(nclose(part.geometry.shape.height, height, 1e-12));
  assert.ok(vclose(part.transform.translation, center, 1e-12));
  assert.ok(vclose(axis(part.transform, "y"), direction, 1e-12));
}

test("replays only requested guide clearance findings across moving, restored and overridden frames", (): void => {
  const misses: string[] = [];
  for (const cylinder of [false, true]) for (const reverse of [false, true]) {
    const id: string = reverse ? "tow" : "fall";
    const other: IAutoMovieModelLine = {
      id: "free", radius: 0.02, share: 0, from: { part: null, offset: { x: 8 } }, to: { part: "bit" },
    };
    const radius: number = cylinder ? 0.75 : 1;
    const round = {
      radius, clearance: 1 - radius,
      ...(cylinder && { axis: { x: 0, y: 0, z: 1 } }),
    };
    const line: IAutoMovieModelLine = {
      ...tight, id,
      through: [{ at: { part: "bit", offset: { x: -2, y: -4 } }, round }],
    };
    const record: IModelRecord = compile(reverse ? [line, other] : [other, line]);
    const omitted: IAutoMovieModelLine = {
      ...line,
      through: [{ at: line.through![0]!.at, round: { radius, ...(cylinder && { axis: round.axis }) } }],
    };
    const passive: IModelRecord = compile(reverse ? [omitted, other] : [other, omitted]);
    const preparation: IAutoMovieModelReader.IPreparation = {
      tables: ["pose", "mesh", "site", "span", "repose"], sites: ["hand", "nock"],
    };
    const reader: IAutoMovieModelReader = modelReader(record, preparation);
    const quiet: IAutoMovieModelReader = modelReader(passive, preparation);
    // The centre travels from x=-2 to the held origin and back. The
    // axial distance vanishes when slide=2, independent of the held tail.
    const into = { slide: [2] };
    const pose = { type: "pose", state: into } as const;
    const moved = { ...identity(), translation: { x: 2, y: 4, z: 0 } };
    const requests = [
      { type: "mesh", part: id, state: into },
      { type: "span", line: "free", state: into },
      pose,
      { type: "site", id: "hand", placement: identity(), state: into },
      { type: "mesh", part: "bit", state: into },
      { type: "site", id: "nock", placement: identity(), state: into },
      { type: "span", line: id, state: into },
      { type: "pose", state: {} },
      { type: "repose", contacts: {}, transforms: { bit: moved } },
      pose,
    ] as const;
    const batch = reader.batch(requests);
    const reversed = reader.batch([...requests].reverse());
    assert.deepEqual(reversed, [...batch].reverse());
    assert.deepEqual(quiet.read(pose).warnings ?? [], []);
    assert.deepEqual(quiet.read(pose).value, batch[2].value);
    for (const [i, request] of requests.entries()) {
      const answer = batch[i]!;
      assert.deepEqual(answer, reader.read(request));
      assert.ok(answer.success);
      const warnings = answer.warnings ?? [];
      if ([1, 4, 5, 7].includes(i)) assert.deepEqual(warnings, []);
      else {
        const [item] = warnings;
        if (warnings.length !== 1 || item?.kind !== "contact" || item.severity !== "warning" ||
            item.producer !== "model.line" || item.verdict?.type !== "violation" ||
            item.verdict.representation !== "proxy" || item.verdict.witness.subject !== id ||
            !item.reason.includes(id) || item.value !== 1 ||
            item.segments.join("/") !== `lines/${reverse ? 0 : 1}/through/0/round/clearance`)
          misses.push(JSON.stringify({ i, cylinder, reverse, warnings }));
      }
    }
    if (modelKey(record) === modelKey(passive)) misses.push(`missing clearance input in key for ${id}`);
  }
  assert.deepEqual(misses, []);
});

test("reads a single selected span without resolving another guide for any order of the pose batch", (): void => {
  const line = (id: string, offset: number): IAutoMovieModelLine => ({
    id, from: { part: null }, to: { part: "bit" }, radius: 0.02, share: 0,
    through: [{ at: { part: "bit", offset: { x: offset } }, round: { radius: 0.5 } }],
  });
  const record: IModelRecord = compile([line("primary", -4), line("unread", 4)]);
  const calls: number[] = [0, 0];
  const spans = record.model.spans.map((spec, i) => {
    const pass = spec.through![0]!;
    const radius: number = pass.round!.radius;
    return {
      ...spec,
      through: [{
        ...pass,
        round: { ...pass.round!, get radius(): number { calls[i] = calls[i]! + 1; return radius; } },
      }],
    };
  });
  const reader = modelReader({ ...record, model: { ...record.model, spans } }, {
    tables: ["span", "pose", "mesh"], sites: [],
  });
  const span = { type: "span", line: "primary", state } as const;
  const mesh = { type: "mesh", part: "primary", state } as const;
  const selected = reader.batch([span, mesh, span, mesh]);
  assert.deepEqual(selected.slice(0, 2), selected.slice(2));
  assert.ok(selected[0].success && nclose(selected[0].value.span.length, 5, 1e-12));
  assert.deepEqual(calls, [1, 0]);
  const complete = reader.batch([mesh, { type: "pose", state }, span]);
  assert.deepEqual(complete[0], selected[1]);
  assert.deepEqual(complete[2], selected[0]);
  assert.deepEqual(calls, [2, 1]);
});

test("a moving bit changes the grip, span, extent and drawn caps together", (): void => {
  const record: IModelRecord = compile([rein]);
  const reader: IAutoMovieModelReader = modelReader(record, {
    tables: ["span", "pose", "site", "extent", "mesh"], sites: ["hand"],
  });
  const [before, held, span, pose, extent, mesh, rest, missing] = reader.batch([
    { type: "mesh", part: "strap", state: {} },
    { type: "site", id: "hand", placement: identity(), state, u: 0 },
    { type: "span", line: "strap", state },
    { type: "pose", state },
    { type: "extent", parts: ["strap"], along, state },
    { type: "mesh", part: "strap", state },
    { type: "span", line: "strap", state: {} },
    { type: "extent", parts: ["strap"], along, state, geometry: "solids" },
  ]);
  assert.ok(before.success && held.success && span.success && pose.success && extent.success);
  assert.ok(mesh.success && rest.success && !missing.success);
  assert.ok(vclose(held.value.frame.translation, start, 1e-12));
  assert.ok(vclose(axis(held.value.frame, "x"), along, 1e-12));
  assert.ok(vclose(span.value.span.from, start, 1e-12));
  assert.ok(vclose(span.value.span.to, finish, 1e-12));
  assert.ok(nclose(span.value.span.length, 6.25, 1e-12) && !span.value.span.slack);
  assert.ok(nclose(rest.value.span.length, 5.25, 1e-12) && rest.value.span.slack);
  assert.ok(nclose(extent.value.min, -1.25, 1e-12) && nclose(extent.value.max, 5, 1e-12));
  cylinder(pose.value.parts, "strap", 6.25, { x: 1.125, y: 1.5, z: 0 }, along);
  const vertices: ArrayLike<number> = mesh.value.mesh.positions;
  let low: number = Infinity;
  let high: number = -Infinity;
  for (let i: number = 0; i < vertices.length; i += 3) {
    const station: number = vertices[i]! * 0.6 + vertices[i + 1]! * 0.8;
    low = Math.min(low, station);
    high = Math.max(high, station);
  }
  assert.ok(nclose(low, -1.25, 1e-12) && nclose(high, 5, 1e-12));
});

test("two strings meet at a moving nock without rotating it or assuming a rest length", (): void => {
  const record: IModelRecord = compile([0, 8].map((y: number): IAutoMovieModelLine => ({
    id: y ? "upper" : "lower", from: { part: null, offset: { y } },
    to: { part: "bit", contact: "nock" }, radius: 0.02, share: 0,
  })));
  const reader: IAutoMovieModelReader = modelReader(record, {
    tables: ["span", "pose", "site"], sites: ["nock"],
  });
  const [upper, lower, pose, nock] = reader.batch([
    { type: "span", line: "upper", state }, { type: "span", line: "lower", state },
    { type: "pose", state }, { type: "site", id: "nock", state, placement: identity() },
  ]);
  assert.ok(upper.success && lower.success && pose.success && nock.success);
  for (const { span } of [upper.value, lower.value]) {
    assert.ok(vclose(span.to, finish, 1e-12));
    assert.ok(nclose(span.length, 5, 1e-12) && !span.slack);
  }
  assert.ok(vclose(axis(nock.value.frame, "x"), { x: 1, y: 0, z: 0 }, 1e-12));
  cylinder(pose.value.parts, "lower", 5, { x: 1.5, y: 2, z: 0 }, along);
  cylinder(pose.value.parts, "upper", 5, { x: 1.5, y: 6, z: 0 }, { x: 0.6, y: -0.8, z: 0 });
});

test("a new grip placement changes both tails but preserves the measured rest mass", (): void => {
  const record: IModelRecord = compile([{ ...tight, share: 0.25,
    to: { part: "bit", contact: "nock", overhang: 0.5 } }]);
  const reader: IAutoMovieModelReader = modelReader(record, { tables: ["repose"], sites: [] });
  const [moved, direct, coincident] = reader.batch([
    { type: "repose", contacts: { hand: { ...identity(), translation: finish } } },
    { type: "repose", contacts: {}, transforms: { [rein.id]: identity() } },
    { type: "repose", contacts: { nock: identity() } },
  ]);
  assert.ok(moved.success && !direct.success && !coincident.success);
  const left: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
  cylinder(moved.value.model.parts, "strap", 4.75, { x: 1.875, y: 4, z: 0 }, left);
  for (const site of moved.value.model.affordances)
    if (site.id === "hand" || site.id === "nock") assert.ok(vclose(axis(site.frame, "x"), left, 1e-12));
  assert.ok(nclose(moved.value.model.masses[rein.id]!, 2, 1e-12));
  assert.ok(nclose(moved.value.model.properties!.mass, 8, 1e-12));
});

test("a slider base stays fixed while its carried socket travels", (): void => {
  const record: IModelRecord = compile([{
    id: "cord", from: { part: null, contact: "slide" }, to: { part: "bit", contact: "nock" },
    radius: 0.02, share: 0,
  }]);
  const reader: IAutoMovieModelReader = modelReader(record, { tables: ["pose"], sites: [] });
  const pose = reader.read({ type: "pose", state });
  assert.ok(pose.success);
  cylinder(pose.value.parts, "cord", 5, { x: 1.5, y: 2, z: 0 }, along);
});

test("a span moves only its anchors and a full pose shares those same reads", (): void => {
  const { model } = compile([tight]);
  let parts: number = 0;
  let sites: number = 0;
  const pose = prepareLines(model.spans, model.parts, model.affordances)(
    (part: IAutoMovieModelPart): IAutoMovieModelPart => { parts++; return part; },
    (site: IAutoMovieModelPlace): IAutoMovieModelPlace => { sites++; return site; },
  );
  for (let i: number = 0; i < 2; ++i) assert.ok(nclose(pose.span(model.spans[0]!).length, 5.25, 1e-12));
  assert.equal(parts, 1);
  assert.equal(sites, 1);
  cylinder(pose.parts, "strap", 5.25, { x: 0, y: 1.375, z: 0 }, { x: 0, y: 1, z: 0 });
  assert.ok(vclose(axis(pose.affordances.find((s) => s.id === "hand")!.frame, "x"), { x: 0, y: 1, z: 0 }, 1e-12));
  assert.equal(parts, 1);
  assert.equal(sites, model.affordances.length);
});

test("a flat line keeps its width where its first end carries it, square to the line", (): void => {
  const record: IModelRecord = assembleTestModel({
    id: "rig", name: "rig", family: "case", dimensions: {}, stands: false,
    provenance: { bands: {}, models: {}, figures: {}, units: {} }, sites: [],
    // The arm's own X lies along the model's -Z, and it turns about Y.
    connections: [{ parent: { part: null, turn: { y: 90 } }, child: { part: "arm" } }],
    parts: [{ id: "arm", shape: { type: "box", width: 1, depth: 1, height: 1 }, density: 0 }],
    joints: [{ id: "turn", kind: "hinge", at: { part: null }, carries: ["arm"], travel: 90 }],
    physics: { mass: 1, material: "leather" }, materials: [], images: [], fragments: [],
    lines: ["part", "model"].map((axes): IAutoMovieModelLine => ({
      id: axes, from: { part: "arm", ...(axes === "model" && { axes }) }, to: { part: null, offset: { y: 4 } },
      // The width leans half along the line and is laid square to it.
      section: { width: 0.05, thickness: 0.002, across: { x: 1, y: 1, z: 0 } },
    })),
  });
  // Both straps weigh the same, a rectangle four metres long.
  assert.ok(nclose(record.model.masses.part!, 0.5, 1e-12) && nclose(record.model.masses.model!, 0.5, 1e-12));
  const reader: IAutoMovieModelReader = modelReader(record, { tables: ["pose"], sites: [] });
  for (const [turn, widths] of [
    [0, { part: { x: 0, y: 0, z: -1 }, model: { x: 1, y: 0, z: 0 } }],
    [90, { part: { x: -1, y: 0, z: 0 }, model: { x: 0, y: 0, z: -1 } }],
  ] as const) {
    const pose = reader.read({ type: "pose", state: { turn: [turn] } });
    assert.ok(pose.success);
    for (const id of ["part", "model"] as const) {
      const strap: IAutoMovieModelPart = pose.value.parts.find((part) => part.id === id)!;
      assert.deepEqual(strap.geometry, { type: "primitive", shape: { type: "box", width: 0.05, height: 4, depth: 0.002 } });
      assert.ok(vclose(axis(strap.transform!, "x"), widths[id], 1e-12));
      assert.ok(vclose(axis(strap.transform!, "y"), { x: 0, y: 1, z: 0 }, 1e-12));
    }
  }
  const flat = (across: IAutoMovieVector3, radius?: number): IAutoMovieModelLine => ({
    id: "strap", from: { part: null }, to: { part: "bit" }, ...(radius !== undefined && { radius }),
    section: { width: 0.05, thickness: 0.002, across },
  });
  for (const [line, reason] of [
    [flat({ x: 0, y: 2, z: 0 }), /width of line strap lies along the line/],
    [flat({ x: 1, y: 0, z: 0 }, 0.01), /needs a radius or a section/],
  ] as const) {
    const refused = modelAttempt("model.assembly", () => compile([line]));
    assert.ok(!refused.success);
    assert.match(refused.errors[0]!.reason, reason);
  }
});

test("the measured matter of a line reaches the compiled line and changes nothing that is drawn", (): void => {
  const matter: IAutoMovieModelLine.IMatter = { stretch: null, bend: 0.002, twist: 0, damping: 0.1, source: "test" };
  const [plain, measured] = [compile([rein]), compile([{ ...rein, matter }])];
  assert.deepEqual(plain.model.spans.map((line) => line.matter), [null]);
  assert.deepEqual(measured.model.spans, [{ ...plain.model.spans[0]!, matter }]);
  assert.deepEqual([measured.model.parts, measured.model.masses], [plain.model.parts, plain.model.masses]);
  assert.notEqual(modelKey(measured), modelKey(plain));
  for (const wrong of [{ stretch: 0 }, { bend: -1 }, { twist: -1 }, { damping: -1 }]) {
    const refused = modelAttempt("model.assembly", () => compile([{ ...rein, matter: { ...matter, ...wrong } }]));
    assert.ok(!refused.success);
    assert.deepEqual(refused.errors.map((error) => error.segments), [["lines", 0, "matter"]]);
  }
  // How closely its pieces follow the hanging curve is stated for a line that can hang.
  const hanging: IAutoMovieModelLine = { ...rein, matter, length: 5 };
  const [loose, close] = [compile([hanging]), compile([{ ...hanging, deviation: 0.001 }])];
  assert.deepEqual(close.model.spans, [{ ...loose.model.spans[0]!, deviation: 0.001 }]);
  assert.deepEqual([close.model.parts, close.model.masses], [loose.model.parts, loose.model.masses]);
  assert.notEqual(modelKey(close), modelKey(loose));
  for (const wrong of [{ ...hanging, deviation: 0 }, { ...hanging, matter: undefined, deviation: 0.001 }, { ...hanging, length: undefined, deviation: 0.001 }]) {
    const refused = modelAttempt("model.assembly", () => compile([wrong]));
    assert.ok(!refused.success);
    assert.match(refused.errors[0]!.reason, /deviation of line/);
  }
});

test("missing, negative and unrepresentable line inputs report their own source rows", (): void => {
  const failure = modelAttempt("model.assembly", () => compile([
    { ...rein, id: "missing", from: { part: null, contact: "absent" } },
    { ...rein, id: "negative", from: { ...rein.from, overhang: -1 } },
    { ...rein, id: "collapsed", from: { part: "bit", contact: "nock" } },
    { ...rein, id: "overflow", from: { ...rein.from, overhang: Number.MAX_VALUE },
      to: { part: "bit", contact: "nock", overhang: Number.MAX_VALUE } },
  ]));
  assert.ok(!failure.success);
  assert.deepEqual(failure.errors.map((error) => error.segments),
    [["lines", 0], ["lines", 1], ["lines", 2], ["lines", 3]]);
});

test("Iterate only connected runs of movable line contacts", async (): Promise<void> => {
  const { tautLine } = await import("./tautLine");
  const axis: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const pt = (x: number, y: number): { readonly type: "point"; readonly at: IAutoMovieVector3 } =>
    ({ type: "point", at: { x, y, z: 0 } });

  for (const loneCount of [8, 16]) {
    let loneReads: number = 0;
    let pairReads: number = 0;
    const makeCounted = (
      x: number,
      y: number,
      sideY: number,
      onRead: () => void,
    ) => ({
      type: "round" as const,
      at: { x, y, z: 0 },
      get radius(): number {
        onRead();
        return 0.5;
      },
      axis,
      side: { x: 0, y: sideY, z: 0 },
    });

    const stops: Parameters<typeof tautLine>[0][number][] = [pt(0, 0)];
    for (let i: number = 0; i < loneCount; ++i) {
      const base: number = i * 4;
      stops.push(makeCounted(base + 2, 0, 1, () => { ++loneReads; }));
      stops.push(pt(base + 4, 0));
    }
    const pairStart: number = loneCount * 4;
    // One coupled multi-body run at the tail that needs multiple iterations.
    stops.push(makeCounted(pairStart + 2, 0, 1, () => { ++pairReads; }));
    stops.push(makeCounted(pairStart + 4, 0, -1, () => { ++pairReads; }));
    stops.push(pt(pairStart + 6, 0));

    const result = tautLine(stops);
    // Each lone body is touched in round 0 only (exact closed form); only the coupled pair iterates.
    const singleBaseline = (() => {
      let c: number = 0;
      tautLine([pt(0, 0), makeCounted(2, 0, 1, () => { ++c; }), pt(4, 0)]);
      return c;
    })();
    assert.equal(
      loneReads,
      loneCount * singleBaseline,
      `loneCount=${loneCount}: lone bodies read radius ${loneReads} vs ${loneCount * singleBaseline}`,
    );
    assert.ok(pairReads > 2 * singleBaseline, `expected coupled pair to iterate, got ${pairReads}`);

    // Bit-identical length against independent single-run + pair-run sum.
    const loneLen: number = tautLine([
      pt(0, 0),
      { type: "round", at: { x: 2, y: 0, z: 0 }, radius: 0.5, axis, side: { x: 0, y: 1, z: 0 } },
      pt(4, 0),
    ]).length;
    const pairLen: number = tautLine([
      pt(0, 0),
      { type: "round", at: { x: 2, y: 0, z: 0 }, radius: 0.5, axis, side: { x: 0, y: 1, z: 0 } },
      { type: "round", at: { x: 4, y: 0, z: 0 }, radius: 0.5, axis, side: { x: 0, y: -1, z: 0 } },
      pt(6, 0),
    ]).length;
    assert.ok(nclose(result.length, loneCount * loneLen + pairLen, 1e-12));

    // Removing a separating point off the S-curve reunites two lone bodies into one shorter coupled pair.
    const separated = tautLine([
      pt(0, 0),
      { type: "round", at: { x: 2, y: 0, z: 0 }, radius: 0.5, axis, side: { x: 0, y: 1, z: 0 } },
      pt(3, 0.8),
      { type: "round", at: { x: 4, y: 0, z: 0 }, radius: 0.5, axis, side: { x: 0, y: -1, z: 0 } },
      pt(6, 0),
    ]);
    assert.ok(separated.length > pairLen, "removing fixed midpoint shortens the taut path");
  }
});
