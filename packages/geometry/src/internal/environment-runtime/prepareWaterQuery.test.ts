import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieErrorBase,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { createWaveLaw } from "../test/water/createWaveLaw";
import type { ICompiledWaterBody } from "./ICompiledWaterBody";
import { UnresolvedWaterDepth } from "./UnresolvedWaterDepth";
import { environmentFrame } from "./environmentFrame";
import type { prepareWaterWaves } from "./prepareWaterWaves";

const frame: IAutoMovieRigidTransform = environmentFrame({ x: 0, y: 0, z: 0 });
const medium = { scattering: 0.2, absorption: 0.3, anisotropy: 0.5 };
/** Two seas of 2 m that cross, with crests of 0.125 m together. */
const law = createWaveLaw([
  { direction: { x: 1, y: 0, z: 0 }, length: 2, amplitude: 0.0625, steepness: 0.25 },
  { direction: { x: 0, y: 0, z: 1 }, length: 2, amplitude: 0.0625, steepness: 0.25 },
]);
/** Prepare waters whose waves run by the analytic law, unless a case supplies another. */
const prepare = (props: Parameters<typeof AutoMovieGeometryEnvironment.prepareWaterQuery>[0]) =>
  AutoMovieGeometryEnvironment.prepareWaterQuery({ prepareWaves: law, ...props });

function pool(id: string, x: number): ICompiledWaterBody {
  return {
    id, path: ["parcel", id], frame,
    levelAnchor: { x, y: 1, z: 0 }, restLevel: 1, bedDepth: 2,
    regionSpaceId: null, unbounded: false, medium,
    bounds: { min: { x: x - 0.1, y: -1, z: -1 }, max: { x: x + 0.1, y: 1, z: 1 } },
    waves: {
      type: "gerstner", level: 0,
      waves: [{ direction: { x: 1, y: 0, z: 0 }, length: 2, amplitude: 0.2, steepness: 0, phase: 180 }],
    },
  };
}

function route(xs: readonly [number, number, ...number[]], y: number = 0): IAutoMovieEnvironmentRouteGraph.ILink {
  const point = (x: number) => ({ x, y, z: 0 });
  return {
    connectorId: "way", length: 4, from: "a", to: "b", fixtureId: null,
    sections: [{
      kind: "level", width: 1, height: null, availableStart: null,
      surfaceId: null, spaceId: "parcel",
      points: [point(xs[0]), point(xs[1]), ...xs.slice(2).map(point)],
    }],
  };
}

it("selects literal and nested water paths independently of declaration order", () => {
  const pools = [
    { ...pool("literal", 0), waves: undefined, path: ["bay/pool"] as const },
    { ...pool("nested", 2), waves: undefined, path: ["bay", "pool"] as const },
    { ...pool("percent", 4), waves: undefined, path: ["bay%2Fpool"] as const },
  ];
  for (const waters of [pools, [...pools].reverse()]) {
    const query = prepare({
      waters,
      levelOverrides: new Map([["bay%2Fpool", () => 3], ["bay/pool", () => 2]]),
    });
    assert.deepEqual(query.faults, []);
    for (const [x, path, id, level] of [
      [0, "bay%2Fpool", "literal", 3], [2, "bay/pool", "nested", 2], [4, "bay%252Fpool", "percent", 1],
    ] as const) {
      const hit = query.surfaceAt(x, 0, 0, { waterId: path });
      assert.ok(hit);
      assert.equal(hit.waterId, id);
      assert.equal(hit.level, level);
      assert.deepEqual(query.surfaceAt(x, 0, 0, { waterId: id }), hit);
      assert.equal(query.localWetLineY(path, x, 0, frame), level);
    }
  }
});

it("matches connected rooms by literal segments for both water bounds and level findings", () => {
  const room = (spaceId: string, path: readonly [string, ...string[]], x: number) => ({
    spaceId, path, inside: null, declarationIndex: x, frame, faces: [], openSides: [], enclosed: true,
    bounds: { min: { x, y: 0, z: 0 }, max: { x: x + 1, y: 3, z: 1 } },
    volumeCubicMeters: 3, surfaceSquareMeters: 14,
    planOuter: [{ x, y: 0 }, { x: x + 1, y: 0 }, { x: x + 1, y: 1 }, { x, y: 1 }],
    yRange: [0, 3] as const,
  });
  const rooms = [room("west", ["bay/room"], 0), room("east", ["bay", "room"], 2)];
  for (const regions of [rooms, [...rooms].reverse()]) {
    const query = prepare({
      regions,
      waters: [
        { ...pool("outside", 0), waves: undefined, regionSpaceId: "bay%2Froom" },
        { ...pool("inside", 2), waves: undefined, regionSpaceId: "bay/room", restLevel: 2 },
      ],
      openPortals: [{ fromSpaceId: "west", toSpaceId: "east" }],
    });
    assert.deepEqual(query.faults.map(({ segments, measured }) => [segments, measured]), [
      [["waters", "outside"], 1],
    ]);
    assert.match(query.faults[0]!.message, /"west".*"east"/);
    assert.equal(query.surfaceAt(0.5, 0.5)?.waterId, "outside");
    assert.equal(query.surfaceAt(2.5, 0.5)?.waterId, "inside");
    assert.equal(query.surfaceAt(1.5, 0.5), null);
  }
});

