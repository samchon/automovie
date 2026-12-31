import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IDatabase } from "./internal/records/IDatabase";
import { readArchive } from "./internal/records/readArchive";
import { writeArchive } from "./internal/records/writeArchive";
import { createSession } from "./internal/session/createSession";
import { productionServices } from "./internal/session/productionServices";
import { createStorage } from "./internal/test/createStorage";
import { TRIAL_ORIGIN } from "./internal/test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./internal/test/trial/TRIAL_SETTING";
import { atMoment } from "./internal/test/trial/atMoment";
import { momentAt } from "./internal/test/trial/momentAt";
import { AutoMovieCompilerMotionLoading } from "./services/AutoMovieCompilerMotionLoading";
import { AutoMovieCompilerMotionStoring } from "./services/AutoMovieCompilerMotionStoring";

type Material = "cord" | "sheet" | "garment" | "woven garment";

/** A ten-piece hanging cord, a four-by-four grid of cloth and a cut fabric panel. */
function material(kind: Material): IAutoMovieRig | IAutoMovieGarmentDeclaration {
  if (kind === "garment" || kind === "woven garment") return {
    type: "garment", id: "scarf", name: "Scarf", density: 0.3, spacing: 0.05,
    // Use the sheet properties of the dressing control on the same cut and mass.
    ...(kind === "woven garment" && {
      fabric: {
        id: "sheet", thickness: 0.001, warp: 800, weft: 400,
        shear: 50, bending: 0.0001, damping: 0.03, friction: 0,
      },
    }),
    pieces: [{
      id: "panel", grain: { x: 0, y: 1 },
      placement: { translation: { x: 0, y: 0, z: 0 }, turn: { y: 0 } },
      runs: [
        { id: "top", opening: "top", from: { x: 0.2, y: 0.1 }, allowance: 0 },
        { id: "left", opening: "left", from: { x: -0.2, y: 0.1 }, allowance: 0 },
        { id: "bottom", opening: "bottom", from: { x: -0.2, y: -0.1 }, allowance: 0 },
        { id: "right", opening: "right", from: { x: 0.2, y: -0.1 }, allowance: 0 },
      ],
    }],
    seams: [],
  };
  const rig: IAutoMovieRig = {
    type: "rig", id: kind, materials: [{ id: "linen" }],
    links: [{ id: "post", mass: null, solids: [] }],
  };
  if (kind === "cord") return {
    ...rig,
    loose: [{
      type: "cord", id: kind, material: "linen", closed: false, radius: 0.005,
      density: 0.2, stretch: null, bend: 0, twist: 0, damping: 0.5,
      rest: Float64Array.from({ length: 33 }, (_, i) => i % 3 === 1 ? -0.1 * Math.floor(i / 3) : 0),
      fixed: [{ link: "post", points: Uint32Array.of(0) }],
    }],
  };
  const rest: number[] = [];
  const triangles: number[] = [];
  for (let row = 0; row < 5; ++row)
    for (let column = 0; column < 5; ++column) {
      const point = rest.length / 3;
      rest.push(column / 4, 0, row / 4);
      if (row < 4 && column < 4)
        triangles.push(point, point + 1, point + 5, point + 1, point + 6, point + 5);
    }
  return {
    ...rig,
    loose: [{
      type: "sheet", id: kind, material: "linen", fixed: [], damping: 0,
      thickness: 0.001, density: 0.3, stretch: 100, shear: 40, bend: 0,
      rest: Float64Array.from(rest), triangles: Uint32Array.from(triangles),
    }],
  };
}

/**
 * Count each reachable block once. The end state can also name the last block's
 * memory. A view contributes its logical length, its backing store only once.
 * Decoded archive rows have independent arrays wherever the writer repeated data.
 */