it("reserves a declared water ID before matching another pool by path", () => {
  const owned = { ...pool("bay/pool", 0), waves: undefined, path: ["other"] as const };
  const alias = { ...pool("alias", 2), waves: undefined, path: ["bay", "pool"] as const };
  for (const waters of [[owned, alias], [alias, owned]]) {
    const query = prepare({ waters, levelOverrides: new Map([["bay/pool", () => 4]]) });
    assert.deepEqual(query.faults, []);
    assert.equal(query.surfaceAt(0, 0, 0, { waterId: owned.id })?.level, 4);
    assert.equal(query.surfaceAt(2, 0, 0, { waterId: alias.id })?.level, 1);
    assert.equal(query.localWetLineY("other", 0, 0, frame), 4);
    assert.equal(query.localWetLineY("alias", 2, 0, frame), 1);
  }
});

it("prunes disjoint pools before level reads and preserves prepared declaration order", () => {
  for (const n of [16, 32]) {
    let builds: number = 0;
    let samples: number = 0;
    const waters = Array.from({ length: n }, (_, i) => pool(String(i), i * 2));
    const levelOverrides = new Map(waters.map((w) => [w.id, () => { ++samples; return 1; }]));
    const query = prepare({ waters, levelOverrides, onWavesPrepared: () => { ++builds; } });
    assert.equal(query.surfaceAt(-2, 0), null);
    assert.deepEqual([builds, query.wavesPreparedCount], [0, 0]);
    const x: number = 2 * (n - 1);
    for (const second of [1, 0, 0.5, 1]) {
      samples = 0;
      assert.equal(query.surfaceAt(-2, 0, second), null);
      assert.equal(query.mediumAt({ x: -2, y: 0, z: 0 }, second), null);
      assert.equal(samples, 0);
      const hit = query.surfaceAt(x, 0, second);
      assert.equal(hit?.waterId, String(n - 1));
      assert.equal(query.mediumAt({ x, y: 0, z: 0 }, second), medium);
      assert.equal(samples, 2);
      assert.deepEqual(hit, query.surfaceAt(x, 0, second, { waterId: "parcel/" + (n - 1) }));
      // Only the pool that was read has asked for its waves.
      assert.deepEqual([builds, query.wavesPreparedCount], [1, 1]);
    }
    assert.deepEqual(query.faults, []);
    // The same outlines with deliberately loose bounds make every pool a candidate.
    let visits: number = 0;
    const counted = waters.map((w) => {
      const { min, max } = w.bounds;
      return {
        ...w,
        outline: [
          { x: min.x, y: min.z }, { x: max.x, y: min.z },
          { x: max.x, y: max.z }, { x: min.x, y: max.z },
        ],
        get medium() { ++visits; return medium; },
      };
    });
    const tight = prepare({ waters: counted });
    const loose = prepare({ waters: counted.map((w) => ({
      ...w, bounds: { min: waters[0]!.bounds.min, max: waters.at(-1)!.bounds.max },
      get medium() { ++visits; return medium; },
    })) });
    visits = 0;
    assert.equal(tight.mediumAt({ x, y: 0, z: 0 }), medium);
    assert.equal(visits, 1);
    visits = 0;
    assert.equal(loose.mediumAt({ x, y: 0, z: 0 }), medium);
    assert.equal(visits, n);
    const sea = { ...pool("sea", 0), unbounded: true };
    assert.equal(prepare({ waters: [sea, ...waters] }).surfaceAt(0, 0)?.waterId, "sea");
    assert.equal(prepare({ waters: [...waters, sea] }).surfaceAt(0, 0)?.waterId, "0");
    assert.equal(prepare({ waters: [...waters, sea] }).surfaceAt(-2, 0)?.waterId, "sea");
  }
});

it("skips the outlines of stacked still pools outside the support interval", () => {
  for (const n of [16, 32]) {
    let reads = 0;
    const waters = Array.from({ length: n }, (_, i) => {
      const restLevel = i * 3 + 1;
      return {
        ...pool(String(i), 1), restLevel, bedDepth: 1, waves: undefined,
        bounds: { min: { x: 0, y: restLevel - 1, z: -1 }, max: { x: 2, y: restLevel, z: 1 } },
        outline: [[0, -1], [2, -1], [2, 1], [0, 1]].map(([x, y]) => ({
          get x() { ++reads; return x!; }, y: y!,
        })),
      };
    });
    const next = route([0, 2], 3 * (n - 1));
    const query = prepare({ waters });
    reads = 0;
    assert.equal(query.fluidDepth(next.sections[0]!, next), 1);
    assert.equal(reads, 4);
    const raised = prepare({ waters, levelOverrides: new Map(waters.map((w) => [
      w.id, () => w.restLevel + 3 * (n - 1 - Number(w.id)),
    ])) });
    reads = 0;
    assert.equal(raised.fluidDepth(next.sections[0]!, next), 1);
    assert.equal(reads, 4 * n);
  }
});

it("checks the complete wet interval for a wading route", () => {
  const water: ICompiledWaterBody = {
    ...pool("strip", 1), restLevel: 1.1, waves: undefined,
    bounds: { min: { x: 0, y: -1, z: -1 }, max: { x: 4, y: 1.1, z: 1 } },
    outline: [{ x: 0.9, y: -1 }, { x: 1.1, y: -1 }, { x: 1.1, y: 1 }, { x: 0.9, y: 1 }],
  };
  const query = prepare({ waters: [water], covers: [{
    id: "roof", bounds: { min: { x: 0, y: 5, z: -1 }, max: { x: 4, y: 6, z: 1 } },
  }] });
  const swell = prepare({ waters: [{ ...pool("waves", 1), unbounded: true, restLevel: 0.7 }] });
  for (const xs of [[0, 4], [4, 0], [0, 1, 4]] as const) {
    const link = route(xs);
    assert.equal(query.fluidDepth(link.sections[0]!, link), 1.1);
    assert.equal(swell.fluidDepth(link.sections[0]!, link), 0.9);
    const deck = route(xs, 1.1);
    assert.equal(query.fluidDepth(deck.sections[0]!, deck), null);
  }
  assert.ok([0, 2, 4].every((x) => query.surfaceAt(x, 0) === null));
  assert.ok([0, 2, 4].every((x) => swell.surfaceAt(x, 0)!.level < 0.8));
  const layered = prepare({ waters: [{
    ...pool("layered", 0), unbounded: true, waves: {
      type: "gerstner", level: 0, waves: [
        { direction: { x: 1, y: 0, z: 0 }, length: 2, amplitude: 0.2, steepness: 0, phase: 180 },
        { direction: { x: 1, y: 0, z: 0 }, length: 1, amplitude: 0.1, steepness: 0, phase: 0 },
      ],
    },
  }] });
  const path = route([0, 4]);
  // Both crests meet at x = 1. Rounded phases leave an interval about their exact sum.
  assert.throws(() => layered.fluidDepth(path.sections[0]!, path), (error) =>
    error instanceof UnresolvedWaterDepth && error.lower <= 1.3 && error.upper === 1.3 && error.upper - error.lower < 1e-12);
  // So late that no phase is known, some crest of the long wave still stands on the way.
  assert.throws(() => layered.fluidDepth(path.sections[0]!, path, 1e15), (error) =>
    error instanceof UnresolvedWaterDepth && error.lower <= 1.1 && error.upper === 1.3);
  const dry = route([0, 4], 1.3);
  for (const second of [0, 1e15]) assert.equal(layered.fluidDepth(dry.sections[0]!, dry, second), null);
  const graph = {
    portals: ["a", "b"].map((id) => ({ id, spaceId: id, frame, width: 1, height: null, kind: "path" as const })),
    links: [route([0, 4])],
  };
  const around: IAutoMovieEnvironmentRouteGraph.ILink = {
    ...path, connectorId: "dry", length: 8, sections: [{
      ...path.sections[0]!, points: [
        { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 2 },
        { x: 4, y: 0, z: 2 }, { x: 4, y: 0, z: 0 },
      ],
    }],
  };
  for (const maxWaterDepth of [undefined, 0, 0.8, 1.1]) {
    const request = {
      graph, from: "a", to: "b", fluidDepth: query.fluidDepth,
      body: {
        shapes: [{ kind: "sphere" as const, id: "ball", material: "wood", transform: frame, radius: 0.25 }],
        contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] }, slope: 0, step: 0, gap: 0,
        ...(maxWaterDepth === undefined ? {} : { maxWaterDepth }),
      },
    };
    const result = AutoMovieGeometryEnvironment.planLinkRoute(request);
    for (const crossing of [path, route([0, 1, 4])]) {
      const alternate = AutoMovieGeometryEnvironment.planLinkRoute({
        ...request, graph: { portals: graph.portals, links: [crossing, around] },
      });
      assert.equal(alternate.success, true);
      assert.equal(alternate.value.length, maxWaterDepth === 1.1 ? 4 : 8);
      assert.equal(alternate.value.pieces[0]!.connectorId, maxWaterDepth === 1.1 ? "way" : "dry");
    }
    assert.equal(result.success, maxWaterDepth === 1.1);
    if (!result.success)
      assert.deepEqual(result.errors.map((e) => [e.kind, e.measured, e.bound]), [["depth", 1.1, maxWaterDepth ?? 0]]);
  }
});