function pointStorage(roots: Iterable<unknown>, database?: IDatabase) {
  const seen = new Set<object>();
  const positions = new Set<ArrayBufferLike>();
  const velocities = new Set<ArrayBufferLike>();
  const continuation = new Set<ArrayBufferLike>();
  let places = 0;
  let speeds = 0;
  let memoryViews = 0;
  let blocks = 0;
  let knots = 0;
  let pointKnots = 0;
  const points: number[] = [];
  const knotsPerBlock: number[] = [];
  function visit(value: unknown): void {
    if (!value || typeof value !== "object" || seen.has(value) ||
        ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return;
    seen.add(value);
    if (value instanceof Map || value instanceof Set) {
      if (value instanceof Map) for (const key of value.keys()) visit(key);
      for (const item of value.values()) visit(item);
      return;
    }
    if ("points" in value && typeof value.points === "number" && "step" in value &&
        "places" in value && value.places instanceof Float32Array &&
        "speeds" in value && value.speeds instanceof Float32Array) {
      const count = value.places.length / (3 * value.points);
      assert.ok(value.points > 0 && Number.isInteger(count) && count > 0);
      assert.equal(value.speeds.length, value.places.length);
      points.push(value.points);
      knotsPerBlock.push(count);
      ++blocks;
      knots += count;
      pointKnots += count * value.points;
      places += value.places.byteLength;
      speeds += value.speeds.byteLength;
      positions.add(value.places.buffer);
      velocities.add(value.speeds.buffer);
    }
    if ("memory" in value) {
      const memory = value.memory;
      const data = memory && typeof memory === "object" && "data" in memory ? memory.data : memory;
      if (data instanceof Float64Array) {
        memoryViews += data.byteLength;
        continuation.add(data.buffer);
      }
    }
    // Reading an opaque record's deferred properties would change the work being measured.
    for (const key of Object.keys(value)) {
      const field = Object.getOwnPropertyDescriptor(value, key);
      if (field && "value" in field) visit(field.value);
    }
  }
  for (const root of roots) visit(root);
  const bytes = (buffers: Set<ArrayBufferLike>): number => {
    let total = 0;
    for (const buffer of buffers) {
      if (database && buffer.byteLength)
        assert.equal(database.store.charges.get(buffer)?.bytes, buffer.byteLength);
      total += buffer.byteLength;
    }
    return total;
  };
  assert.ok(blocks > 0);
  assert.equal(places + speeds, pointKnots * 3 * 2 * Float32Array.BYTES_PER_ELEMENT);
  const tracks = new Set([...positions, ...velocities]);
  const backing = bytes(tracks);
  const memory = bytes(continuation);
  const combined = bytes(new Set([...tracks, ...continuation]));
  assert.ok(backing > 0 && memory > 0);
  return {
    blocks, points, knotsPerBlock, knots, pointKnots, places, speeds,
    placeBacking: bytes(positions), speedBacking: bytes(velocities), backing, memoryViews, memory, combined,
  };
}

/** All records in an isolated session for one staging, including intermediate answers and keys. */
function retained(database: IDatabase) {
  const { store } = database;
  const { retained: total, inputs } = database.memory();
  const records = new Set(store.records.values());
  for (const others of store.beside.values()) for (const record of others) records.add(record);
  const roots: unknown[] = [];
  for (const record of records) {
    for (const edge of record.edges) if (edge.type === "record") records.add(edge.record);
    for (const child of record.lent) records.add(child);
    roots.push(record.key.input, record.answer);
  }
  const data = pointStorage(roots, database);
  assert.equal(database.memory().retained, total);
  assert.ok(total > data.combined);
  return { ...data, records: records.size, total, inputs, share: data.backing / total };
}

function motionArchive(compilation: IAutoMovieStagingCompilation) {
  const identity = "point-storage";
  const written = AutoMovieCompilerMotionStoring.store({ compilation, identity });
  assert.ok(written.success);
  const loaded = AutoMovieCompilerMotionLoading.load({ bytes: written.value, identity });
  assert.ok(loaded.success);
  assert.deepEqual(loaded.value, compilation);
  const repeated = AutoMovieCompilerMotionStoring.store({ compilation: loaded.value, identity });
  assert.ok(repeated.success);
  assert.deepEqual(repeated.value, written.value);
  const data = pointStorage([loaded.value]);
  const total = written.value.byteLength;
  assert.ok(total > data.combined);
  return { ...data, total, share: (data.places + data.speeds) / total };
}

for (const kind of ["cord", "sheet", "garment", "woven garment"] as const)
  test(`accounts for simulated ${kind} tracks in staging records and both archive formats (#9526)`, async () => {
    const source = material(kind);
    const stage: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "fall", end: atMoment("end"),
      statements: [momentAt("begin", 0), momentAt("end", 0.125)],
      bodies: [{
        id: "body", fixed: true, simulates: [source.id],
        rig: { type: "reference", target: source.type, id: source.id },
        start: { in: { type: "world" }, place: TRIAL_ORIGIN },
      }],
    };
    const storage = createStorage();
    const request = { staging: stage.id };
    const open = (executions: string[]) => {
      const session = createSession({
        observe({ name, type }) {
          if (type === "execute") executions.push(name);
        },
        identity: () => ({
          productionDigest: kind, compilerDigest: "point-storage", runtime: "node", platform: "win32", architecture: "x64",
        }),
      }, productionServices);
      assert.ok(session.database.submit("", structuredClone([source, stage])).success);
      return session;
    };
    function ordinary() {
      const executions: string[] = [];
      const session = open(executions);
      try {
        const result = session.open("").staging.compile(request);
        assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
        assert.ok(executions.includes("stagingCompilation.loose"));
        return { compilation: result.value, retained: retained(session.database) };
      } finally {
        session.database.close();
      }
    }
    async function keep(expected: "rebuilt" | "restored") {
      const executions: string[] = [];
      const session = open(executions);
      try {
        const kept = await session.open("").staging.keep(request, storage);
        assert.ok(kept.success, kept.success ? "" : JSON.stringify(kept.errors));
        assert.equal(kept.value.type, expected);
        assert.equal(executions.includes("stagingCompilation.loose"), expected === "rebuilt");
        return { kept: kept.value, warnings: kept.warnings, retained: retained(session.database) };
      } finally {
        session.database.close();
      }
    }
    const live = ordinary();
    const built = await keep("rebuilt");
    // The simulation's end state and the last playback block name the same memory.
    assert.ok(built.retained.memoryViews > built.retained.memory);
    const { compilation, address, size } = built.kept;
    assert.deepEqual(compilation, live.compilation);
    const body = compilation.motion.bodies[0]!;
    const part = body.rig.rig.loose?.[0];
    assert.ok(part && part.type !== "joints");
    assert.equal(part.type, kind === "cord" ? "cord" : "sheet");
    const published = pointStorage([body.loose]);
    const pointCount = kind === "cord" ? 11 : kind === "sheet" ? 25 : part.rest.length / 3;
    assert.ok(published.points.every((count) => count === pointCount));
    assert.deepEqual(compilation.report.simulated, [
      { body: "body", part: source.id, interval: { start: 0, end: 0.125 } },
    ]);
    const motion = motionArchive(compilation);
    assert.equal(motion.places + motion.speeds, published.places + published.speeds);
    const stored = storage.objects.get(address);
    assert.ok(stored);
    assert.equal(stored.size, size);
    assert.equal(stored.bytes.byteLength, size);
    const rows = readArchive(stored.bytes, (reason) => assert.fail(reason));
    assert.deepEqual(writeArchive(rows), stored.bytes);
    const decoded = pointStorage(rows.map((row) => AutoMovieGeometryPlainContentOperations.decodePlainContent(row.answer)));
    assert.equal(decoded.places, published.places);
    assert.equal(decoded.speeds, published.speeds);
    const answers = rows.reduce((sum, row) => sum + row.answer.byteLength, 0);
    assert.ok(size > answers && answers > decoded.combined);
    const archived = { ...decoded, answers, total: size, share: (decoded.places + decoded.speeds) / size };
    const restored = await keep("restored");
    assert.equal(restored.kept.address, address);
    assert.equal(restored.kept.size, stored.bytes.byteLength);
    assert.deepEqual(storage.calls, ["read", "store", "read"]);
    assert.deepEqual(restored.kept.compilation, compilation);
    assert.deepEqual(restored.warnings, built.warnings);
    console.info("Staging storage #9526", JSON.stringify({
      kind, published, ordinary: live.retained, rebuilt: built.retained, reload: restored.retained, motion, archived,
    }));
  });