it("prepares the displaced wave envelope once across support reads", () => {
  for (const n of [8, 16]) {
    let laws = 0;
    let spectra = 0;
    const counted: prepareWaterWaves.Law = (source) => {
      ++laws;
      const prepared = law(source);
      if (!prepared.success) return prepared;
      const { height, spectrum } = prepared.value;
      return { ...prepared, value: { height, spectrum: () => { ++spectra; return spectrum(); } } };
    };
    const waves = Array.from({ length: n }, (_, i) => ({
      direction: { x: 1, y: 0, z: 0 }, length: 2 + i, steepness: 0.5 / n, amplitude: 0.125 / n,
    }));
    const water = { ...pool("basin", 1), waves: { type: "gerstner" as const, level: 0, waves } };
    const query = prepare({ waters: [water], prepareWaves: counted });
    assert.deepEqual([laws, spectra], [0, 0]);
    const deck = route([0, 1, 4], 1.125);
    for (const second of [0, 1, 0]) {
      assert.equal(query.fluidDepth(deck.sections[0]!, deck, second), null);
      assert.deepEqual([laws, spectra, query.wavesPreparedCount], [1, 1, 1]);
    }
    const again = prepare({ waters: [water], prepareWaves: counted });
    assert.equal(again.fluidDepth(deck.sections[0]!, deck), null);
    assert.deepEqual([laws, spectra], [2, 2]);
  }
});

it("asks the law once for repeated members and never for water that nobody reads", () => {
  const { waves } = pool("shared", 0);
  const asked: unknown[] = [];
  const announced: string[] = [];
  const query = prepare({
    waters: [{ ...pool("first", 0), waves }, { ...pool("second", 2), waves }, pool("unread", 4)],
    prepareWaves: (source) => { asked.push(source); return law(source); },
    onWavesPrepared: (id) => { announced.push(id); },
  });
  assert.equal(asked.length, 0);
  // Both members lie a whole number of waves from the trough at the origin.
  for (const x of [0, 2, 0]) assert.equal(query.surfaceAt(x, 0)?.level, 0.8);
  assert.equal(asked.length, 1);
  assert.equal(asked[0], waves);
  assert.deepEqual(announced, ["first"]);
  assert.equal(query.wavesPreparedCount, 1);
});

it("tells every way the findings of its own waves and leaves refused waves at rest", () => {
  const limited: IAutoMovieErrorBase = {
    domain: "test", kind: "choppiness", severity: "warning", path: "$input.waves", value: 1,
    expected: "Waves that do not fold.", reason: "The waves were made less steep.", fix: "State less steep waves.",
  };
  const windless = {
    type: "sea", level: 1, wind: { x: 0, y: 0, z: 0 }, shortest: 1, count: 8, choppiness: 0.5, seed: "bay",
  } as const;
  const rough = pool("rough", 1);
  const waters = [rough, { ...pool("refused", 3), waves: windless }, { ...pool("remote", 9), waves: { ...windless } }];
  const query = prepare({ waters, prepareWaves: (source) =>
    source === rough.waves ? { ...law(source), warnings: [limited] } : law(source) });
  const link = route([0, 4]);
  for (const second of [0, 1, 0]) {
    const told: [readonly (string | number)[], string][] = [];
    assert.throws(() => query.fluidDepth(link.sections[0]!, link, second, ({ segments, message }) => {
      told.push([segments, message]);
    }), (error) => error instanceof UnresolvedWaterDepth && error.upper === Infinity);
    assert.deepEqual(told, [
      [["parcel", "rough", "waves"], limited.reason],
      [["parcel", "refused", "waves"], "These waves have no surface."],
    ]);
    assert.equal(query.faults.length, 2);
  }
  // Waves that are not known do not raise the water by their level either.
  assert.equal(query.surfaceAt(3, 0)?.level, 1);
  const lawless = AutoMovieGeometryEnvironment.prepareWaterQuery({ waters });
  assert.equal(lawless.surfaceAt(3, 0)?.level, 1);
  assert.equal(lawless.surfaceAt(1, 0)?.level, 1);
  assert.deepEqual(lawless.faults.map(({ segments }) => segments), [
    ["parcel", "refused", "waves"], ["parcel", "rough", "waves"],
  ]);
  for (const { message } of lawless.faults) assert.match(message, /No wave law was supplied/);
});

it("refuses points where the level of the water rounds its waves away", () => {
  const amplitude = 2 ** -21;
  const direction = { x: 1, y: 0, z: 0 };
  // Binary64 steps by 2^-19 from 2^33 on, so that level cannot hold a crest of 2^-21 m.
  for (const restLevel of [1, 2 ** 33, 1]) {
    const query = prepare({ waters: [{
      ...pool("ripple", 0), restLevel,
      waves: { type: "gerstner", level: 0, waves: [{ direction, length: 2, amplitude, steepness: 0 }] },
    }] });
    const camera = { x: 0, y: restLevel, z: 0 };
    if (restLevel === 1) {
      assert.equal(query.surfaceAt(0, 0)?.level, 1 + amplitude);
      assert.equal(query.mediumAt(camera), medium);
    } else {
      assert.throws(() => query.surfaceAt(0, 0), /rounds away the height/);
      assert.throws(() => query.mediumAt(camera), /rounds away the height/);
    }
  }
});

it("keeps unknown wave depth on the crossing without masking a known breach", () => {
  const direction = { x: 1, y: 0, z: 0 };
  const portals = ["a", "b"].map((id) => ({
    id, spaceId: id, frame, width: 1, height: null, kind: "path" as const,
  }));
  const known = { ...pool("known", 3), waves: undefined, restLevel: 1.5 };
  for (const waves of [
    { type: "sea", level: 0, wind: { x: 6, y: 0, z: 0 }, shortest: 1, count: 8, choppiness: 0.5, seed: "bay" },
    { type: "gerstner", level: 0, waves: [{ direction, length: 2, amplitude: 0.125, steepness: 0.5 }] },
  ] as const) {
    const water = { ...pool("unknown", 1), waves };
    const invalid = { ...water, waves: waves.type === "sea"
      ? { ...waves, wind: { x: 0, y: 0, z: 0 } }
      : { ...waves, waves: [{ ...waves.waves[0], steepness: 1 }] } };
    const unresolved = prepare({ waters: [invalid] });
    const lawless = AutoMovieGeometryEnvironment.prepareWaterQuery({ waters: [water] });
    // Waves tell nothing until their water is read.
    assert.deepEqual([unresolved, lawless].map(({ faults }) => faults.length), [0, 0]);
    const query = prepare({ waters: [water] });
    for (const outside of [route([2, 4]), route([0, 4], -2)])
      assert.equal(query.fluidDepth(outside.sections[0]!, outside), null);
    for (const xs of [[0, 4], [4, 0], [0, 1, 4]] as const) {
      const link = route(xs);
      const ask = (fluidDepth: typeof query.fluidDepth, maxWaterDepth: number) =>
        AutoMovieGeometryEnvironment.planLinkRoute({
          graph: { portals, links: [link] }, from: "a", to: "b", fluidDepth,
          body: {
            shapes: [], contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] },
            slope: 0, step: 0, gap: 0, maxWaterDepth,
          },
        });
      const limit = waves.type === "sea" ? 1.25 : 1;
      assert.equal(ask(query.fluidDepth, limit).success, true);
      for (const { fluidDepth, faults } of [unresolved, lawless]) {
        const pending = ask(fluidDepth, limit);
        assert.equal(pending.success, false);
        assert.deepEqual(pending.errors.map((e) => [e.kind, e.measured, e.bound]), [["depth", null, limit]]);
        assert.deepEqual(faults.map(({ segments }) => segments), [["parcel", "unknown", "waves"]]);
      }
      if (waves.type === "gerstner") {
        const deck = route(xs, 1.125);
        assert.equal(query.fluidDepth(deck.sections[0]!, deck), null);
        assert.equal(ask(query.fluidDepth, 1.125).success, true);
        const trough = ask(query.fluidDepth, 0.75);
        assert.equal(trough.success, false);
        assert.equal(trough.errors[0]!.kind, "depth");
        assert.equal(trough.errors[0]!.bound, 0.75);
        assert.ok(trough.errors[0]!.measured! >= 0.875);
        assert.match(trough.errors[0]!.reason, /at least/);
        const shifted = prepare({ waters: [{ ...water, waves: { ...waves, level: 0.5 } }] });
        const raised = ask(shifted.fluidDepth, 1.125);
        assert.equal(raised.success, false);
        assert.ok(raised.errors[0]!.measured! >= 1.375);
      }
      for (const waters of [[water, known], [known, water], [invalid, known], [known, invalid]]) {
        const both = prepare({ waters });
        const blocked = ask(both.fluidDepth, 1.25);
        assert.equal(blocked.success, false);
        assert.deepEqual(blocked.errors.map((e) => [e.kind, e.measured, e.bound]), [["depth", 1.5, 1.25]]);
        const equal = ask(both.fluidDepth, 1.5);
        assert.equal(equal.success, !waters.some((item) => item === invalid));
        if (!equal.success) assert.equal(equal.errors[0]!.measured, null);
      }
    }
  }
});

it("keeps the occurrence frame for a turned nonsquare pool and its flow", () => {
  const root = {
    ...pool("yard/water/lake", 0), path: ["yard", "water", "lake"] as const, waves: undefined,
    flow: { x: 1, y: 0, z: 2 },
    outline: [{ x: 0.5, y: -0.5 }, { x: 3.5, y: -0.5 }, { x: 3.5, y: 0.5 }, { x: 0.5, y: 0.5 }],
    bounds: { min: { x: 0.5, y: -1, z: -0.5 }, max: { x: 3.5, y: 1, z: 0.5 } },
  };
  for (const origin of [8, 12, 8]) {
    const child = {
      ...root, id: "yard/child/water/lake", path: ["yard", "child", "water", "lake"] as const,
      frame: { position: { x: origin, y: 0, z: 0 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
      levelAnchor: { x: origin, y: 1, z: 0 },
      bounds: { min: { x: origin - 3.5, y: -1, z: -0.5 }, max: { x: origin - 0.5, y: 1, z: 0.5 } },
    };
    const query = prepare({ waters: [child, root] });
    const x = origin - 2;
    assert.deepEqual(query.surfaceAt(2, 0)?.flow, root.flow);
    assert.deepEqual(query.surfaceAt(x, 0)?.flow, { x: -1, y: 0, z: -2 });
    assert.equal(query.surfaceAt(x, 0, 0, { waterId: root.id }), null);
    assert.equal(query.surfaceAt(x, 1), null);
    assert.equal(query.mediumAt({ x, y: 0, z: 0 }), medium);
    assert.equal(query.mediumAt({ x, y: -2, z: 0 }), null);
    const bridge = route([5, 7]);
    assert.equal(query.fluidDepth(bridge.sections[0]!, bridge), origin === 8 ? 1 : null);
  }
});

it("keeps a water island dry in point, camera and crossing queries", () => {
  const box = (half: number) => [
    { x: -half, y: -half }, { x: half, y: -half },
    { x: half, y: half }, { x: -half, y: half },
  ];
  const basin = {
    ...pool("island", 0), waves: undefined, outline: box(3),
    bounds: { min: { x: -3, y: -1, z: -3 }, max: { x: 3, y: 1, z: 3 } },
  };
  for (const hasIsland of [true, false, true]) {
    const water = { ...basin, ...(hasIsland && { holes: [box(1).reverse()] }) };
    const query = prepare({ waters: [water] });
    assert.equal(query.surfaceAt(0, 0)?.level ?? null, hasIsland ? null : 1);
    assert.equal(query.mediumAt({ x: 0, y: 0, z: 0 }), hasIsland ? null : medium);
    for (const xs of [[-0.5, 0.5], [0.5, -0.5], [-0.5, 0, 0.5]] as const) {
      const path = route(xs);
      assert.equal(query.fluidDepth(path.sections[0]!, path), hasIsland ? null : 1);
    }
    for (const x of [1, 2]) {
      const path = route([-x, x]);
      assert.equal(query.fluidDepth(path.sections[0]!, path), 1);
      assert.equal(query.surfaceAt(x, 0)?.level, 1);
    }
  }
});

it("uses the fixed bed across scoped level edits and camera reads", () => {
  const basin = { ...pool("ship/basin", 0), waves: undefined };
  const remote = { ...pool("other/basin", 4), waves: undefined };
  const query = prepare({
    waters: [remote, basin],
    levelOverrides: new Map([[basin.id, (second) => [1, 0.5, -2, 1][second]!]]),
  });
  const floor = route([-1, 1], -1);
  for (const [time, depth] of [[0, 2], [1, 1.5], [2, 0], [3, 2]] as const) {
    assert.equal(query.surfaceAt(0, 0, time, { waterId: basin.id })?.depth, depth);
    assert.equal(query.surfaceAt(4, 0, time, { waterId: remote.id })?.depth, 2);
    assert.equal(query.fluidDepth(floor.sections[0]!, floor, time), depth || null);
    assert.equal(query.mediumAt({ x: 0, y: 0, z: 0 }, time), depth ? medium : null);
    assert.equal(query.mediumAt({ x: 0, y: -2, z: 0 }, time), null);
  }
  // The bed is just above -1. Rounding the subtraction first loses that difference.
  const almost = prepare({ waters: [{ ...basin, restLevel: Number.EPSILON / 8, bedDepth: 1 }] });
  assert.equal(almost.fluidDepth(floor.sections[0]!, floor), null);
  assert.equal(almost.mediumAt({ x: 0, y: -1, z: 0 }), null);
  assert.equal(almost.mediumAt({ x: 0, y: -1 + Number.EPSILON / 2, z: 0 }), medium);
});

it("keeps the fixed bed, high covers and gravity-horizontal plane independent of crests", () => {
  const water = pool("basin", 0);
  const query = prepare({ waters: [water] });
  assert.equal(query.mediumAt({ x: 0, y: -2, z: 0 }), null);
  assert.equal(query.mediumAt({ x: 0, y: 0, z: 0 }), medium);
  assert.equal(query.localWetLineY("basin", 0, 0, frame), 1);
  assert.equal(query.surfaceAt(0, 0)?.level, 0.8);
  const shifted = prepare({ waters: [{ ...water, waves: { ...water.waves!, level: 1 } }] });
  assert.equal(shifted.surfaceAt(0, 0)?.level, 1.8);
  assert.equal(shifted.localWetLineY("basin", 0, 0, frame), 2);
  assert.equal(shifted.mediumAt({ x: 0, y: 1, z: 0 }), medium);
  assert.equal(query.mediumAt({ x: 0, y: 1, z: 0 }), null);
  const raised = prepare({
    waters: [water], levelOverrides: new Map([["basin", () => 2_000_000]]),
    covers: [{ id: "lid", bounds: {
      min: { x: -1, y: 2_000_001, z: -1 }, max: { x: 1, y: 2_000_002, z: 1 },
    } }],
  });
  assert.equal(raised.surfaceAt(0, 0)?.covered, true);
  assert.equal(raised.localWetLineY("basin", 0, 0, frame), 2_000_000);
  assert.equal(query.surfaceAt(0, 0)?.covered, false);
  assert.deepEqual(query.surfaceAt(0, 0), prepare({ waters: [water] }).surfaceAt(0, 0));
});

it("distinguishes a simultaneous sub-ulp crest from exact phase cancellation", () => {
  const mode = { direction: { x: 1, y: 0, z: 0 }, length: 2 * Math.PI, amplitude: 0.125, steepness: 0, phase: 0 };
  const query = (other: typeof mode) => prepare({
    waters: [{
      ...pool("swell", 0), unbounded: true,
      waves: { type: "gerstner", level: 0, waves: [mode, other] },
    }],
  });
  const small = query({ ...mode, length: Math.PI, amplitude: Number.EPSILON / 8 });
  const equal = query({ ...mode, length: Math.PI });
  const opposed = query({ ...mode, phase: 180 });
  const still = prepare({ waters: [{ ...pool("still", 0), unbounded: true, waves: undefined }] });
  const portals = ["a", "b"].map((id) => ({
    id, spaceId: id, frame, width: 1, height: null, kind: "path" as const,
  }));
  for (const xs of [[0, 1], [1, 0], [0, 0.5, 1]] as const) {
    const link = route(xs);
    assert.equal(small.fluidDepth(link.sections[0]!, link), 1.125 + Number.EPSILON);
    assert.equal(equal.fluidDepth(link.sections[0]!, link), 1.25);
    const below = route(xs, -Number.EPSILON / 8);
    assert.equal(still.fluidDepth(below.sections[0]!, below), 1 + Number.EPSILON);
    const opposite = route(xs.map((x) => x + 1) as [number, number, ...number[]]);
    assert.equal(opposed.fluidDepth(opposite.sections[0]!, opposite), 1);
    for (const maxWaterDepth of [1.125, 1.125 + Number.EPSILON]) {
      const result = AutoMovieGeometryEnvironment.planLinkRoute({
        graph: { portals, links: [link] }, from: "a", to: "b",
        fluidDepth: (section, edge) => small.fluidDepth(section, edge),
        body: {
          shapes: [], contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] },
          slope: 0, step: 0, gap: 0, maxWaterDepth,
        },
      });
      assert.equal(result.success, maxWaterDepth > 1.125);
    }
  }
});

it("retains closed tangent events, sloped exits and sub-ulp stationary excesses through splits", () => {
  const poolAtCorner = prepare({ waters: [{
    ...pool("corner", 0), waves: undefined, bedDepth: 3,
    bounds: { min: { x: 0, y: -2, z: -1 }, max: { x: 1, y: 1, z: 0 } },
    outline: [{ x: 0, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 0 }],
  }] });
  const crest = prepare({ waters: [{
    ...pool("crest", 0), unbounded: true,
    waves: { type: "gerstner", level: 0, waves: [
      { direction: { x: 1, y: 0, z: 0 }, length: 2 * Math.PI, amplitude: 1, steepness: 0, phase: 0 },
    ] },
  }] });
  const portals = ["a", "b"].map((id) => ({
    id, spaceId: id, frame, width: 1, height: null, kind: "path" as const,
  }));
  function check(
    query: ReturnType<typeof prepare>,
    xs: readonly [number, number, number],
    point: (x: number) => IAutoMovieVector3,
    depth: number,
    below: number,
  ): void {
    const template = route([0, 1]);
    for (const [first, last] of [[xs[0], xs[2]], [xs[2], xs[0]]] as const) {
      for (const split of [false, true]) {
        const points: IAutoMovieEnvironmentRouteGraph.ISection["points"] = split
          ? [point(first), point(xs[1]), point(last)] : [point(first), point(last)];
        const section: IAutoMovieEnvironmentRouteGraph.ISection = {
          ...template.sections[0]!, points, kind: points[0].y === points[1].y ? "level" : "grade",
        };
        const link = { ...template, sections: [section] };
        assert.equal(query.fluidDepth(section, link), depth);
        for (const maxWaterDepth of [below, depth]) {
          const result = AutoMovieGeometryEnvironment.planLinkRoute({
            from: "a", to: "b", graph: { portals, links: [link] }, fluidDepth: query.fluidDepth,
            body: {
              shapes: [], contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] },
              slope: 1, step: 0, gap: 0, maxWaterDepth,
            },
          });
          assert.equal(result.success, maxWaterDepth === depth);
          if (!result.success)
            assert.deepEqual(result.errors.map((e) => [e.kind, e.measured, e.bound]), [["depth", depth, below]]);
        }
      }
    }
  }
  // The unsplit route meets the corner at t=1/49 and exits at t=2/49.
  check(poolAtCorner, [-1, 0, 48], (x) => ({ x, y: 0, z: x }), 1, 1 - Number.EPSILON / 2);
  check(poolAtCorner, [-1, 1, 48], (x) => ({ x, y: -x, z: -0.5 }), 2, 2 - Number.EPSILON);
  const d = 1 / 268435456;
  const cap = 2 - d / 2;
  // At x=-d the excess is at least d²/2, strictly positive but below one ulp.
  check(crest, [-0.5, 0, 0.5], (x) => ({ x, y: (x + 0.5) * d, z: 0 }), cap + Number.EPSILON, cap);
});

it("applies closed region slabs and hole boundaries to routes, surfaces and media", () => {
  const bounds = { min: { x: -2, y: 0, z: -2 }, max: { x: 2, y: 1, z: 2 } };
  const ring = (r: number) => [
    { x: -r, y: -r }, { x: r, y: -r }, { x: r, y: r }, { x: -r, y: r },
  ];
  const query = prepare({
    waters: [{ ...pool("basin", 0), waves: undefined, regionSpaceId: "room", bounds }],
    regions: [{
      spaceId: "room", path: ["room"], inside: null, declarationIndex: 0, bounds, frame,
      faces: [], openSides: [], enclosed: true, volumeCubicMeters: 12, surfaceSquareMeters: 48,
      planOuter: ring(2), planHoles: [ring(1)], yRange: [0, 1],
    }],
  });
  for (const [x, y, wet] of [
    [1, 0, true], [1, -Number.EPSILON, false], [1 - Number.EPSILON / 2, 0, false], [2, 0, true],
  ] as const) {
    const link = route([x, x], y);
    assert.equal(query.fluidDepth(link.sections[0]!, link), wet ? 1 : null);
    assert.equal(query.mediumAt({ x, y, z: 0 }), wet ? medium : null);
  }
  assert.equal(query.surfaceAt(1, 0)?.level, 1);
  assert.equal(query.surfaceAt(0, 0), null);
});
