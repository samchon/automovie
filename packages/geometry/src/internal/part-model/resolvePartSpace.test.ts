import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { environmentFrame } from "../environment-runtime/environmentFrame";
import { environmentLayout } from "../environment-runtime/environmentLayout";
import { environmentLights } from "../environment-runtime/environmentLights";
import { placedModelPath } from "../environment-runtime/placedModelPath";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import { saloonSpace } from "../test/part-model/saloonSpace";
import { assemblePartModel } from "./assemblePartModel";
import { bindPartSpaceQuantities } from "./bindPartSpaceQuantities";
import { resolvePartSpace } from "./resolvePartSpace";

/** The spaces side by side, 12 m from each other along `+X`, as `r0`, `r1` and so on. */
function row(spaces: readonly IAutoMoviePartSpace[]): IAutoMoviePartSpace {
  return {
    type: "space",
    id: "row",
    places: [],
    children: spaces.map((space, i) => ({
      name: `r${i}`,
      frame: { xyz: [12 * i, 0, 0], xyzw: [0, 0, 0, 1] },
      space,
    })),
  };
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} against ${expected}`);
}

describe("resolvePartSpace", () => {
  const frameAt = (x: number, z = 0) => ({ xyz: [x, 0, z], xyzw: [0, 0, 0, 1] } as const);
  const unit = { type: "space", id: "unit", places: [
    { name: "crate", use: saloonSpace("unit").places[0]!.use, frame: frameAt(0) },
  ] } as const;
  const sign = (name: string, to: readonly [string, ...string[]]) => ({
    name, use: unit.places[0].use, frame: {
      type: "facing", xyz: [0, 3, 0], out: { to }, along: [0, 1, 0],
    },
  } as const);

  it("distributes four cells once around a closed path and detects an explicit seam duplicate", () => {
    const run = (closed: boolean, keys: readonly string[], spacing?: number) =>
      AutoMovieGeometryModel.resolvePartSpace({ space: {
        type: "space", id: "lane", places: [], children: [{ name: "stall", space: unit,
          repeat: { keys, relation: { type: "path", spacing, path: {
            join: "straight", closed, points: [{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 },
              { x: 4, y: 0, z: 4 }, { x: 0, y: 0, z: 4 }],
          } } } }],
      } });
    const keys = ["a", "b", "c", "d"];
    const points = (result: ReturnType<typeof run>) => result.value?.occurrences.map(
      ({ path, worldFrame: { translation: { x, z } } }) => [path[1], x, z]);
    const expected = [["a", 0, 0], ["b", 4, 0], ["c", 4, 4], ["d", 0, 4]];
    for (const result of [run(true, keys), run(false, keys), run(true, keys, 4)]) {
      assert.ok(result.success);
      assert.deepEqual(points(result), expected);
    }
    assert.deepEqual(points(run(true, [])), []);
    assert.deepEqual(points(run(true, ["a"])), [expected[0]]);
    const overlap = run(true, [...keys, "e"], 4);
    assert.ok(!overlap.success);
    assert.deepEqual(overlap.errors.map(({ segments }) => segments), [["children", 0, "repeat", "relation", "spacing"]]);
    assert.match(overlap.errors[0]!.reason, /"e"/);
    assert.deepEqual(points(overlap)?.slice(0, 4), expected);
  });

  it("keeps ring closure findings through aimed sign lookups and undo", () => {
    const ring = (count: number, signs: number): IAutoMoviePartSpace => ({
      type: "space", id: "square", places: Array.from({ length: signs }, (_, i) => sign("sign" + i, ["stalls", "a"])),
      children: [{ name: "stalls", space: unit, repeat: { keys: ["a", "b", "c", "d"].slice(0, count),
        relation: { type: "ring", radius: 5, stepAngle: 90 } } }],
    });
    for (const n of [0, 1, 2]) {
      const space = ring(3, n);
      const gap = AutoMovieGeometryModel.resolvePartSpace({ space });
      assert.ok(!gap.success && gap.value);
      assert.equal(gap.value.occurrences.length, n + 3);
      assert.deepEqual(gap.errors.map(({ segments }) => segments), [["children", 0, "repeat", "relation"]]);
      near(Number(gap.errors[0]!.value), 5 * Math.SQRT2);
      const fixed = AutoMovieGeometryModel.resolvePartSpace({ space: ring(4, n), previous: gap.value });
      assert.ok(fixed.success);
      assert.deepEqual(AutoMovieGeometryModel.resolvePartSpace({ space, previous: fixed.value }), gap);
    }
  });

  it("aims relative chain and copy frames from their common space and keeps unaffected siblings", () => {
    const aim = { type: "facing", xyz: [0, 0, 1], out: { to: "beacon" } } as const;
    const scene = (x: number, z: number): IAutoMoviePartSpace => ({
      type: "space", id: "signs", places: [
        sign("look", ["copy", "east", "base"]),
        { name: "copy", frame: frameAt(10), use: { ...unit.places[0].use, copies: [
          { key: "east", frame: aim }, { key: "other", frame: frameAt(2) },
        ] } },
        { name: "beacon", frame: frameAt(x, z), use: unit.places[0].use },
      ],
      children: [{ name: "chain", space: unit, repeat: { keys: ["one", "two"],
        relation: { type: "chain", first: frameAt(10), step: aim } } }],
    });
    const initial = AutoMovieGeometryModel.resolvePartSpace({ space: scene(10, 5) });
    assert.ok(initial.success, initial.success ? "" : JSON.stringify(initial.errors));
    for (const x of [10, 13]) {
      const space = scene(x, 5);
      const edited = AutoMovieGeometryModel.resolvePartSpace({ space, previous: initial.value });
      assert.ok(edited.success);
      assert.deepEqual(edited, AutoMovieGeometryModel.resolvePartSpace({ space }));
      const frames = edited.value.occurrences.filter(({ path }) => path[1] === "east" || path[1] === "two");
      assert.equal(frames.length, 2);
      for (const { worldFrame: { translation: position, rotation } } of frames) {
        const p = preparePoint({ position, rotation })({ x: 0, y: 1, z: 0 });
        near(p.x, x === 10 ? 10 : 10.6);
        near(p.z, x === 10 ? 2 : 1.8);
      }
    }
    const bad = AutoMovieGeometryModel.resolvePartSpace({ space: scene(10, 1) });
    assert.ok(!bad.success && bad.value);
    assert.deepEqual(bad.value.occurrences.map(({ path }) => path),
      [["copy", "other"], ["beacon"], ["chain", "one", "crate"]]);
    assert.equal(bad.errors.filter(({ reason }) => reason.includes("coincides")).length, 2);
  });

  it("tells a wrong first or step frame of a chain at its own path and keeps the members before it", () => {
    // A quaternion of length two is no turn.
    const wrong = { xyz: [1, 0, 0], xyzw: [0, 0, 0, 2] } as const;
    const chain = (first: IAutoMoviePartDeclaredFrame, step: IAutoMoviePartDeclaredFrame, signs: number) =>
      AutoMovieGeometryModel.resolvePartSpace({ space: {
        // A sign that aims at a member makes the chain known before its own turn comes.
        type: "space", id: "lane", places: Array.from({ length: signs }, (_, i) => sign("sign" + i, ["cars", "a"])),
        children: [
          { name: "cars", space: unit, repeat: { keys: ["a", "b", "c"], relation: { type: "chain", first, step } } },
          { name: "beside", space: unit, frame: frameAt(0, 9) },
        ],
      } });
    const relation = ["children", 0, "repeat", "relation"];
    const cars = (result: ReturnType<typeof chain>) => result.value?.occurrences
      .filter(({ path }) => path[0] === "cars").map(({ path, worldFrame }) => [path[1], worldFrame.translation.x]);
    for (const signs of [0, 1, 2]) {
      const sound = chain(frameAt(2), frameAt(3), signs);
      assert.ok(sound.success);
      assert.deepEqual(cars(sound), [["a", 2], ["b", 5], ["c", 8]]);

      const step = chain(frameAt(2), wrong, signs);
      assert.ok(!step.success && step.value);
      assert.deepEqual(cars(step), [["a", 2]]);
      const told = step.errors.filter(({ segments }) => segments[0] === "children");
      assert.deepEqual(told.map(({ segments }) => segments), [[...relation, "step"], [...relation, "step"]]);
      assert.match(told[0]!.reason, /unit quaternion/);
      assert.match(told[1]!.reason, /"c".*depend on missing predecessor "b"/);

      const first = chain(wrong, frameAt(3), signs);
      assert.ok(!first.success && first.value);
      assert.deepEqual(cars(first), []);
      const lost = first.errors.filter(({ segments }) => segments[0] === "children");
      assert.deepEqual(lost.map(({ segments }) => segments), [[...relation, "first"], [...relation, "step"]]);
      for (const { value } of [step, first])
        assert.ok(value!.occurrences.some(({ path }) => path[0] === "beside"));
    }
  });

  it("tells a station of no room or of no known place at its field and keeps the others", () => {
    const area = { width: 0.5, depth: 0.5, height: 1.8 };
    const anchor = ["crate"] as const;
    const result = resolvePartSpace({ space: { ...unit, stations: [
      { id: "sound", anchor, clearArea: { ...area, offset: { x: 5, y: 0, z: 0 } } },
      { id: "flat", anchor, clearArea: { ...area, depth: 0 } },
      { id: "inverted", anchor, clearArea: { ...area, height: -1 } },
      { id: "lost", anchor: ["nowhere"] },
      { id: "blind", anchor, focus: ["nowhere"] },
      { id: "sound", anchor },
      { id: "blocked", anchor, clearArea: area },
    ] } });
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, ...segments]), [
      ["range", "stations", "flat", "clearArea"],
      ["range", "stations", "inverted", "clearArea"],
      ["reference", "stations", "lost", "anchor"],
      ["reference", "stations", "blind", "focus"],
      ["duplicate", "stations", "sound"],
      ["conflict", "stations", "blocked", "clearArea"],
    ]);
    assert.deepEqual(result.value.occurrences.map(({ path }) => path), [["crate"]]);
    assert.ok(result.value.stations!.some(({ id }) => id === "sound"));
  });

  it("indexes literal copy targets once for reverse-ordered signs", () => {
    for (const count of [16, 32]) {
      let reads = 0;
      const keys = Array.from({ length: count }, (_, i) => "slot/" + i);
      const copies = keys.map((key, i) => ({ get key() { ++reads; return key; }, frame: frameAt(i + 1) }));
      const result = AutoMovieGeometryModel.resolvePartSpace({ space: {
        type: "space", id: "market", places: [
          ...keys.slice().reverse().map((key, i) => sign("arrow" + i, ["bank", key])),
          { name: "bank", frame: frameAt(0), use: { ...unit.places[0].use, copies } },
        ],
      } });
      assert.ok(result.success);
      assert.deepEqual(result.value.occurrences.slice(count).map(({ path }) => path[1]), keys);
      // One read for indexing, plus key validation, field, frame, path and publication reads.
      assert.ok(reads <= 6 * count, `${reads} copy key reads for ${count} signs`);
      const linearSearch = count * (count + 1) / 2;
      assert.ok(linearSearch > 6 * count);
    }
  });

  it("a passage with missing ends under an installed opening leaves its building at the origin", () => {
    const direct = resolvePartSpace({ space: saloonSpace("host") });
    assert.ok(direct.success);
    const space = saloonSpace("host", {
      place: { on: ["bridge"] },
      entries: [{
        type: "connect", id: "bridge",
        content: {
          type: "passage", width: 2, form: { type: "bridge", thickness: 0.2 },
          finish: { color: "#777777" }, from: ["start"], to: ["end"],
        },
      }],
    });
    // An incomplete declaration may arrive before either end has been written.
    const bridge = space.layout.entries[1]!;
    assert.ok(bridge.type === "connect");
    Reflect.deleteProperty(bridge.content, "from");
    Reflect.deleteProperty(bridge.content, "to");
    const result = resolvePartSpace({ space });
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.errors.map(({ segments }) => segments), [
      ["layout", "entries", "bridge", "content", "from"],
      ["layout", "entries", "bridge", "content", "to"],
      ["layout", "entries", "wing", "place", "on"],
    ]);
    assert.equal(result.value.openings.length, 1);
    assert.deepEqual(result.value.openings[0]!.mountWorldFrame, direct.value.openings[0]!.mountWorldFrame);
  });

  it("uses the installed cut for exported room ports after an opening-only edit", () => {
    const plan = saloonSpace("host", { opening: { along: { align: "start", offset: 1 }, fill: { type: "void", width: 0.6, height: 2 } } });
    const space: IAutoMoviePartSpace = { ...plan, ports: {
      door: { anchor: ["wing", "ground", "saloon"], accepts: "support" },
    }, children: [{ name: "marker", space: unit, place: { on: ["wing", "ground", "saloon"] } }] };
    const built = AutoMovieGeometryModel.resolvePartSpace({ space });
    assert.ok(built.success, built.success ? "" : JSON.stringify(built.errors));
    const placed = built.value.occurrences.find(({ path }) => path[0] === "marker")!;
    assert.deepEqual(placed.worldFrame.translation, built.value.openings[0]!.mountWorldFrame.translation);
    const changed: IAutoMoviePartSpace = { ...space, openings: [
      { ...plan.openings![0]!, cut: { type: "rectangle", width: 1, height: 2 } },
    ] };
    const warm = AutoMovieGeometryModel.resolvePartSpace({ space: changed, previous: built.value });
    assert.deepEqual(warm, AutoMovieGeometryModel.resolvePartSpace({ space: changed }));
    assert.ok(warm.value);
    near(warm.value.occurrences.find(({ path }) => path[0] === "marker")!.worldFrame.translation.z, 2.5);
  });

  it("prefixes a placed use before nested diagnostic hops and keeps the iteration", () => {
    const place = saloonSpace("box").places[0]!;
    const space: IAutoMoviePartSpace = { type: "space", id: "room", places: [place] };
    const use = assemblePartModel({ id: "box", root: place.use });
    assert.ok(use.success && use.warnings?.length);
    const via = [{ segments: ["part", "uses", "pane"], iteration: 2 }];
    const warning = { ...use.warnings[0]!, segments: ["element", "color"], via };
    const result = AutoMovieGeometryModel.resolvePartSpace({
      space: row([space, space]),
      assembleUse: () => ({ success: false, value: use.value, errors: [{ ...warning, severity: "error" }], warnings: [warning] }),
    });
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.value.occurrences.map(({ path }) => path), [["r0", "crate"], ["r1", "crate"]]);
    for (const findings of [result.errors, result.warnings!]) {
      assert.equal(findings.length, 2);
      for (const [i, finding] of findings.entries()) {
        assert.deepEqual(finding.segments, ["element", "color"]);
        assert.deepEqual(Reflect.get(finding, "via"), [
          { segments: ["children", i, "space", "places", 0, "use"] }, ...via,
        ]);
      }
    }
  });

  it("offsets a scaled rectangular cut about its fixed mount like an explicit rim", () => {
    for (const sill of [-0.25, 0.25]) {
      const space = (explicit: boolean): IAutoMoviePartSpace => ({
        type: "space", id: "floor", places: [], children: [{
          name: "hall", frame: frameAt(3), scale: 2,
          space: {
            ...saloonSpace("room", {
              opening: { sill: 0.5 },
              fills: { cut: explicit
                ? [[-0.45, sill], [0.45, sill], [0.45, sill + 2], [-0.45, sill + 2]]
                : { type: "rectangle", width: 0.9, height: 2, sill: { dimension: "offset" } } },
            }),
            draw: { family: "opening", units: { offset: "m" }, fixed: { offset: sill } },
          },
        }],
      });
      const actual = AutoMovieGeometryModel.resolvePartSpace({ space: space(false) });
      const expected = AutoMovieGeometryModel.resolvePartSpace({ space: space(true) });
      assert.ok(actual.success && expected.success);
      assert.deepEqual(actual.value.openings, expected.value.openings);
      const [door] = actual.value.openings;
      assert.equal(door!.worldFrame.translation.y, 1);
      assert.deepEqual(door!.cut, [
        [-0.9, 2 * sill], [0.9, 2 * sill], [0.9, 4 + 2 * sill], [-0.9, 4 + 2 * sill],
      ]);
    }
    for (const height of [1, Number.MAX_VALUE]) {
      const space = saloonSpace("room", { fills: {
        cut: { type: "rectangle", width: 1, height, sill: Number.MAX_VALUE },
      } });
      const result = AutoMovieGeometryModel.resolvePartSpace({ space });
      assert.ok(!result.success && result.value);
      assert.deepEqual(result.errors.map(({ segments }) => segments), [["openings", 0, "cut", "height"]]);
      assert.deepEqual(result.value.openings, []);
      assert.deepEqual(result.value.occurrences.map(({ path }) => path), [["crate"]]);
    }
  });

  it("stands a scaled cut in the world and leaves free what a polygon drawn by hand leaves", () => {
    const yaw: number = (40 * Math.PI) / 180;
    const xyzw = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)] as const;
    /** A point of the room, which stands turned about the vertical at twice its size. */
    const inWorld = (x: number, y: number, z: number) => ({
      x: 3 + 2 * (x * Math.cos(yaw) + z * Math.sin(yaw)),
      y: 0.5 + 2 * y,
      z: -2 + 2 * (z * Math.cos(yaw) - x * Math.sin(yaw)),
    });
    for (const sill of [-0.25, 0, 0.15]) {
      const result = resolvePartSpace({ space: {
        type: "space", id: "floor", places: [], children: [{
          name: "hall", frame: { xyz: [3, 0.5, -2], xyzw }, scale: 2,
          space: saloonSpace("room", { opening: { sill: 0.5 }, fills: {
            cut: { type: "rectangle", width: 0.9, height: 2, sill }, passage: undefined,
          } }),
        }],
      } });
      assert.ok(result.success);
      const [door] = result.value.openings;
      const { translation: position, rotation } = door!.worldFrame;
      const toWorld = preparePoint({ position, rotation });
      // The wall of the room stands at x = 4, and its +X runs along -Z from z = 2. The mount lies 0.5 m up.
      const rim = [[-0.45, sill], [0.45, sill], [0.45, sill + 2], [-0.45, sill + 2]] as const;
      assert.equal(door!.cut.length, 4);
      for (const [i, [x, y]] of door!.cut.entries()) {
        const actual = toWorld({ x, y, z: 0 });
        const expected = inWorld(4, 0.5 + rim[i]![1], 2 - rim[i]![0]);
        near(actual.x, expected.x);
        near(actual.y, expected.y);
        near(actual.z, expected.z);
      }

      // The left leaf stands open and the right one shut. A crate stands over one lower corner.
      const [qx, qy, qz, qw] = xyzw;
      const free = AutoMovieGeometryModel.evaluatePartOpeningPassage(door!, { left: 90, right: 0 }, [{
        id: "crate", kind: "box", material: "wood", halfExtents: { x: 0.2, y: 0.2, z: 0.2 },
        transform: { position: inWorld(4, 0.5 + sill, 2.45), rotation: { x: qx, y: qy, z: qz, w: qw } },
      }]);
      assert.ok(free.success);
      assert.equal(free.value.length, 1);
      const corners = [
        [-0.35, sill], [0.45, sill], [0.45, 0.4], [0, 0.4], [0, 1.6], [0.45, 1.6], [0.45, sill + 2],
        [-0.45, sill + 2], [-0.45, 1.6], [-0.43, 1.6], [-0.43, 0.4], [-0.45, 0.4],
        [-0.45, sill + 0.1], [-0.35, sill + 0.1],
      ] as const;
      const [outline] = free.value;
      for (const [x, y] of corners)
        assert.ok(outline!.some((point) => Math.hypot(point[0] - 2 * x, point[1] - 2 * y) < 1e-9), `${x}, ${y}`);
      const area: number = outline!.reduce((sum, [x, y], i) => {
        const next = outline![(i + 1) % outline!.length]!;
        return sum + (x * next[1] - next[0] * y) / 2;
      }, 0);
      // The whole cut without the shut leaf, half the thickness of the open one and the crate.
      const expected: number = 4 * (0.9 * 2 - 0.45 * 1.2 - 0.02 * 1.2 - 0.1 * 0.1);
      assert.ok(Math.abs(area - expected) < 1e-9, `${area} against ${expected}`);
    }
  });

  it("rebuilds no shape and lays out one room when a sill changes and returns", () => {
    for (const count of [4, 8]) {
      let layoutReads: number = 0;
      let builds: number = 0;
      const formsOf = (request: Parameters<typeof AutoMovieGeometryModel.buildForms>[0]) => {
        ++builds;
        return AutoMovieGeometryModel.buildForms(request);
      };
      const rooms = Array.from({ length: count }, (): IAutoMoviePartSpace => {
        const plan = saloonSpace("room", { opening: { sill: 0.5 } });
        const [wing] = plan.layout.entries;
        assert.ok(wing?.type === "place" && wing.content.type === "building");
        const { levels } = wing.content;
        Object.defineProperty(wing.content, "levels", {
          enumerable: true,
          get: () => (++layoutReads, levels),
        });
        return plan;
      });
      const withSill = (sill: number): IAutoMoviePartSpace => row(rooms.map((room, i): IAutoMoviePartSpace => i !== 1 ? room : {
        ...room, openings: [{ ...room.openings![0]!, cut: { type: "rectangle", width: 0.9, height: 2, sill } }],
      }));
      /** What one resolution costs, read before any comparison touches the layouts. */
      const run = (space: IAutoMoviePartSpace, previous?: Parameters<typeof resolvePartSpace>[0]["previous"]) => {
        layoutReads = 0;
        builds = 0;
        const result = resolvePartSpace({ space, formsOf, ...(previous && { previous }) });
        return { result, layoutReads, builds };
      };
      const first = run(withSill(0));
      assert.ok(first.result.success && first.builds > 0 && first.layoutReads > 0);
      const lowered = run(withSill(-0.25), first.result.value);
      assert.ok(lowered.result.success);
      const returned = run(withSill(0), lowered.result.value);
      // No number states the top of this cut, so its room alone loses the opening.
      const refused = run(withSill(Number.MAX_VALUE), lowered.result.value);
      assert.ok(!refused.result.success);
      for (const [edited, sill] of [[lowered, -0.25], [returned, 0], [refused, Number.MAX_VALUE]] as const) {
        assert.equal(edited.builds, 0);
        assert.ok(edited.layoutReads * count <= first.layoutReads, `${edited.layoutReads} of ${first.layoutReads}`);
        const fresh = run(withSill(sill));
        assert.ok(fresh.builds > 0 && fresh.layoutReads > edited.layoutReads);
        assert.deepEqual(edited.result, fresh.result);
      }
      assert.deepEqual(returned.result, first.result);
      assert.deepEqual(lowered.result.value.openings[1]!.cut,
        [[-0.45, -0.25], [0.45, -0.25], [0.45, 1.75], [-0.45, 1.75]]);
    }
  });

  it("builds no shape for another color or weight while the caller keeps its forms", () => {
    const kept = new Map<string, ReturnType<typeof AutoMovieGeometryModel.buildForms>>();
    let builds: number = 0;
    const formsOf = (request: Parameters<typeof AutoMovieGeometryModel.buildForms>[0]) => {
      const key: string = JSON.stringify(request);
      let forms = kept.get(key);
      if (!forms) {
        ++builds;
        kept.set(key, (forms = AutoMovieGeometryModel.buildForms(request)));
      }
      return forms;
    };
    const space = (color: string, kg: number): IAutoMoviePartSpace => ({
      type: "space", id: "room", places: [{ name: "crate", frame: frameAt(1), use: { part: {
        type: "leaf", ports: {},
        element: { shape: { type: "box", width: 0.2, height: 0.3, depth: 0.4 },
          weight: { type: "measured", kg }, color, roughness: 0.5 },
      } } }],
    });
    const first = resolvePartSpace({ space: space("#808080", 2), formsOf });
    assert.ok(first.success && builds > 0);
    builds = 0;
    let previous = first.value;
    for (const [color, kg] of [["#ff0000", 2], ["#ff0000", 5], ["#808080", 2]] as const) {
      const edited = resolvePartSpace({ space: space(color, kg), formsOf, previous });
      assert.ok(edited.success);
      assert.deepEqual(edited, resolvePartSpace({ space: space(color, kg) }));
      previous = edited.value;
    }
    assert.equal(builds, 0);
    assert.deepEqual(previous, first.value);
  });

  it("reports signed doorway dimensions before cutting and closes only the rejected void", () => {
    const { resolvePartSpace } = AutoMovieGeometryModel;
    const room = (width: number, height: number): IAutoMoviePartSpace =>
      saloonSpace("room", { fills: { cut: { type: "rectangle", width, height } } });
    const neighbor = saloonSpace("other", { fills: { cut: [[-0.45, 0], [-0.45, 2], [0.45, 2], [0.45, 0]] } });
    const valid = row([room(0.9, 2), neighbor]);
    const cold = resolvePartSpace({ space: valid });
    assert.ok(cold.success);
    const [door, other] = cold.value.openings;
    assert.equal(cold.value.openings.length, 2);
    assert.deepEqual(door!.cut, [[-0.45, 0], [0.45, 0], [0.45, 2], [-0.45, 2]]);
    const doubled = resolvePartSpace({ space: {
      type: "space", id: "hall", places: [], children: [{
        name: "floor", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, scale: 2,
        space: room(0.9, 2),
      }],
    } });
    assert.ok(doubled.success);
    assert.deepEqual(doubled.value.openings[0]!.cut, [[-0.9, 0], [0.9, 0], [0.9, 4], [-0.9, 4]]);
    for (const [width, height] of [[-0.9, 2], [0, 2], [0.9, -2], [0.9, 0], [-0.9, -2], [0, 0]] as const) {
      const space = row([room(width, height), neighbor]);
      const result = resolvePartSpace({ space, previous: cold.value });
      assert.deepEqual(result, resolvePartSpace({ space }));
      assert.ok(!result.success && result.value);
      const path = ["children", 0, "space", "openings", 0, "cut"];
      assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, ...segments]), [
        ...(width <= 0 ? [["range", ...path, "width"]] : []),
        ...(height <= 0 ? [["range", ...path, "height"]] : []),
      ]);
      assert.deepEqual(result.value.openings, [other]);
      const wall = result.value.layouts[0]!.layout.entries[0]!;
      assert.ok(wall.type === "place" && wall.content.type === "building");
      assert.deepEqual(wall.content.levels[0]!.openings, []);
      assert.deepEqual(resolvePartSpace({ space: valid, previous: result.value }), cold);
    }
  });

  it("rejects ambiguous copy identities and missing mounts without dropping siblings", () => {
    const base = saloonSpace("one").places[0]!;
    const frame = base.frame as IAutoMoviePartDeclaredFrame;
    const copies = [{ key: "a", frame }, { key: "a", frame }, { key: "b" }, { key: "", frame }, { key: "c", frame }];
    const result = resolvePartSpace({ space: {
      type: "space", id: "store",
      places: [{ ...base, use: { ...base.use, copies } }],
      children: [{ name: "crate", frame, space: {
        type: "space", id: "store2", places: [{ ...base, name: "c" }],
      } }],
    } });
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.value.occurrences.map(({ path }) => path), [["crate", "a"], ["crate", "c"]]);
    assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, ...segments]), [
      ["duplicate", "places", 0, "use", "copies", 1, "key"],
      ["missing", "places", 0, "use", "copies", 2, "frame"],
      ["range", "places", 0, "use", "copies", 3, "key"],
      ["duplicate", "children", 0, "space", "places", 0, "name"],
    ]);
  });

  it("binds reordered copies independently before placing each in a rotated frame", () => {
    const base = saloonSpace("plan").places[0]!;
    for (const order of [["left", "right"], ["right", "left"], ["left", "right"]]) {
      const space: IAutoMoviePartSpace = {
        type: "space", id: "room", places: [{
          name: "aisle", frame: { xyz: [3, 0, 0], xyzw: [0, 1, 0, 0] },
          use: { ...base.use, seed: 19, values: { a: 2, b: 5 }, copies: order.map((key) => ({
            key, frame: { xyz: [key === "left" ? 1 : -1, 0, 0], xyzw: [0, 0, 0, 1] },
            ...(key === "left" && { seed: 0, detail: "high" as const, values: { b: 3 } }),
          })) },
        }],
      };
      const found: string[] = [];
      const result = resolvePartSpace({
        space,
        resolveCopy: (internal, path) => {
          assert.deepEqual(internal, [path.join("/")]);
          found.push(path.join("/"));
          return null;
        },
        assembleUse: (use, path) => {
          const left = path[1] === "left";
          assert.equal(use.copies, undefined);
          assert.equal(use.seed, left ? 0 : 19);
          assert.equal(use.detail, left ? "high" : undefined);
          assert.deepEqual(use.values, { a: 2, b: left ? 3 : 5 });
          return undefined;
        },
      });
      assert.ok(result.success);
      assert.deepEqual(found, order.map((name) => "aisle/" + name));
      assert.equal(result.value.staticParts.length, 2);
      assert.deepEqual(result.value.occurrences.map((item) => item.worldFrame.translation.x),
        order.map((key) => key === "left" ? 2 : 4));
    }
  });

  it("places keyed copies within nested spaces and replaces only a literal path", () => {
    const base = saloonSpace("one").places[0]!;
    const totals = [];
    for (const n of [8, 16, 8, 0]) {
      const copies = Array.from({ length: n }, (_, i) => ({
        key: "b/" + i, frame: { xyz: [i, 0, 0] as [number, number, number], xyzw: [0, 0, 0, 1] as [number, number, number, number] },
      }));
      const room: IAutoMoviePartSpace = {
        type: "space", id: "room", places: [{ ...base, use: { ...base.use, copies } }],
      };
      const taken = ["r1", "crate", "b/2"];
      const observed: string[] = [];
      const made = resolvePartSpace({
        space: row([room, room]), replacedPaths: [taken],
        assembleUse: (_root, path) => {
          observed.push(JSON.stringify(path));
          return undefined;
        },
      });
      assert.ok(made.value);
      totals.push([made.value.occurrences.length, observed.length, made.value.replacedPaths.length]);
      if (made.value.occurrences.length !== 2 * n) continue;
      assert.ok(made.success);
      for (const [i, item] of made.value.occurrences.entries()) {
        const expected = ["r" + Math.floor(i / n), "crate", "b/" + i % n];
        assert.deepEqual(item.path, expected);
        assert.equal(observed[i], JSON.stringify(expected));
        assert.equal(item.worldFrame.translation.x, 1 + 12 * Math.floor(i / n) + i % n);
        assert.equal(item.replaced, i === n + 2);
        assert.equal(item.activeStatic, !item.replaced);
      }
    }
    assert.deepEqual(totals, [[16, 16, 1], [32, 32, 1], [16, 16, 1], [0, 0, 0]]);
  });

  it("scopes unstated leaf looks to each placement while leaving child names alone", () => {
    const leaf = {
      type: "leaf", ports: {},
      element: { shape: { type: "box", width: 1, height: 1, depth: 1 }, weight: { type: "measured", kg: 1 }, material: "wood" },
    } as const;
    const assembly = { type: "assembly", base: "root", uses: { root: { part: leaf } }, joins: {} } as const;
    for (const part of [leaf, assembly]) {
      const root = { part };
      const source = AutoMovieGeometryModel.assemblePart({ id: "root", root });
      assert.ok(source.success);
      assert.equal(source.warnings?.length, 2);
      for (const id of ["side/root", "end"]) {
        const result: ReturnType<typeof assemblePartModel> | undefined =
          AutoMovieGeometryModel.scopePartResult(source, id);
        assert.deepEqual(result, AutoMovieGeometryModel.assemblePart({ id, root }));
        assert.ok(result?.success);
        assert.equal(result.value.scene.parts[0]!.geometry, source.value.scene.parts[0]!.geometry);
        if (part.type === "assembly") assert.equal(result.value.solids, source.value.solids);
        else {
          assert.deepEqual(Object.keys(result.value.solids), [id]);
          assert.equal(result.value.solids[id]![0]!.transform, source.value.solids.root![0]!.transform);
        }
      }
      assert.deepEqual(source.warnings?.map(({ value }) => value), ["root", "root"]);
    }
    const refused = AutoMovieGeometryModel.assemblePart({
      id: "root", root: { part: { type: "reference", target: "part-model", id: "missing" } },
    });
    assert.ok(!refused.success);
    assert.equal(AutoMovieGeometryModel.scopePartResult(refused, "end"), undefined);
  });

  it("rekeys each form and its contact when a patterned leaf changes root", () => {
    const root = { part: {
      type: "leaf", ports: {},
      element: {
        shape: {
          type: "pattern", element: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
          rule: { type: "lattice", step: { x: 1, y: 0, z: 0 }, row: { x: 0, y: 1, z: 0 },
            fill: { rows: 1, columns: 3 } },
        },
        weight: { type: "measured", kg: 2 }, roughness: 0.5, color: "#808080",
      },
      sites: { top: {
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        surface: { type: "span", length: 0.2 },
      } },
    } } as const;
    const source = AutoMovieGeometryModel.assemblePart({ id: "root", root });
    assert.ok(source.success);
    assert.equal(source.value.model.parts.length, 3);
    const reference = AutoMovieGeometryModel.assemblePart({
      id: "root", root: { part: { type: "reference", target: "part-model", id: "root" } },
      resolveCompiled: () => source.value,
    });
    assert.ok(reference.success);
    assert.deepEqual(reference.value.features, source.value.features);
    assert.equal(source.value.contacts.length, 1);
    const id = "inside/row";
    assert.deepEqual(AutoMovieGeometryModel.scopePartResult(source, id),
      AutoMovieGeometryModel.assemblePart({ id, root }));
  });

  it("scopes a settled installation like a fresh assembly while sharing its shapes", () => {
    const root = saloonSpace("plan").openings![0]!.use;
    const original = AutoMovieGeometryModel.assemblePart({ id: "original", root });
    assert.ok(original.success);
    for (const count of [4, 8]) {
      for (let i = 0; i < count; ++i) {
        const id = `r${i}/wing/ground/saloon`;
        const scoped: IAutoMovieGeometryPartCompiled = AutoMovieGeometryModel.scopePartAssembly(original.value, id);
        assert.equal(scoped.solids, original.value.solids);
        assert.equal(scoped.scene.parts, original.value.scene.parts);
        assert.deepEqual(scoped, AutoMovieGeometryModel.assemblePart({ id, root }).value);
      }
    }
    assert.equal(original.value.id, "original");
  });

  it("passes the distinct space segments to both readers when a name contains a slash", () => {
    const crate = saloonSpace("room").places[0]!;
    const crateFrame = crate.frame as IAutoMoviePartDeclaredFrame;
    const made = assemblePartModel({ id: "crate", root: crate.use });
    assert.ok(made.success);
    const use: typeof crate.use = { part: {
      type: "assembly", base: "base", joins: {},
      uses: {
        base: crate.use,
        item: {
          part: { type: "reference", target: "part-model", id: "crate" },
          copies: [{ key: "one", frame: crateFrame }],
        },
      },
    } };
    const copies: string[][] = [];
    const references: string[][] = [];
    const result = resolvePartSpace({
      space: {
        type: "space", id: "pair", places: [{ name: "a/b", frame: crateFrame, use }],
        children: [{ name: "a", frame: crateFrame, space: {
          type: "space", id: "inside", places: [{ name: "b", frame: crateFrame, use }],
        } }],
      },
      resolveCopy: (_, path) => {
        copies.push([...path]);
        return null;
      },
      resolveCompiled: (_, __, path) => {
        references.push([...path]);
        return made.value;
      },
    });
    assert.ok(result.success);
    assert.deepEqual(copies, [["a/b"], ["a", "b"]]);
    assert.deepEqual(references, copies);
  });

  it("keeps the requested mass products through placement-only edits and undo", () => {
    for (const count of [8, 16]) {
      const space = row(Array.from({ length: count }, () => unit));
      let builds = 0;
      const formsOf = (request: Parameters<typeof AutoMovieGeometryModel.buildForms>[0]) => {
        ++builds;
        return AutoMovieGeometryModel.buildForms(request);
      };
      const omitted = AutoMovieGeometryModel.resolvePartSpace({ space, formsOf, mass: "omit" });
      assert.ok(omitted.success && builds > 0);
      const full = AutoMovieGeometryModel.resolvePartSpace({ space });
      assert.ok(full.success);
      assert.ok(Object.keys(full.value.occurrences[0]!.compiled.moments).length > 0);
      builds = 0;
      const physical = AutoMovieGeometryModel.resolvePartSpace({ space, formsOf, previous: omitted.value });
      assert.ok(physical.success);
      assert.deepEqual(physical, full);
      const restored = AutoMovieGeometryModel.resolvePartSpace({
        space, formsOf, mass: "omit", previous: physical.value,
      });
      assert.deepEqual(restored, omitted);
      assert.equal(builds, 0);
    }
  });

  it("rebuilds assemblies when formsOf changes across a previous compiled space", () => {
    const space = row([unit, unit]);
    let callsA = 0;
    let callsB = 0;
    const formsA = (request: Parameters<typeof AutoMovieGeometryModel.buildForms>[0]) => {
      ++callsA;
      return AutoMovieGeometryModel.buildForms(request);
    };
    const formsB = (request: Parameters<typeof AutoMovieGeometryModel.buildForms>[0]) => {
      ++callsB;
      return AutoMovieGeometryModel.buildForms({
        ...request,
        shape: { type: "box", width: 0.6, height: 0.6, depth: 0.6 },
      });
    };
    const first = AutoMovieGeometryModel.resolvePartSpace({ space, formsOf: formsA });
    assert.ok(first.success && callsA > 0);
    const swapped = AutoMovieGeometryModel.resolvePartSpace({
      space,
      formsOf: formsB,
      previous: first.value,
    });
    const freshB = AutoMovieGeometryModel.resolvePartSpace({ space, formsOf: formsB });
    assert.ok(swapped.success && freshB.success);
    assert.ok(callsB > 0);
    assert.deepEqual(swapped, freshB);
    assert.notDeepEqual(swapped.value.staticParts, first.value.staticParts);
    const resetDefault = AutoMovieGeometryModel.resolvePartSpace({
      space,
      previous: swapped.value,
    });
    const freshDefault = AutoMovieGeometryModel.resolvePartSpace({ space });
    assert.ok(resetDefault.success && freshDefault.success);
    assert.deepEqual(resetDefault, freshDefault);
  });

  it("defers mass only on request across repeated and distinct space placements", () => {
    const counts = [8, 16].map((n) => {
      const crate = saloonSpace("plan").places[0]!;
      const space: IAutoMoviePartSpace = {
        type: "space", id: "room",
        places: Array.from({ length: n }, (_, i) => ({
          ...crate, name: String(i),
          use: i % 2 ? crate.use : { ...crate.use },
        })),
      };
      const full = resolvePartSpace({ space });
      const pending = resolvePartSpace({ space, mass: "omit" });
      assert.ok(full.success && pending.success);
      assert.deepEqual(pending.value.staticParts, full.value.staticParts);
      let rows = 0;
      for (const [i, occurrence] of pending.value.occurrences.entries()) {
        const expected: IAutoMovieGeometryPartCompiled = full.value.occurrences[i]!.compiled;
        assert.equal(expected.masses[String(i)], 2);
        rows += Object.keys(occurrence.compiled.moments).length;
        assert.deepEqual(AutoMovieGeometryModel.finishPartMass(occurrence.compiled), expected);
      }
      assert.equal(pending.value.occurrences.length, n);
      return rows;
    });
    assert.deepEqual(counts, [0, 0]);
  });

  it("takes settled assemblies at their own paths across replacement edits", () => {
    const space = row([saloonSpace("plan"), saloonSpace("plan")]);
    const kept = new Map<string, ReturnType<typeof assemblePartModel>>();
    let reads = 0;
    const input = {
      space,
      assembleUse(root: IAutoMoviePartSpace["places"][number]["use"], path: readonly string[]) {
        const id = path.join("/");
        let result = kept.get(id);
        if (!result) {
          result = assemblePartModel({ id, root });
          kept.set(id, result);
          ++reads;
        }
        return result;
      },
    };
    const first = resolvePartSpace(input);
    assert.ok(first.success);
    const count = first.value.occurrences.length + first.value.openings.length;
    assert.equal(reads, count);
    for (const n of [4, 8]) {
      for (let i = 0; i < n; ++i) {
        const replacedPaths: readonly (readonly string[])[] = [first.value.openings[i % 2]!.path];
        assert.deepEqual(resolvePartSpace({ ...input, replacedPaths }),
          resolvePartSpace({ space, replacedPaths }));
      }
      assert.equal(reads, count);
    }
  });

  it("assembles a repeated installation once without sharing provenance or replacement paths", () => {
    const plan = { ...saloonSpace("plan"), places: [] };
    const builds = (count: number): number => {
      let reads = 0;
      const spaces = Array.from({ length: count }, () => plan);
      const input = { space: row(spaces), replacedPaths: [["r0", ...plan.openings![0]!.path]] };
      const result = resolvePartSpace({
        ...input,
        formsOf: (request) => {
          ++reads;
          return AutoMovieGeometryModel.buildForms(request);
        },
      });
      assert.ok(result.success);
      const independent = Array.from({ length: count }, () => ({ ...saloonSpace("plan"), places: [] }));
      assert.deepEqual(result, resolvePartSpace({ ...input, space: row(independent) }));
      assert.equal(new Set(result.value.openings.map(({ compiled }) => compiled.id)).size, count);
      return reads;
    };
    const once = builds(1);
    assert.ok(once > 0);
    assert.equal(builds(4), once);
    assert.equal(builds(8), once);
  });

  it("gives every copy of a space its walls with the installed cut, in the world", () => {
    const plan = saloonSpace("plan", {
      opening: { fill: { type: "void", width: 3, height: 1 } },
    });
    const { success, value } = resolvePartSpace({ space: row([plan, plan]) });
    assert.ok(success);
    assert.deepEqual(value.layouts.map(({ path }) => path), [["r0"], ["r1"]]);
    assert.equal(new Set(value.layouts.map(({ layout }) => layout.id)).size, 2);
    for (const [i, { layout }] of value.layouts.entries()) {
      near(layout.frame!.position.x, 12 * i);
      const [wing] = layout.entries;
      assert.ok(wing?.type === "place" && wing.content.type === "building");
      assert.deepEqual(
        wing.content.levels[0]!.openings![0]!.outline!.map(({ x, y }) => [x, y]),
        plan.openings![0]!.cut,
      );
      near(value.openings[i]!.worldFrame.translation.x, 12 * i + 4);
      near(value.openings[i]!.worldFrame.translation.z, 2);
    }
  });

  it("lays a declared space out once for all of its copies", () => {
    let reads: number = 0;
    const counted = (): IAutoMoviePartSpace => {
      const plan = saloonSpace("plan");
      const [wing] = plan.layout!.entries;
      assert.ok(wing?.type === "place" && wing.content.type === "building");
      const { levels } = wing.content;
      Object.defineProperty(wing.content, "levels", {
        enumerable: true,
        get: () => (++reads, levels),
      });
      return plan;
    };
    const cost = (spaces: readonly IAutoMoviePartSpace[]): number => {
      reads = 0;
      const { success, value } = resolvePartSpace({ space: row(spaces) });
      assert.ok(success);
      assert.equal(value.openings.length, spaces.length);
      return reads;
    };
    const plan = counted();
    const once: number = cost([plan]);
    assert.ok(once > 0);
    assert.equal(cost([plan, plan]), once);
    assert.equal(cost([plan, plan, plan, plan]), once);
    // Two declarations are two layouts, so the count does see the work.
    assert.equal(cost([counted(), counted()]), 2 * once);
  });

  it("leaves out an opening whose installation does not fit, and keeps the rest", () => {
    const told = (space: IAutoMoviePartSpace) => {
      const { success, value, errors } = {
        errors: [],
        ...resolvePartSpace({ space }),
      };
      assert.ok(!success && value);
      assert.equal(value.occurrences.length, 1);
      assert.equal(value.openings.length, 0);
      return errors.map(({ kind, segments }) => [kind, segments.join("/")]);
    };
    const at = (field: string): string => `openings/0/${field}`;
    assert.deepEqual(told(saloonSpace("a", { fills: { mount: "none" } })), [
      ["reference", at("mount")],
    ]);
    assert.deepEqual(told(saloonSpace("a", { fills: { passage: "none" } })), [
      ["reference", at("passage")],
    ]);
    assert.deepEqual(
      told(saloonSpace("a", { fills: { controls: ["left", "left", "none"] } })),
      [
        ["duplicate", at("controls/1")],
        ["reference", at("controls/2")],
      ],
    );
    assert.deepEqual(
      told(saloonSpace("a", { fills: { cut: [[0, 0], [1, 0], [2, 0]] } })),
      [["range", at("cut")]],
    );
    const { layout, ...bare } = saloonSpace("a");
    assert.ok(layout);
    assert.deepEqual(told(bare), [["reference", at("path")]]);
  });

  it("reports a space inside a layout at its source while preserving the cut and placements", () => {
    const original = saloonSpace("pub");
    const nested = { ...original, layout: { ...original.layout!, space: original } };
    const result = resolvePartSpace({ space: row([nested]) });
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, ...segments]), [
      ["unsupported", "children", 0, "space", "layout", "space"],
    ]);
    assert.equal(result.value.layouts[0]!.layout.space, undefined);
    assert.equal(result.value.openings.length, 1);
    assert.equal(result.value.occurrences.length, 1);
  });

  it("tells of a second statement for one opening and of a space within itself", () => {
    const plan = saloonSpace("plan");
    const twice = resolvePartSpace({
      space: { ...plan, openings: [...plan.openings!, ...plan.openings!] },
    });
    assert.ok(!twice.success);
    assert.deepEqual(twice.errors.map(({ kind }) => kind), ["duplicate"]);
    assert.equal(twice.value!.openings.length, 1);

    const children: IAutoMoviePartSpace.IChild[] = [];
    const loop: IAutoMoviePartSpace = { ...plan, children };
    children.push({ name: "in", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, space: loop });
    const looped = resolvePartSpace({ space: loop });
    assert.ok(!looped.success);
    assert.deepEqual(looped.errors.map(({ kind }) => kind), ["cycle"]);
    assert.equal(looped.value!.occurrences.length, 1);
  });

  it("gives back only the replacements that name something of the space", () => {
    const { success, value } = resolvePartSpace({
      space: saloonSpace("plan"),
      replacedPaths: [["nowhere"], ["wing", "ground", "saloon"]],
    });
    assert.ok(success);
    assert.deepEqual(value.replacedPaths, [["wing", "ground", "saloon"]]);
    assert.equal(value.staticParts.length, 1);
  });

  it("Retain repeated space leaves scoped failures fittings and support reads", () => {
    const crate = saloonSpace("plan").places[0]!;
    const crateFrame = crate.frame as IAutoMoviePartDeclaredFrame;
    const brokenLeaf: IAutoMoviePartSpace["places"][number]["use"] = {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.4, height: 0.4, depth: 0.4 },
          weight: { type: "measured", kg: -1 },
          color: "#808080",
          roughness: 0.5,
        },
        ports: {},
      },
    };
    for (const copies of [4, 8]) {
      let leafBuilds: number = 0;
      const room: IAutoMoviePartSpace = {
        type: "space",
        id: `room-${copies}`,
        places: [
          { name: "crate", frame: crateFrame, use: crate.use },
          { name: "broken", frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] }, use: brokenLeaf },
        ],
      };
      const parent: IAutoMoviePartSpace = {
        type: "space",
        id: `row-${copies}`,
        places: [],
        children: Array.from({ length: copies }, (_, i) => ({
          name: `c${i}`,
          frame: { xyz: [i * 3, 0, 0], xyzw: [0, 0, 0, 1] },
          space: room,
        })),
      };
      const baseline = resolvePartSpace({ space: parent });
      const tracked = resolvePartSpace({
        space: parent,
        formsOf: (request) => {
          ++leafBuilds;
          return AutoMovieGeometryModel.buildForms(request);
        },
      });
      assert.equal(tracked.success, baseline.success);
      assert.ok(!tracked.success && !baseline.success && tracked.value && baseline.value);
      assert.equal(tracked.value.occurrences.length, copies * 2);
      assert.deepEqual(
        tracked.value.occurrences.map((o) => o.path),
        baseline.value.occurrences.map((o) => o.path),
      );
      assert.equal(tracked.errors.length, copies);
      assert.deepEqual(
        tracked.errors.map((e) => [e.kind, e.segments.join("/")]),
        baseline.errors.map((e) => [e.kind, e.segments.join("/")]),
      );
      // One distinct shape for crate and one for broken across all copies (<= 2 builds, not 2 * copies).
      assert.ok(leafBuilds <= 2, `expected <= 2 leaf form builds across ${copies} copies, got ${leafBuilds}`);
    }
  });

  it("rebases cached leaf material warnings per occurrence across repeated spaces", () => {
    const makeBox = (): IAutoMoviePartSpace["places"][number]["use"] => ({
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
          weight: { type: "measured", kg: 2 },
          material: "wood",
        },
        ports: {},
      },
    });
    for (const count of [2, 4]) {
      const sharedUses = Array.from({ length: count }, () => makeBox());
      const sharedPlan: IAutoMoviePartSpace = {
        type: "space",
        id: `plan-${count}`,
        places: sharedUses.map((use, i) => ({
          name: `box${i}`,
          frame: { xyz: [i, 0, 0], xyzw: [0, 0, 0, 1] },
          use,
        })),
      };
      // Independent uncached baseline with distinct leaf objects per room.
      const distinctRooms = [0, 1].map((roomIdx): IAutoMoviePartSpace => ({
        type: "space",
        id: `plan-${count}-${roomIdx}`,
        places: Array.from({ length: count }, (_, i) => ({
          name: `box${i}`,
          frame: { xyz: [i, 0, 0], xyzw: [0, 0, 0, 1] },
          use: makeBox(),
        })),
      }));
      let formBuilds: number = 0;
      const reused = resolvePartSpace({
        space: row([sharedPlan, sharedPlan]),
        formsOf: (request) => {
          ++formBuilds;
          return AutoMovieGeometryModel.buildForms(request);
        },
      });
      const uncached = resolvePartSpace({ space: row(distinctRooms) });
      assert.ok(reused.success && uncached.success);
      // Forms build once per distinct leaf (count), not once per room copy (2 * count).
      assert.equal(formBuilds, count);
      // Warnings must match fresh uncached assembly verbatim, including per-occurrence r0/box* and r1/box* ids.
      assert.deepEqual(reused.warnings, uncached.warnings);
      const r1Warnings = (reused.warnings ?? []).filter(
        (w) => w.segments[0] === "children" && w.segments[1] === 1,
      );
      assert.equal(r1Warnings.length, 2 * count);
      for (const w of r1Warnings) {
        assert.match(String(w.value), /^r1\/box\d+$/);
        assert.match(w.reason, /of r1\/box\d+\./);
      }
    }
    // Failed leaf with unstated look warnings must also rebase warnings per room while reusing forms.
    const brokenNoLook = (): IAutoMoviePartSpace["places"][number]["use"] => ({
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
          weight: { type: "measured", kg: -1 },
          material: "wood",
        },
        ports: {},
      },
    });
    const sharedBroken = brokenNoLook();
    const sharedBrokenRoom: IAutoMoviePartSpace = {
      type: "space",
      id: "broken-room",
      places: [{ name: "bad", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, use: sharedBroken }],
    };
    const distinctBrokenRooms = [0, 1].map((idx): IAutoMoviePartSpace => ({
      type: "space",
      id: `broken-room-${idx}`,
      places: [{ name: "bad", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, use: brokenNoLook() }],
    }));
    let brokenBuilds: number = 0;
    const reusedBroken = resolvePartSpace({
      space: row([sharedBrokenRoom, sharedBrokenRoom]),
      formsOf: (request) => {
        ++brokenBuilds;
        return AutoMovieGeometryModel.buildForms(request);
      },
    });
    const uncachedBroken = resolvePartSpace({ space: row(distinctBrokenRooms) });
    assert.ok(!reusedBroken.success && !uncachedBroken.success);
    assert.equal(brokenBuilds, 1);
    assert.deepEqual(reusedBroken.errors, uncachedBroken.errors);
    assert.deepEqual(reusedBroken.warnings, uncachedBroken.warnings);
  });

  it("places a child space by an anchor of its sibling", () => {
    const origin = { xyz: [0, 0, 0] as readonly [number, number, number], xyzw: [0, 0, 0, 1] as readonly [number, number, number, number] };
    const unitCube = (
      ports: Readonly<Record<string, { readonly frame: typeof origin; readonly accepts: "base" | "support" | "both" }>>,
    ): IAutoMoviePartSpace["places"][number]["use"] => ({
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.5, height: 0.5, depth: 0.5 },
          weight: { type: "measured", kg: 2 },
          color: "#808080",
          roughness: 0.5,
        },
        ports,
      },
    });

    // 1. Hill (portless, layout terrain pad) -> House (exported ports: threshold [base], yardDoor [support]) -> Shed (door [base]).
    const makeHill = (
      padOffset: { readonly x: number; readonly y: number; readonly z: number },
      padYawDeg: number,
    ): IAutoMoviePartSpace => ({
      type: "space",
      id: "hill",
      layout: {
        type: "environment",
        id: "hill-layout",
        entries: [{
          type: "place",
          id: "ground",
          place: {
            offset: padOffset,
            turn: prepareAxisAngle({ x: 0, y: 1, z: 0 })(padYawDeg),
          },
          content: {
            type: "terrain",
            width: 30,
            depth: 30,
            tolerance: 0.05,
            finish: { color: "#667755" },
            relief: { type: "plane" },
            pads: [{
              id: "terrace",
              area: {
                type: "outline",
                outline: { type: "rectangle", x: 4, z: 4, width: 6, depth: 6 },
              },
              height: { type: "local", height: 1.5 },
              grade: { cut: 0.5, fill: 0.5 },
            }],
          },
        }],
      },
      places: [],
    });

    // House and shed carry ZERO knowledge of their parent.
    const house: IAutoMoviePartSpace = {
      type: "space",
      id: "house",
      places: [
        {
          name: "frontStep",
          frame: { xyz: [0, 0, -2], xyzw: [0, 0, 0, 1] },
          use: unitCube({
            in: { frame: origin, accepts: "base" },
          }),
        },
        {
          name: "backPorch",
          frame: { xyz: [3, 0, 5], xyzw: [0, 0, 0, 1] },
          use: unitCube({
            out: { frame: origin, accepts: "support" },
          }),
        },
      ],
      ports: {
        threshold: { anchor: ["frontStep", "in"], accepts: "base" },
        yardDoor: { anchor: ["backPorch", "out"], accepts: "support" },
      },
    };
    const shed: IAutoMoviePartSpace = {
      type: "space",
      id: "shed",
      places: [{
        name: "body",
        frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] },
        use: unitCube({
          entry: { frame: { xyz: [-0.5, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" },
        }),
      }],
      ports: {
        door: { anchor: ["body", "entry"], accepts: "base" },
      },
    };

    const makeEstate = (
      padOffset: { readonly x: number; readonly y: number; readonly z: number },
      padYawDeg: number,
      reverse: boolean = false,
    ): IAutoMoviePartSpace => {
      const children: IAutoMoviePartSpace.IChild[] = [
        { name: "hill", frame: origin, space: makeHill(padOffset, padYawDeg) },
        { name: "house", place: { on: ["hill", "ground", "pads", "terrace"], by: ["threshold"] }, space: house },
        { name: "shed", place: { on: ["house", "yardDoor"], by: ["door"] }, space: shed },
      ];
      return {
        type: "space",
        id: "estate",
        places: [],
        children: reverse ? [...children].reverse() : children,
      };
    };

    const dist = (
      a: { readonly x: number; readonly y: number; readonly z: number },
      b: { readonly x: number; readonly y: number; readonly z: number },
    ): number => hypotBinary64(a.x - b.x, a.y - b.y, a.z - b.z);

    const baseEstate = resolvePartSpace({ space: makeEstate({ x: 0, y: 0, z: 0 }, 0) });
    assert.ok(baseEstate.success);
    const byPath = (
      res: ReturnType<typeof resolvePartSpace>,
      path: readonly string[],
    ) => res.value!.occurrences.find((o) => JSON.stringify(o.path) === JSON.stringify(path))!.worldFrame;

    // Pad center at (7, 1.5, 7), frontStep at (0,0,-2) -> house origin at (7, 1.5, 9), backPorch at (10, 1.5, 14),
    // shed door is body(1,0,0) + entry(-0.5,0,0) = (0.5,0,0) -> shed origin at (9.5, 1.5, 14), shed body at (10.5, 1.5, 14).
    const baseHouseFront = byPath(baseEstate, ["house", "frontStep"]);
    const baseHouseBack = byPath(baseEstate, ["house", "backPorch"]);
    const baseShedBody = byPath(baseEstate, ["shed", "body"]);
    near(baseHouseFront.translation.x, 7);
    near(baseHouseFront.translation.y, 1.5);
    near(baseHouseFront.translation.z, 7);
    near(baseHouseBack.translation.x, 10);
    near(baseHouseBack.translation.z, 14);
    near(baseShedBody.translation.x, 10.5);
    near(baseShedBody.translation.z, 14);

    // Move pad by 3 m and turn by 20 degrees: house and shed keep all distances relative to the pad!
    const movedEstate = resolvePartSpace({ space: makeEstate({ x: 3, y: 0, z: 0 }, 20) });
    assert.ok(movedEstate.success);
    const movedHouseFront = byPath(movedEstate, ["house", "frontStep"]);
    const movedHouseBack = byPath(movedEstate, ["house", "backPorch"]);
    const movedShedBody = byPath(movedEstate, ["shed", "body"]);
    near(
      dist(movedHouseFront.translation, movedHouseBack.translation),
      dist(baseHouseFront.translation, baseHouseBack.translation),
    );
    near(
      dist(movedHouseFront.translation, movedShedBody.translation),
      dist(baseHouseFront.translation, baseShedBody.translation),
    );
    near(
      dist(movedHouseBack.translation, movedShedBody.translation),
      dist(baseHouseBack.translation, baseShedBody.translation),
    );

    // 2. Reverse declaration order yields equal frames for every child!
    const reversedEstate = resolvePartSpace({ space: makeEstate({ x: 3, y: 0, z: 0 }, 20, true) });
    assert.ok(reversedEstate.success);
    for (const p of [["house", "frontStep"], ["house", "backPorch"], ["shed", "body"]] as const) {
      const fwd = byPath(movedEstate, p);
      const rev = byPath(reversedEstate, p);
      near(rev.translation.x, fwd.translation.x);
      near(rev.translation.y, fwd.translation.y);
      near(rev.translation.z, fwd.translation.z);
      near(rev.rotation.x, fwd.rotation.x);
      near(rev.rotation.y, fwd.rotation.y);
      near(rev.rotation.z, fwd.rotation.z);
      near(rev.rotation.w, fwd.rotation.w);
    }

    // 3. Cycle (a on b and b on a) -> ONE finding with both names, and a third child c stands!
    const loopSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "cycle-test",
      places: [],
      children: [
        { name: "a", place: { on: ["b", "yardDoor"], by: ["threshold"] }, space: house },
        { name: "b", place: { on: ["a", "yardDoor"], by: ["threshold"] }, space: house },
        { name: "c", frame: { xyz: [10, 0, 0], xyzw: [0, 0, 0, 1] }, space: shed },
      ],
    };
    const cycleRes = resolvePartSpace({ space: loopSpace });
    assert.ok(!cycleRes.success && cycleRes.value);
    assert.equal(cycleRes.errors.length, 1);
    assert.equal(cycleRes.errors[0]!.kind, "cycle");
    assert.ok(cycleRes.errors[0]!.reason.includes("a") && cycleRes.errors[0]!.reason.includes("b"));
    assert.deepEqual(cycleRes.value.occurrences.map((o) => o.path), [["c", "body"]]);

    // 4. `on` names an unknown port -> ONE finding naming the ports that exist.
    const unknownPortRes = resolvePartSpace({
      space: {
        type: "space",
        id: "bad-port",
        places: [],
        children: [
          { name: "house", frame: origin, space: house },
          { name: "shed", place: { on: ["house", "chimney"], by: ["door"] }, space: shed },
        ],
      },
    });
    assert.ok(!unknownPortRes.success && unknownPortRes.value);
    assert.equal(unknownPortRes.errors.length, 1);
    assert.equal(unknownPortRes.errors[0]!.kind, "reference");
    assert.ok(unknownPortRes.errors[0]!.reason.includes("threshold"));
    assert.ok(unknownPortRes.errors[0]!.reason.includes("yardDoor"));

    // 5. Port role enforcement (`on` rejects base-only port; `by` rejects support-only port).
    const badRoleRes = resolvePartSpace({
      space: {
        type: "space",
        id: "bad-role",
        places: [],
        children: [
          { name: "house", frame: origin, space: house },
          { name: "s1", place: { on: ["house", "threshold"], by: ["door"] }, space: shed },
          { name: "s2", place: { on: ["house", "yardDoor"], by: ["yardDoor"] }, space: house },
        ],
      },
    });
    assert.ok(!badRoleRes.success);
    assert.deepEqual(badRoleRes.errors.map((e) => e.kind), ["conflict", "conflict"]);

    // 6. Runtime bypass holding BOTH `frame` and `place` -> ONE finding naming both locations.
    const bothChild = {
      name: "both",
      frame: origin,
      place: { offset: { x: 1, y: 0, z: 0 } },
      space: shed,
    } as unknown as IAutoMoviePartSpace.IChild;
    const bothRes = resolvePartSpace({
      space: { type: "space", id: "both-test", places: [], children: [bothChild] },
    });
    assert.ok(!bothRes.success);
    assert.equal(bothRes.errors.length, 1);
    assert.equal(bothRes.errors[0]!.kind, "conflict");
    assert.ok(bothRes.errors[0]!.reason.includes("children/0/frame"));
    assert.ok(bothRes.errors[0]!.reason.includes("children/0/place"));

    // 7. Two occurrences of one house -> separate ports!
    const twoHouses = resolvePartSpace({
      space: {
        type: "space",
        id: "duplex",
        places: [],
        children: [
          { name: "houseA", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, space: house },
          { name: "houseB", frame: { xyz: [20, 0, 0], xyzw: [0, 0, 0, 1] }, space: house },
          { name: "shedA", place: { on: ["houseA", "yardDoor"], by: ["door"] }, space: shed },
          { name: "shedB", place: { on: ["houseB", "yardDoor"], by: ["door"] }, space: shed },
        ],
      },
    });
    assert.ok(twoHouses.success);
    near(byPath(twoHouses, ["shedA", "body"]).translation.x, 3.5);
    near(byPath(twoHouses, ["shedB", "body"]).translation.x, 23.5);

    // 8. Frame aim at a port/anchor of the same space (`resolvePartSpace` passes aim resolver).
    const aimed = resolvePartSpace({
      space: {
        type: "space",
        id: "aim-space",
        places: [
          {
            name: "beacon",
            frame: { xyz: [0, 0, 5], xyzw: [0, 0, 0, 1] },
            use: unitCube({ target: { frame: origin, accepts: "both" } }),
          },
          {
            name: "turret",
            frame: {
              type: "facing",
              xyz: [0, 0, 0],
              out: { to: ["beacon", "target"] },
              along: [1, 0, 0],
            },
            use: unitCube({}),
          },
          {
            name: "turretByRef",
            frame: {
              type: "facing",
              xyz: [0, 0, 0],
              out: { to: { use: "beacon", name: "target" } },
              along: [1, 0, 0],
            },
            use: unitCube({}),
          },
        ],
      },
    });
    assert.ok(aimed.success);
    const tTuple = byPath(aimed, ["turret"]);
    const tRef = byPath(aimed, ["turretByRef"]);
    near(tTuple.rotation.x, tRef.rotation.x);
    near(tTuple.rotation.y, tRef.rotation.y);
    near(tTuple.rotation.z, tRef.rotation.z);
    near(tTuple.rotation.w, tRef.rotation.w);

    // 9. Work proof: N chained children resolve N frames, and moving the last one resolves 1 (at N=12 and 2N=24).
    const car: IAutoMoviePartSpace = {
      type: "space",
      id: "car",
      places: [{
        name: "chassis",
        frame: origin,
        use: unitCube({
          front: { frame: { xyz: [0, 0, -2], xyzw: [0, 0, 0, 1] }, accepts: "base" },
          rear: { frame: { xyz: [0, 0, 2], xyzw: [0, 0, 0, 1] }, accepts: "support" },
        }),
      }],
      ports: {
        front: { anchor: ["chassis", "front"], accepts: "base" },
        rear: { anchor: ["chassis", "rear"], accepts: "support" },
      },
    };
    for (const n of [12, 24]) {
      let reads: number = 0;
      const watchChild = (child: IAutoMoviePartSpace.IChild): IAutoMoviePartSpace.IChild => {
        if ("frame" in child && child.frame !== undefined) {
          const raw = child.frame;
          const wrapped = { ...child };
          Object.defineProperty(wrapped, "frame", {
            enumerable: true,
            get: () => (++reads, raw),
          });
          return wrapped;
        }
        const raw = child.place!;
        const wrapped = { ...child };
        Object.defineProperty(wrapped, "place", {
          enumerable: true,
          get: () => (++reads, raw),
        });
        return wrapped;
      };
      const baseChildren: IAutoMoviePartSpace.IChild[] = Array.from({ length: n }, (_, i) =>
        watchChild(
          i === 0
            ? { name: "c0", frame: origin, space: car }
            : { name: `c${i}`, place: { on: [`c${i - 1}`, "rear"], by: ["front"] }, space: car },
        ),
      );
      const train: IAutoMoviePartSpace = { type: "space", id: `train-${n}`, places: [], children: baseChildren };
      const cold = resolvePartSpace({ space: train });
      assert.ok(cold.success);
      assert.equal(reads, n, `Expected ${n} frame reads on cold N=${n} chain, got ${reads}`);
      near(byPath(cold, [`c${n - 1}`, "chassis"]).translation.z, (n - 1) * 4);

      // Move ONLY the last car (offset +1.5 m along Z): resolves ONLY 1 frame, bit-for-bit equal to fresh!
      reads = 0;
      const movedTrain: IAutoMoviePartSpace = {
        ...train,
        children: [
          ...baseChildren.slice(0, -1),
          watchChild({
            name: `c${n - 1}`,
            place: { on: [`c${n - 2}`, "rear"], offset: { x: 0, y: 0, z: 1.5 }, by: ["front"] },
            space: car,
          }),
        ],
      };
      const incremental = resolvePartSpace({ space: movedTrain, previous: cold.value });
      assert.ok(incremental.success);
      assert.equal(reads, 1, `Expected 1 frame read when moving last car of N=${n} chain, got ${reads}`);
      near(byPath(incremental, [`c${n - 1}`, "chassis"]).translation.z, (n - 1) * 4 + 1.5);
      const fresh = resolvePartSpace({ space: movedTrain });
      assert.deepEqual(incremental, fresh);
    }

    // 10. Path-dependent `assembleUse` across two copies of the same child space + resolver change with `previous`:
    // Two copies (`left`, `right`) of one child exposing port `base -> ["desk", "foot"]`, with `assembleUse`
    // placing `foot` at x = 1 for `["left", "desk"]` and x = 2 for `["right", "desk"]`. `place.by: ["base"]`
    // must subtract 1 and 2 respectively; changing only `assembleUse` with `previous: cold.value` must recompute
    // (never reuse stale `by`), while keeping the same `assembleUse` stays warm!
    const sharedRoom: IAutoMoviePartSpace = {
      type: "space",
      id: "shared-room",
      places: [{
        name: "desk",
        frame: origin,
        use: unitCube({ foot: { frame: origin, accepts: "base" } }),
      }],
      ports: {
        base: { anchor: ["desk", "foot"], accepts: "base" },
      },
    };
    const makePairSpace = (): IAutoMoviePartSpace => ({
      type: "space",
      id: "pair-rooms",
      places: [],
      children: [
        { name: "left", place: { offset: { x: 10, y: 0, z: 0 }, by: ["base"] }, space: sharedRoom },
        { name: "right", place: { offset: { x: 20, y: 0, z: 0 }, by: ["base"] }, space: sharedRoom },
      ],
    });
    const makeResolver = (leftFootX: number, rightFootX: number) => {
      const seenPaths: string[][] = [];
      const assembleUse = (
        _root: IAutoMoviePartSpace["places"][number]["use"],
        path: readonly string[],
      ) => {
        seenPaths.push([...path]);
        const footX = path[0] === "left" ? leftFootX : rightFootX;
        return assemblePartModel({
          id: path.join("/"),
          root: unitCube({
            foot: { frame: { xyz: [footX, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" },
          }),
        });
      };
      return { seenPaths, assembleUse };
    };

    const pairSpace = makePairSpace();
    const res1 = makeResolver(1, 2);
    const pairCold = resolvePartSpace({ space: pairSpace, assembleUse: res1.assembleUse });
    assert.ok(pairCold.success);
    assert.deepEqual(res1.seenPaths, [["left", "desk"], ["right", "desk"]]);
    near(byPath(pairCold, ["left", "desk"]).translation.x, 9);
    near(byPath(pairCold, ["right", "desk"]).translation.x, 18);

    // Warm run with same `assembleUse` and `previous`: matches cold exactly!
    const pairWarm = resolvePartSpace({ space: pairSpace, assembleUse: res1.assembleUse, previous: pairCold.value });
    assert.ok(pairWarm.success);
    assert.deepEqual(pairWarm, pairCold);

    // Second run changing ONLY `assembleUse` (foot x: 1->3, 2->5) with `previous: pairCold.value`:
    // MUST invalidate `by` and produce x = 7 and x = 15 (matching a fresh cold run)!
    const res2 = makeResolver(3, 5);
    const pairUpdated = resolvePartSpace({ space: pairSpace, assembleUse: res2.assembleUse, previous: pairCold.value });
    assert.ok(pairUpdated.success);
    near(byPath(pairUpdated, ["left", "desk"]).translation.x, 7);
    near(byPath(pairUpdated, ["right", "desk"]).translation.x, 15);
    const pairFresh2 = resolvePartSpace({ space: pairSpace, assembleUse: makeResolver(3, 5).assembleUse });
    assert.deepEqual(pairUpdated, pairFresh2);
  });

  it("distinguishes a repeated template's nested space from an override with the same literal name", () => {
    const post: IAutoMoviePartUse = { part: {
      type: "leaf", element: {
        shape: { type: "box", width: 1, height: 1, depth: 1 },
        weight: { type: "measured", kg: 1 }, color: "#808080", roughness: 0.5,
      },
      ports: { mark: {
        accepts: "both", frame: { xyz: [{ dimension: "offset" }, 0, 0], xyzw: [0, 0, 0, 1] },
      } },
    } };
    const leaf = (offset: number): IAutoMoviePartSpace => ({
      type: "space", id: "bay", places: [{ name: "post", use: post, frame: frameAt(0) }],
      draw: { family: "bay", units: { offset: "m" }, fixed: { offset } },
    });
    const build = (offset: number): IAutoMoviePartSpace => ({
      type: "space", id: "site", places: [], children: [{
        name: "row", space: { type: "space", id: "shared", places: [], children: [
          { name: "b", frame: frameAt(0), space: leaf(0.125) },
        ] },
        repeat: {
          keys: ["a/b", "b", "__proto__"], relation: { type: "grid", columns: 3, stepX: 4, stepZ: 4 },
          byKey: { b: { space: leaf(offset) }, ["__proto__"]: { space: leaf(0.375) } },
        },
      }],
    });
    let previous: NonNullable<ReturnType<typeof resolvePartSpace>["value"]> | undefined;
    for (const offset of [0.25, 0.5, 0.25]) {
      const space = build(offset);
      const bound = bindPartSpaceQuantities(space);
      assert.deepEqual(bound.errors, []);
      assert.equal(bound.scopes.get(JSON.stringify(["row", null, "b"]))!.values.offset, 0.125);
      assert.equal(bound.scopes.get(JSON.stringify(["row", "b"]))!.values.offset, offset);
      assert.equal(bound.scopes.get(JSON.stringify(["row", "__proto__"]))!.values.offset, 0.375);
      const result = resolvePartSpace({ space, previous });
      assert.ok(result.success);
      assert.deepEqual(result, resolvePartSpace({ space }));
      assert.deepEqual(result.value.occurrences.map(({ path, compiled }) =>
        [path, compiled.ports.mark!.restFrame.translation.x]), [
        [["row", "a/b", "b", "post"], 0.125],
        [["row", "b", "post"], offset],
        [["row", "__proto__", "post"], 0.375],
      ]);
      previous = result.value;
    }
    const plain = { type: "space", id: "empty", places: [] } as const;
    const nested: IAutoMoviePartSpace = { ...plain, children: [{
      name: "row", scale: 2, space: { ...plain, children: [
        { name: "b", frame: frameAt(0), scale: 3, space: plain },
      ] }, repeat: { keys: ["a", "b"], relation: { type: "grid", columns: 2, stepX: 4, stepZ: 4 },
        byKey: { b: { space: plain } } },
    }] };
    const scaled: IAutoMoviePartSpace = { ...plain, children: [
      { name: "floor", space: nested, scale: 4, frame: frameAt(0) },
    ] };
    const cold = bindPartSpaceQuantities(scaled);
    const reused = bindPartSpaceQuantities(scaled, { previous: cold.pureScaleCache });
    for (const result of [cold, reused]) {
      assert.deepEqual(result.errors, []);
      assert.equal(result.scales.get(JSON.stringify(["floor", "row", null, "b"])), 24);
      assert.equal(result.scales.get(JSON.stringify(["floor", "row", "b"])), 8);
    }
  });

  it("derives the members of a ring from its count", () => {
    const origin = {
      xyz: [0, 0, 0] as readonly [number, number, number],
      xyzw: [0, 0, 0, 1] as readonly [number, number, number, number],
    };
    const postUse: IAutoMoviePartSpace["places"][number]["use"] = {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.4, height: 1, depth: 0.4 },
          weight: { type: "measured", kg: 5 },
          color: "#888888",
          roughness: 0.5,
        },
        ports: {},
      },
    };
    const dist = (
      a: { readonly x: number; readonly y: number; readonly z: number },
      b: { readonly x: number; readonly y: number; readonly z: number },
    ): number => hypotBinary64(a.x - b.x, a.y - b.y, a.z - b.z);

    // 1. Ring of 30 m radius derived from `count`: 60 members -> chord = 60 * sin(3 deg) = 3.1402 m;
    //    61 members also closes cleanly; each quantity in `draw.laws` is evaluated ONCE at N = 60 and 2N = 120.
    const buildRing = (count: number) => {
      let chordLawReads: number = 0;
      let stepLawReads: number = 0;
      const chordExpr = {
        operator: "*" as const,
        left: { operator: "*" as const, left: 2, right: { dimension: "radius" } },
        right: { function: "sin" as const, of: { dimension: "halfAngle" } },
      };
      const stepExpr = {
        operator: "/" as const,
        left: { dimension: "fullTurn" },
        right: { dimension: "count" },
      };
      const laws: Record<string, unknown> = {
        halfAngle: { operator: "/", left: { dimension: "stepAngle" }, right: 2 },
      };
      Object.defineProperty(laws, "stepAngle", {
        enumerable: true,
        get: () => (++stepLawReads, stepExpr),
      });
      Object.defineProperty(laws, "chord", {
        enumerable: true,
        get: () => (++chordLawReads, chordExpr),
      });
      const memberSpace: IAutoMoviePartSpace = {
        type: "space",
        id: "ring-member",
        draw: {
          family: "member",
          units: { span: "m" },
          fixed: { span: 1 },
        },
        places: [{
          name: "post",
          frame: origin,
          use: postUse,
        }],
        layout: {
          type: "environment",
          id: "bay-layout",
          entries: [{
            type: "place",
            id: "bay",
            content: {
              type: "mass",
              height: 0.5,
              finish: { color: "#aaaaaa" },
              outline: { type: "rectangle", x: 0, z: 0, width: { dimension: "span" }, depth: 0.4 },
            },
          }],
        },
      };
      const ringSpace: IAutoMoviePartSpace = {
        type: "space",
        id: `ring-${count}`,
        draw: {
          family: "ring",
          units: {
            count: "",
            radius: "m",
            fullTurn: "degrees",
            stepAngle: "degrees",
            halfAngle: "degrees",
            chord: "m",
          },
          fixed: { count, radius: 30, fullTurn: 360 },
          laws: laws as NonNullable<IAutoMoviePartSpace["draw"]>["laws"],
        },
        places: [],
        children: Array.from({ length: count }, (_, i) => {
          const angle = { operator: "*" as const, left: i, right: { dimension: "stepAngle" } };
          return {
            name: `m${i}`,
            frame: {
              type: "turns" as const,
              xyz: [
                { operator: "*" as const, left: { dimension: "radius" }, right: { function: "sin" as const, of: angle } },
                0,
                { operator: "*" as const, left: { dimension: "radius" }, right: { function: "cos" as const, of: angle } },
              ],
              turns: [{ axis: "y" as const, degrees: angle }],
            },
            bindings: { span: { dimension: "chord" } },
            space: memberSpace,
          };
        }),
      };
      const resolved = resolvePartSpace({ space: ringSpace });
      return { resolved, chordLawReads, stepLawReads };
    };

    // 60-member ring: chord = 60 * sin(3 deg) = 3.140157374576... m (~3.1402 m) and closes cleanly.
    const ring60 = buildRing(60);
    assert.ok(ring60.resolved.success);
    assert.equal(ring60.resolved.value.occurrences.length, 60);
    assert.equal(ring60.chordLawReads, 1);
    assert.equal(ring60.stepLawReads, 1);
    const expectedChord60 = 60 * sinBinary64((3 * Math.PI) / 180);
    assert.ok(Math.abs(expectedChord60 - 3.1402) < 1e-4);
    for (let i: number = 0; i < 60; ++i) {
      const curr = ring60.resolved.value.occurrences[i]!.worldFrame.translation;
      const next = ring60.resolved.value.occurrences[(i + 1) % 60]!.worldFrame.translation;
      near(dist(curr, next), expectedChord60);
      near(hypotBinary64(curr.x, curr.z), 30);
    }
    // Bound layout width of each bay equals the derived chord.
    const bay0 = ring60.resolved.value.layouts[0]!.layout.entries[0]!;
    assert.ok(bay0.type === "place" && bay0.content.type === "mass" && bay0.content.outline.type === "rectangle");
    near(bay0.content.outline.width, expectedChord60);

    // 61-member ring also closes cleanly with its own derived chord.
    const ring61 = buildRing(61);
    assert.ok(ring61.resolved.success);
    assert.equal(ring61.resolved.value.occurrences.length, 61);
    const expectedChord61 = 60 * sinBinary64(Math.PI / 61);
    for (let i: number = 0; i < 61; ++i) {
      const curr = ring61.resolved.value.occurrences[i]!.worldFrame.translation;
      const next = ring61.resolved.value.occurrences[(i + 1) % 61]!.worldFrame.translation;
      near(dist(curr, next), expectedChord61);
    }

    // 2N = 120 readers still evaluate each law in `draw.laws` exactly ONCE!
    const ring120 = buildRing(120);
    assert.ok(ring120.resolved.success);
    assert.equal(ring120.chordLawReads, 1);
    assert.equal(ring120.stepLawReads, 1);

    // 2. Draw by name/key, NEVER by index: houses along a street (6 to 9 m wide); removing one
    //    house MUST NOT redraw its neighbour.
    const houseTemplate: IAutoMoviePartSpace = {
      type: "space",
      id: "street-house",
      draw: {
        family: "house",
        units: { width: "m" },
        bands: {
          width: {
            minimum: 6,
            maximum: 9,
            unit: "m",
            source: { type: "estimate", reason: "street house frontage range" },
          },
        },
      },
      places: [{
        name: "corner",
        frame: { xyz: [{ dimension: "width" }, 0, 0], xyzw: [0, 0, 0, 1] },
        use: postUse,
      }],
    };
    const makeStreet = (names: readonly string[]): IAutoMoviePartSpace => ({
      type: "space",
      id: "street",
      seed: 4242,
      places: [],
      children: names.map((name, i) => ({
        name,
        frame: { xyz: [0, 0, i * 12], xyzw: [0, 0, 0, 1] },
        space: houseTemplate,
      })),
    });
    const fullStreet = resolvePartSpace({ space: makeStreet(["h0", "h1", "h2"]) });
    assert.ok(fullStreet.success);
    const widthOf = (res: ReturnType<typeof resolvePartSpace>, houseName: string): number =>
      res.value!.occurrences.find((o) => o.path[0] === houseName)!.worldFrame.translation.x;
    const w0 = widthOf(fullStreet, "h0");
    const w1 = widthOf(fullStreet, "h1");
    const w2 = widthOf(fullStreet, "h2");
    for (const w of [w0, w1, w2]) assert.ok(w >= 6 && w <= 9, `house width ${w} out of [6, 9]`);
    assert.ok(w0 !== w1 || w1 !== w2);

    // Remove h0: h1 and h2 keep their EXACT drawn widths!
    const prunedStreet = resolvePartSpace({ space: makeStreet(["h1", "h2"]) });
    assert.ok(prunedStreet.success);
    near(widthOf(prunedStreet, "h1"), w1);
    near(widthOf(prunedStreet, "h2"), w2);

    // 3. Cycle, wrong unit, and unknown name are reported with the exact path that reads them.
    const cycleRes = resolvePartSpace({
      space: {
        type: "space",
        id: "cycle-qty",
        draw: {
          family: "bad",
          units: { a: "m", b: "m" },
          laws: {
            a: { operator: "+", left: { dimension: "b" }, right: 1 },
            b: { operator: "+", left: { dimension: "a" }, right: 1 },
          },
        },
        places: [],
      },
    });
    assert.ok(!cycleRes.success);
    assert.ok(
      cycleRes.errors.some(
        (e) => e.segments[0] === "draw" && e.segments.includes("laws") && /cyclic/i.test(e.reason),
      ),
    );

    const unitAndUnknownRes = resolvePartSpace({
      space: {
        type: "space",
        id: "unit-unknown",
        draw: {
          family: "bad-reads",
          units: { span: "m", turn: "degrees" },
          fixed: { span: 4, turn: 30 },
        },
        places: [
          {
            name: "wrongUnitX",
            frame: { xyz: [{ dimension: "turn" }, 0, 0], xyzw: [0, 0, 0, 1] },
            use: postUse,
          },
          {
            name: "wrongUnitDeg",
            frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "y", degrees: { dimension: "span" } }] },
            use: postUse,
          },
          {
            name: "unknownQty",
            frame: { xyz: [{ dimension: "ghost" }, 0, 0], xyzw: [0, 0, 0, 1] },
            use: postUse,
          },
          {
            name: "validPost",
            frame: { xyz: [{ dimension: "span" }, 0, 0], xyzw: [0, 0, 0, 1] },
            use: postUse,
          },
        ],
      },
    });
    assert.ok(!unitAndUnknownRes.success && unitAndUnknownRes.value);
    assert.deepEqual(
      unitAndUnknownRes.errors.map((e) => [e.kind, e.segments.join("/")]),
      [
        ["range", "places/0/frame/xyz/0"],
        ["range", "places/1/frame/turns/0/degrees"],
        ["reference", "places/2/frame/xyz/0"],
      ],
    );
    // Valid sibling placement still stands at x = 4!
    assert.deepEqual(unitAndUnknownRes.value.occurrences.map((o) => o.path), [["validPost"]]);
    near(unitAndUnknownRes.value.occurrences[0]!.worldFrame.translation.x, 4);
  });

  it("orders riding child spaces and scopes inter-space links per occurrence", () => {
    const origin = {
      xyz: [0, 0, 0] as readonly [number, number, number],
      xyzw: [0, 0, 0, 1] as readonly [number, number, number, number],
    };
    const hullUse: IAutoMoviePartSpace["places"][number]["use"] = {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 4, height: 0.5, depth: 8 },
          weight: { type: "measured", kg: 500 },
          color: "#606060",
          roughness: 0.6,
        },
        ports: {
          deck: { frame: { xyz: [2, 0.8, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        },
      },
    };
    const carUse: IAutoMoviePartSpace["places"][number]["use"] = {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 2, height: 0.4, depth: 4 },
          weight: { type: "measured", kg: 200 },
          color: "#808080",
          roughness: 0.5,
        },
        ports: {
          floor: { frame: { xyz: [1, 0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        },
      },
    };
    const stationTemplate: IAutoMoviePartSpace = {
      type: "space",
      id: "station",
      places: [{ name: "kiosk", frame: origin, use: carUse }],
      links: [{ id: "gate", from: ["kiosk", "floor"], to: ["edge"], reach: 0.2, direction: "forward" }],
    };
    const cabinSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "cabin",
      places: [{ name: "seat", frame: origin, use: carUse }],
    };
    const trainSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "train",
      places: [{ name: "car", frame: origin, use: carUse }],
      children: [
        {
          name: "cabin",
          frame: { xyz: [1, 0.2, 0], xyzw: [0, 0, 0, 1] },
          ride: { part: ["car"], port: "floor" },
          space: cabinSpace,
        },
      ],
    };
    const rootSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "ferry-terminal",
      places: [{ name: "ferryHull", frame: origin, use: hullUse }],
      children: [
        {
          name: "train",
          frame: { xyz: [2, 0.8, 0], xyzw: [0, 0, 0, 1] },
          ride: { part: ["ferryHull"], port: "deck" },
          space: trainSpace,
        },
        {
          name: "stationA",
          frame: { xyz: [10, 0, 0], xyzw: [0, 0, 0, 1] },
          space: stationTemplate,
        },
        {
          name: "stationB",
          frame: { xyz: [30, 0, 0], xyzw: [0, 0, 0, 1] },
          space: stationTemplate,
        },
      ],
    };

    const res = resolvePartSpace({
      space: rootSpace,
      replacedPaths: [["ferryHull"]],
    });
    assert.ok(res.success);
    // 1. Riding places are emitted in topological parent-before-child order with replacement tracking (#8811).
    assert.ok(res.value.ridingPlaces);
    assert.deepEqual(
      res.value.ridingPlaces!.map((r) => ({ path: r.path, parentPath: r.parentPath, part: r.part, port: r.port, replaced: r.replaced })),
      [
        { path: ["train"], parentPath: null, part: ["ferryHull"], port: "deck", replaced: true },
        { path: ["train", "cabin"], parentPath: ["train"], part: ["train", "car"], port: "floor", replaced: false },
      ],
    );
    // Posing the riding chain under a 5-degree ferry heel moves (3.0, 1.0, 0) to (2.9014, 1.2577, 0).
    const heelRad = (5 * Math.PI) / 180;
    const nodes = res.value.ridingPlaces!.map((r) => ({
      id: r.path.join("/"),
      parent: r.parentPath ? r.parentPath.join("/") : null,
      part: r.part,
      port: r.port,
      restOffset: r.restOffset,
    }));
    const posed = AutoMovieGeometryEnvironment.poseRidingPlaces(nodes, (node) =>
      node.id === "train"
        ? {
            position: { x: 2 * cosBinary64(heelRad) - 0.8 * sinBinary64(heelRad), y: 2 * sinBinary64(heelRad) + 0.8 * cosBinary64(heelRad), z: 0 },
            rotation: { x: 0, y: 0, z: sinBinary64(heelRad / 2), w: cosBinary64(heelRad / 2) },
          }
        : environmentFrame({ x: 1, y: 0.2, z: 0 }),
    );
    const cabinOrigin = preparePoint(posed.get("train/cabin")!)({ x: 0, y: 0, z: 0 });
    near(cabinOrigin.x, 2.9014283515275784);
    near(cabinOrigin.y, 1.25766192633472);

    // 2. Repeated station occurrences emit distinct scoped links and never share a link (#8813).
    assert.deepEqual(
      res.value.links?.map((l) => ({ id: l.id, from: l.from, to: l.to })),
      [
        { id: "stationA/gate", from: ["stationA", "kiosk", "floor"], to: ["stationA", "edge"] },
        { id: "stationB/gate", from: ["stationB", "kiosk", "floor"], to: ["stationB", "edge"] },
      ],
    );

    // 3. Missing carrying port emits a reference finding while keeping valid sibling riding places intact.
    const badRide = resolvePartSpace({
      space: {
        ...rootSpace,
        children: [
          ...rootSpace.children!,
          {
            name: "brokenRider",
            frame: origin,
            ride: { part: ["ferryHull"], port: "missing-port" },
            space: cabinSpace,
          },
        ],
      },
    });
    assert.ok(!badRide.success && badRide.value);
    assert.ok(badRide.errors.some((e) => e.kind === "reference" && e.reason.includes("missing-port")));
    assert.equal(badRide.value.ridingPlaces?.length, 2);

    // A substitution changes the source of the space, while the ride still belongs to the group.
    const cabins = (part: string, port: string): IAutoMoviePartSpace => ({
      ...rootSpace, children: [rootSpace.children![0]!, {
        name: "row", space: cabinSpace, ride: { part: [part], port },
        repeat: {
          keys: ["fore", "aft"], relation: { type: "grid", columns: 2, stepX: 3, stepZ: 1 },
          byKey: { aft: { space: stationTemplate } },
        },
      }],
    });
    for (const field of ["part", "port"] as const) {
      const broken = field === "port" ? cabins("ferryHull", "missing") : cabins("missing", "deck");
      const failed = AutoMovieGeometryModel.resolvePartSpace({ space: broken });
      assert.ok(!failed.success && failed.value);
      assert.deepEqual(failed.value.ridingPlaces, badRide.value.ridingPlaces);
      assert.deepEqual(failed.errors.map(({ kind, segments }) => [kind, segments]), [
        ["reference", ["children", 1, "ride", field]],
        ["reference", ["children", 1, "ride", field]],
      ]);
      if (field === "part") {
        assert.match(failed.errors[0]!.reason, /row\/fore/);
        assert.match(failed.errors[1]!.reason, /row\/aft/);
      } else assert.deepEqual(failed.errors[0], failed.errors[1]);
      const space = cabins("ferryHull", "deck");
      const fixed = AutoMovieGeometryModel.resolvePartSpace({ space, previous: failed.value });
      assert.ok(fixed.success);
      assert.deepEqual(fixed.value.ridingPlaces?.filter(({ path }) => path[0] === "row").map(({ path }) => path),
        [["row", "fore"], ["row", "aft"]]);
      assert.deepEqual(fixed, AutoMovieGeometryModel.resolvePartSpace({ space }));
      assert.deepEqual(AutoMovieGeometryModel.resolvePartSpace({ space: broken, previous: fixed.value }), failed);
    }
  });

  it("resolves space stations with focus orientation, published site anchors and clear-area solid overlaps (#8809)", () => {
    const deskPart = {
      type: "leaf" as const,
      element: {
        shape: { type: "box" as const, width: 1.0, height: 0.75, depth: 0.6 },
        color: "#8a6d4b",
        roughness: 0.6,
        weight: { type: "measured" as const, kg: 15 },
      },
      ports: {
        front: { frame: { xyz: [0, 0, 0.3] as [number, number, number], xyzw: [0, 0, 0, 1] as [number, number, number, number] }, accepts: "both" as const },
      },
    };
    const cratePart = {
      type: "leaf" as const,
      element: {
        shape: { type: "box" as const, width: 0.4, height: 0.4, depth: 0.4 },
        color: "#606060",
        roughness: 0.7,
        weight: { type: "measured" as const, kg: 5 },
      },
      ports: {},
    };
    const cleanSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "office",
      places: [
        { name: "desk", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, use: { part: deskPart } },
        { name: "focal", frame: { xyz: [3, 0, 0.3], xyzw: [0, 0, 0, 1] }, use: { part: cratePart } },
      ],
      stations: [
        {
          id: "serve",
          anchor: ["desk", "front"],
          focus: ["focal"],
          approach: { x: 0, y: 0, z: 0.9 },
          use: { x: 0, y: 0, z: 0.6 },
          leave: { x: 0, y: 0, z: 1.1 },
          clearArea: { width: 0.5, depth: 0.5, height: 1.8, offset: { x: 0, y: 0, z: 0.9 } },
        },
      ],
    };
    const clean = resolvePartSpace({ space: cleanSpace });
    assert.ok(clean.success, JSON.stringify(clean.success ? null : clean.errors));
    assert.equal(clean.value.stations?.length, 1);
    const st = clean.value.stations![0]!;
    assert.deepEqual(st.path, ["serve"]);
    assert.equal(st.overlaps.length, 0);
    // Focus is at +X from desk/front -> station +Z faces +X, so local z=0.9 approach lies at x=0.9, z=0.3.
    near(st.sites.approach.position.x, 0.9);
    near(st.sites.approach.position.z, 0.3);
    assert.deepEqual(
      clean.value.stationAnchors?.map((a) => a.path),
      [["serve", "approach"], ["serve", "use"], ["serve", "leave"]],
    );

    // Placing a blocking crate inside the station's clear area reports overlap without moving any placement.
    const blocked = resolvePartSpace({
      space: {
        ...cleanSpace,
        places: [
          ...cleanSpace.places,
          { name: "blocker", frame: { xyz: [0.9, 0.2, 0.3], xyzw: [0, 0, 0, 1] }, use: { part: cratePart } },
        ],
      },
    });
    assert.equal(blocked.success, false);
    assert.ok(blocked.value !== null);
    assert.ok(blocked.errors.some((e) => e.kind === "conflict" && e.reason.includes("overlaps")));
    assert.ok(blocked.value.stations![0]!.overlaps.some((o) => o.solidId.startsWith("blocker:") && o.depth > 0));
    const blockerOcc = blocked.value.occurrences.find((o) => o.path[0] === "blocker");
    assert.ok(blockerOcc !== undefined);
    near(blockerOcc.worldFrame.translation.x, 0.9);
  });

  it("uses one house at two scales", () => {
    const MINIATURE: number = 1 / 87;
    const GIANT: number = 20;
    const quarterTurnY = prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const parentFrame: IAutoMoviePartDeclaredFrame = {
      xyz: [10, 1, -5],
      xyzw: [quarterTurnY.x, quarterTurnY.y, quarterTurnY.z, quarterTurnY.w],
    };
    const whiteLight = { r: 1, g: 1, b: 1, a: null, hex: "#ffffff" } as const;

    const makeBoxPart = (w: number, h: number, d: number) => ({
      type: "leaf" as const,
      element: {
        shape: { type: "box" as const, width: w, height: h, depth: d },
        color: "#808080",
        roughness: 0.6,
        weight: { type: "density" as const, kgPerM3: 600 },
      },
      ports: {
        mount: {
          frame: { xyz: [0, 0, 0] as [number, number, number], xyzw: [0, 0, 0, 1] as [number, number, number, number] },
          accepts: "both" as const,
        },
        top: {
          frame: { xyz: [0, h, 0] as [number, number, number], xyzw: [0, 0, 0, 1] as [number, number, number, number] },
          accepts: "both" as const,
        },
      },
    });

    const makeHouse = (f: number): IAutoMoviePartSpace => ({
      type: "space",
      id: "house",
      layout: {
        type: "environment",
        id: "plan",
        entries: [
          {
            type: "place",
            id: "wing",
            content: {
              type: "building",
              wallThickness: 0.2 * f,
              slabThickness: 0.1 * f,
              finish: { color: "#ffffff" },
              levels: [
                {
                  id: "ground",
                  height: 2.8 * f,
                  rooms: [
                    { id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 4 * f, depth: 4 * f } },
                    { id: "bar", outline: { type: "rectangle", x: 4 * f, z: 0, width: 4 * f, depth: 4 * f } },
                  ],
                  openings: [
                    {
                      id: "door",
                      kind: "door",
                      wall: { from: "hall", to: "bar" },
                      fill: { type: "void", width: 0.9 * f, height: 2.0 * f },
                    },
                  ],
                },
              ],
            },
          },
          {
            type: "place",
            id: "ceilingLamp",
            place: { offset: { x: 2 * f, y: 10 * f, z: 2 * f } },
            content: {
              type: "light",
              light: {
                type: "point",
                color: whiteLight,
                intensity: 100,
                range: 0,
              },
            },
          },
          {
            type: "place",
            id: "porchLamp",
            place: { offset: { x: 0, y: 3 * f, z: 0 } },
            content: {
              type: "light",
              light: {
                type: "point",
                color: whiteLight,
                intensity: 80,
                range: 10 * f,
                shadow: {
                  mapSize: 1024,
                  bias: 0.001,
                  normalBias: 0.02 * f,
                  near: 0.1 * f,
                  far: 10 * f,
                  sourceSize: 0.15 * f,
                },
              },
            },
          },
          {
            type: "place",
            id: "entrySpot",
            place: { offset: { x: 2 * f, y: 2.5 * f, z: 2 * f } },
            content: {
              type: "light",
              light: {
                type: "spot",
                color: whiteLight,
                intensity: 200,
                range: 12 * f,
                coneAngle: 45,
                innerConeAngle: 20,
              },
            },
          },
          {
            type: "place",
            id: "windowPanel",
            place: { offset: { x: 4 * f, y: 1.5 * f, z: 2 * f } },
            content: {
              type: "light",
              light: {
                type: "area",
                color: whiteLight,
                intensity: 50,
                width: 2 * f,
                height: 1 * f,
              },
            },
          },
          {
            type: "place",
            id: "deck",
            place: { offset: { x: 1 * f, y: 0, z: 5 * f } },
            content: {
              type: "object",
              model: {
                part: { type: "reference", target: "part-model", id: "deckModel" },
                ...(f !== 1 ? { scale: f } : {}),
              },
            },
          },
        ],
      },
      places: [
        {
          name: "table",
          frame: { xyz: [1 * f, 0, 1 * f], xyzw: [0, 0, 0, 1] },
          use: { part: makeBoxPart(0.8 * f, 0.75 * f, 0.6 * f) },
        },
        {
          name: "cart",
          along: { way: "track", rest: 2 * f },
          use: { part: makeBoxPart(0.5 * f, 0.4 * f, 0.5 * f) },
        },
        {
          name: "stools",
          frame: { xyz: [2 * f, 0, 1 * f], xyzw: [0, 0, 0, 1] },
          use: {
            part: makeBoxPart(0.3 * f, 0.45 * f, 0.3 * f),
            copies: [
              { key: "left", frame: { xyz: [-0.5 * f, 0, 0], xyzw: [0, 0, 0, 1] } },
              { key: "right", frame: { xyz: [0.5 * f, 0, 0], xyzw: [0, 0, 0, 1] } },
            ],
          },
        },
      ],
      openings: [
        {
          path: ["wing", "ground", "door"],
          use: { part: makeBoxPart(0.9 * f, 2.0 * f, 0.04 * f) },
          mount: "mount",
          cut: [
            [-0.45 * f, 0],
            [0.45 * f, 0],
            [0.45 * f, 2.0 * f],
            [-0.45 * f, 2.0 * f],
          ],
          controls: [],
        },
      ],
      ways: [
        {
          id: "track",
          way: {
            points: [
              { x: 0, y: 0, z: 2 * f },
              { x: 6 * f, y: 0, z: 2 * f },
            ],
            join: "straight",
          },
          stops: [{ id: "mid", at: 4 * f, place: "table" }],
        },
      ],
      links: [
        {
          id: "hallway",
          from: ["wing", "ground", "hall"],
          to: ["wing", "ground", "bar"],
          reach: 0.5 * f,
          width: 0.9 * f,
          height: 2.0 * f,
          duration: 1.5,
        },
      ],
      stations: [
        {
          id: "entry",
          anchor: ["table"],
          approach: { x: 0, y: 0, z: 0.8 * f },
          use: { x: 0, y: 0, z: 0.5 * f },
          leave: { x: 0, y: 0, z: 1.0 * f },
          clearArea: { width: 0.6 * f, depth: 0.6 * f, height: 1.8 * f, offset: { x: 0, y: 0, z: 0.8 * f } },
        },
      ],
      children: [
        {
          name: "lampPost",
          frame: { xyz: [3 * f, 0, 3 * f], xyzw: [0, 0, 0, 1] },
          scale: 0.5,
          space: {
            type: "space",
            id: "nestedPost",
            places: [
              {
                name: "bulb",
                frame: { xyz: [0, 2 * f, 0], xyzw: [0, 0, 0, 1] },
                use: {
                  part: makeBoxPart(0.2 * f, 0.2 * f, 0.2 * f),
                  scale: 2,
                },
              },
            ],
          },
        },
      ],
    });

    const baseHouse = makeHouse(1);
    const parentSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "studio",
      places: [],
      children: [
        { name: "full", frame: parentFrame, space: baseHouse },
        { name: "mini", frame: parentFrame, scale: MINIATURE, space: baseHouse },
        { name: "giant", frame: parentFrame, scale: GIANT, space: baseHouse },
      ],
    };

    // Idempotency: binding a scaled space twice never double-scales.
    const boundOnce = bindPartSpaceQuantities(parentSpace);
    assert.equal(boundOnce.errors.length, 0);
    near(boundOnce.scales.get(JSON.stringify(["mini"]))!, MINIATURE);
    near(boundOnce.scales.get(JSON.stringify(["mini", "lampPost"]))!, MINIATURE * 0.5);
    near(boundOnce.scales.get(JSON.stringify(["giant"]))!, GIANT);
    near(boundOnce.scales.get(JSON.stringify(["giant", "lampPost"]))!, GIANT * 0.5);
    const boundTwice = bindPartSpaceQuantities(boundOnce.space);
    assert.equal(boundTwice.errors.length, 0);
    assert.equal(boundTwice.space, boundOnce.space);
    assert.equal(boundTwice.scales.size, 0);

    // Resolve via public AutoMovieGeometryModel.resolvePartSpace.
    const resolved = AutoMovieGeometryModel.resolvePartSpace({ space: parentSpace });
    if (!resolved.success) assert.fail(JSON.stringify(resolved.errors));
    const resolvedSpace = resolved.value;

    // Compare each scaled child against an explicitly resized house declaration.
    for (const [childName, factor] of [
      ["mini", MINIATURE],
      ["giant", GIANT],
    ] as const) {
      const explicit = AutoMovieGeometryModel.resolvePartSpace({
        space: {
          type: "space",
          id: "explicit",
          places: [],
          children: [{ name: childName, frame: parentFrame, space: makeHouse(factor) }],
        },
      });
      if (!explicit.success) assert.fail(JSON.stringify(explicit.errors));
      const explicitSpace = explicit.value;

      const scaledOccs = resolvedSpace.occurrences.filter((o) => o.path[0] === childName);
      const explicitOccs = explicitSpace.occurrences;
      assert.deepEqual(
        scaledOccs.map((o) => o.path),
        explicitOccs.map((o) => o.path),
      );
      for (let i = 0; i < scaledOccs.length; ++i) {
        const sOcc = scaledOccs[i]!;
        const eOcc = explicitOccs[i]!;
        near(sOcc.worldFrame.translation.x, eOcc.worldFrame.translation.x);
        near(sOcc.worldFrame.translation.y, eOcc.worldFrame.translation.y);
        near(sOcc.worldFrame.translation.z, eOcc.worldFrame.translation.z);
        // Nested bulb has child.scale (factor * 0.5) * use.scale (2) = factor.
        near(sOcc.scale ?? 1, factor);
      }

      // Opening cut, wall thickness, mount frame and effective scale match explicitly resized house.
      const scaledOpen = resolvedSpace.openings.find((o) => o.path[0] === childName)!;
      const explicitOpen = explicitSpace.openings[0]!;
      assert.deepEqual(scaledOpen.path, explicitOpen.path);
      near(scaledOpen.wallThickness, 0.2 * factor);
      near(scaledOpen.cut[2]![1], 2.0 * factor); // 2.0 m door -> 22.99 mm at 1/87, 40 m at 20x
      near(scaledOpen.worldFrame.translation.x, explicitOpen.worldFrame.translation.x);
      near(scaledOpen.worldFrame.translation.y, explicitOpen.worldFrame.translation.y);
      near(scaledOpen.worldFrame.translation.z, explicitOpen.worldFrame.translation.z);
      near(scaledOpen.scale ?? 1, factor);

      // Parent origin translation [10, 1, -5] is preserved on layout frame while local deck/lights scale.
      const scaledLayout = resolvedSpace.layouts.find((l) => l.path[0] === childName)!.layout;
      near(scaledLayout.frame!.position.x, 10);
      near(scaledLayout.frame!.position.y, 1);
      near(scaledLayout.frame!.position.z, -5);

      // Embedded layout part-use ("deck") received composed scale factor.
      const deckEntry = scaledLayout.entries.find((e) => e.id === "deck");
      assert.ok(deckEntry && deckEntry.type === "place" && deckEntry.content.type === "object");
      assert.ok("part" in deckEntry.content.model);
      near(deckEntry.content.model.scale ?? 1, factor);

      // Links scale reach/width/height while keeping duration (seconds) invariant.
      const scaledLink = resolvedSpace.links!.find((l) => l.id === `${childName}/hallway`)!;
      near(scaledLink.reach!, 0.5 * factor);
      near(scaledLink.width!, 0.9 * factor);
      near(scaledLink.height!, 2.0 * factor);
      assert.equal(scaledLink.duration, 1.5);

      // Ways and deferred stations scale their local metre lengths and clear areas.
      const scaledWay = resolvedSpace.ways!.find((w) => w.path[0] === childName)!;
      near(scaledWay.track.length, 6 * factor);
      const scaledDeferred = resolvedSpace.deferredStations!.find(
        (d) => d.spacePath[0] === childName,
      )!;
      near(scaledDeferred.stations[0]!.approach!.z, 0.8 * factor);
      near(scaledDeferred.stations[0]!.clearArea!.width, 0.6 * factor);

      // Emitted light frames and photometry through environmentLayout + environmentLights.
      const envState = environmentLayout(
        {
          source: scaledLayout,
          scope: [],
          models: { next: new Map() },
          unavailable: ["deck"],
        },
        () => "",
        () => {},
      );
      const ceiling = envState.lights.find((l) => l.light.id === "ceilingLamp")!.light;
      assert.equal(ceiling.type, "point");
      assert.equal(ceiling.intensity, 100);
      assert.equal(ceiling.range, 0);
      const localDist = ceiling.transform.translation.y - 1;
      near(localDist, 10 * factor);
      // 10 m -> 10/87 m (~0.11494 m > 0.1 m clamp) and 200 m: fixed candela inverse-square ratio.
      const illuminanceRatio = (10 * 10) / (localDist * localDist);
      assert.ok(
        Math.abs(illuminanceRatio / (1 / (factor * factor)) - 1) < 1e-12,
        `expected ${1 / (factor * factor)}, got ${illuminanceRatio}`,
      );

      const porch = envState.lights.find((l) => l.light.id === "porchLamp")!.light;
      assert.equal(porch.type, "point");
      assert.equal(porch.intensity, 80);
      near(porch.range, 10 * factor);
      assert.ok(porch.shadow);
      assert.equal(porch.shadow.mapSize, 1024);
      assert.equal(porch.shadow.bias, 0.001);
      near(porch.shadow.normalBias, 0.02 * factor);
      near(porch.shadow.near, 0.1 * factor);
      near(porch.shadow.far, 10 * factor);
      near(porch.shadow.sourceSize!, 0.15 * factor);

      const spot = envState.lights.find((l) => l.light.id === "entrySpot")!.light;
      assert.equal(spot.type, "spot");
      assert.equal(spot.intensity, 200);
      assert.equal(spot.coneAngle, 45);
      assert.equal(spot.innerConeAngle, 20);
      near(spot.range, 12 * factor);

      const area = envState.lights.find((l) => l.light.id === "windowPanel")!.light;
      assert.equal(area.type, "area");
      assert.equal(area.intensity, 50);
      near(area.width, 2 * factor);
      near(area.height, 1 * factor);
    }

    // Incremental previous scale-only edit and undo: unchanged scaled sibling has zero frame reads and zero re-assemblies.
    let giantFrameReads = 0;
    const miniChild: IAutoMoviePartSpace.IChildFramed = {
      name: "mini",
      frame: parentFrame,
      scale: MINIATURE,
      space: baseHouse,
    };
    const giantChild: IAutoMoviePartSpace.IChildFramed = {
      name: "giant",
      get frame(): IAutoMoviePartDeclaredFrame {
        ++giantFrameReads;
        return parentFrame;
      },
      scale: GIANT,
      space: baseHouse,
    };
    const first = resolvePartSpace({
      space: { type: "space", id: "inc", places: [], children: [miniChild, giantChild] },
    });
    assert.ok(first.success);
    assert.ok(giantFrameReads > 0);
    const firstGiantGeom = first.value.occurrences.find((o) => o.path[0] === "giant")!.compiled
      .scene.parts[0]!.geometry;
    giantFrameReads = 0;
    const edited = resolvePartSpace({
      space: {
        type: "space",
        id: "inc",
        places: [],
        children: [{ ...miniChild, scale: 1 / 50 }, giantChild],
      },
      previous: first.value,
    });
    assert.ok(edited.success);
    assert.equal(
      giantFrameReads,
      0,
      "unchanged giant sibling must not re-read frame on mini scale edit",
    );
    assert.equal(
      edited.value.occurrences.find((o) => o.path[0] === "giant")!.compiled.scene.parts[0]!
        .geometry,
      firstGiantGeom,
    );
    const freshEdited = resolvePartSpace({
      space: {
        type: "space",
        id: "inc",
        places: [],
        children: [{ ...miniChild, scale: 1 / 50 }, giantChild],
      },
    });
    assert.ok(freshEdited.success);
    assert.deepEqual(
      edited.value.occurrences.map((o) => [o.path, o.worldFrame.translation, o.scale]),
      freshEdited.value.occurrences.map((o) => [o.path, o.worldFrame.translation, o.scale]),
    );
    // Undo back to MINIATURE matches `first` bit-for-bit while keeping giant untouched.
    giantFrameReads = 0;
    const undone = resolvePartSpace({
      space: { type: "space", id: "inc", places: [], children: [miniChild, giantChild] },
      previous: edited.value,
    });
    assert.ok(undone.success);
    assert.equal(giantFrameReads, 0);
    assert.equal(
      undone.value.occurrences.find((o) => o.path[0] === "giant")!.compiled.scene.parts[0]!
        .geometry,
      firstGiantGeom,
    );
    assert.deepEqual(
      undone.value.occurrences.map((o) => [o.path, o.worldFrame.translation, o.scale]),
      first.value.occurrences.map((o) => [o.path, o.worldFrame.translation, o.scale]),
    );

    // Compiler-stripped reference fallback via `scaleOf(path)` publishes occurrence & opening scale.
    const stripped = resolvePartSpace({
      space: { type: "space", id: "stripped", places: [], children: [{ name: "a", frame: parentFrame, space: baseHouse }] },
      scaleOf: (path) => (path[0] === "a" ? MINIATURE : undefined),
    });
    assert.ok(stripped.success);
    for (const occ of stripped.value.occurrences) near(occ.scale ?? 1, MINIATURE);
    near(stripped.value.openings[0]!.scale ?? 1, MINIATURE);

    // Invalid scales (0, -1, NaN, Infinity) emit range findings and omit only the invalid child.
    const badScales = [0, -1, Number.NaN, Number.POSITIVE_INFINITY] as const;
    const withBad = resolvePartSpace({
      space: {
        type: "space",
        id: "mixed",
        places: [],
        children: [
          ...badScales.map((bad, idx) => ({
            name: `bad${idx}`,
            frame: parentFrame,
            scale: bad,
            space: baseHouse,
          })),
          { name: "good", frame: parentFrame, scale: MINIATURE, space: baseHouse },
        ],
      },
    });
    assert.equal(withBad.success, false);
    assert.ok(withBad.value !== null);
    for (let idx = 0; idx < badScales.length; ++idx) {
      assert.ok(
        withBad.errors.some(
          (e) =>
            e.kind === "range" &&
            e.segments.length === 3 &&
            e.segments[0] === "children" &&
            e.segments[1] === idx &&
            e.segments[2] === "scale",
        ),
        `missing range finding for invalid scale at children/${idx}/scale`,
      );
    }
    assert.ok(withBad.value.occurrences.every((o) => o.path[0] === "good"));
    assert.ok(withBad.value.occurrences.length > 0);

    // Pre-binding an invalid child (as Compiler `bindPartSpace` does before `resolvePartSpace`)
    // emits each error once without duplicating findings or leaking the invalid child.
    const nestedBadSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "preBoundBad",
      places: [],
      children: [
        { name: "badRoot", frame: parentFrame, scale: -1, space: baseHouse },
        {
          name: "scaledParent",
          frame: parentFrame,
          scale: 2,
          space: {
            type: "space",
            id: "inner",
            places: [],
            children: [
              { name: "badNested", frame: parentFrame, scale: 0, space: baseHouse },
              { name: "okNested", frame: parentFrame, scale: 0.5, space: baseHouse },
            ],
          },
        },
      ],
    };
    const preBoundBad = bindPartSpaceQuantities(nestedBadSpace);
    assert.equal(preBoundBad.errors.length, 2);
    const resolvedPreBoundBad = resolvePartSpace({ space: preBoundBad.space });
    assert.ok(resolvedPreBoundBad.success);
    assert.ok(
      resolvedPreBoundBad.value.occurrences.every(
        (o) => o.path[0] === "scaledParent" && o.path[1] === "okNested",
      ),
    );
    assert.ok(resolvedPreBoundBad.value.occurrences.length > 0);

    // Repeated child space with `span` preserves member count across scales without binary64 drift.
    const repeatSpan = (factor: number): IAutoMoviePartSpace => ({
      type: "space",
      id: "repHost",
      places: [],
      children: [
        {
          name: "row",
          scale: factor,
          repeat: {
            span: { length: 10, spacing: 2 },
            relation: { type: "grid", columns: 5, stepX: 2, stepZ: 2 },
          },
          space: {
            type: "space",
            id: "bay",
            places: [
              {
                name: "post",
                frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] },
                use: { part: makeBoxPart(0.2, 2, 0.2) },
              },
            ],
          },
        },
      ],
    });
    for (const factor of [1, MINIATURE, GIANT] as const) {
      const repRes = resolvePartSpace({ space: repeatSpan(factor) });
      assert.ok(repRes.success);
      assert.equal(repRes.value.occurrences.length, 5);
      // Grid stepX=2 is in parent frame (not scaled by child.scale), local post x=1 scales by factor.
      near(repRes.value.occurrences[1]!.worldFrame.translation.x, 2 + 1 * factor);
    }

    // `placedModelPath` isolates same part-model reference at different scales (reorder & undo).
    const plainRef: IAutoMoviePartUse = {
      part: { type: "reference", target: "part-model", id: "deckModel" },
    };
    const scale1Ref: IAutoMoviePartUse = { ...plainRef, scale: 1 };
    const scale2Ref: IAutoMoviePartUse = { ...plainRef, scale: 2 };
    const kPlain = placedModelPath("owner", plainRef).join("/");
    const k1 = placedModelPath("owner", scale1Ref).join("/");
    const k2 = placedModelPath("owner", scale2Ref).join("/");
    assert.notEqual(k1, k2);
    assert.notEqual(kPlain, k2);
    assert.equal(placedModelPath("owner", { ...plainRef, scale: 2 }).join("/"), k2);
    assert.equal(placedModelPath("owner", { ...plainRef, scale: 1 }).join("/"), k1);

    // Direct `environmentLights` scale parameter preserves directional angular sourceSize and scales metric shadow bounds.
    const dirSource: IAutoMovieEnvironmentDeclaration = {
      type: "environment",
      id: "sunTest",
      entries: [
        {
          type: "place",
          id: "sun",
            content: {
              type: "light",
              light: {
                type: "directional",
                color: whiteLight,
                intensity: 100000,
                shadow: {
                  mapSize: 2048,
                  bias: 0.0005,
                  normalBias: 0.01,
                  near: 1,
                  far: 100,
                  sourceSize: 0.53,
                  directional: {
                    anchor: { x: 1, y: 2, z: 3 },
                    left: -10,
                    right: 10,
                    bottom: -10,
                    top: 10,
                  },
                },
              },
            },
          },
        ],
      };
    const dirState = environmentLayout(
      { source: dirSource, scope: [], models: { next: new Map() }, unavailable: [] },
      () => "",
      () => {},
      true,
    );
    environmentLights(dirSource, dirState, () => {}, (id) => id, MINIATURE);
    assert.equal(dirState.lights.length, 1);
    const sun = dirState.lights[0]!.light;
    assert.equal(sun.type, "directional");
    assert.equal(sun.intensity, 100000);
    assert.ok(sun.shadow);
    assert.equal(sun.shadow.sourceSize, 0.53);
    assert.equal(sun.shadow.bias, 0.0005);
    assert.equal(sun.shadow.mapSize, 2048);
    near(sun.shadow.normalBias, 0.01 * MINIATURE);
    near(sun.shadow.near, 1 * MINIATURE);
    near(sun.shadow.far, 100 * MINIATURE);
    assert.ok(sun.shadow.directional);
    near(sun.shadow.directional.anchor.x, 1 * MINIATURE);
    near(sun.shadow.directional.left, -10 * MINIATURE);
    near(sun.shadow.directional.top, 10 * MINIATURE);
  });

  it("scales furnishing rows, literal override names, and bare void openings cleanly (#8814)", () => {
    const lockerUse: IAutoMoviePartUse = {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.4, height: 1.8, depth: 0.4 },
          color: "#778899",
          roughness: 0.5,
          weight: { type: "density", kgPerM3: 700 },
        },
        ports: {},
      },
    };
    const roomSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "lockerRoom",
      places: [],
      layout: {
        type: "environment",
        id: "lockerPlan",
        entries: [
          {
            type: "place",
            id: "shell",
            content: {
              type: "building",
              wallThickness: 0.2,
              slabThickness: 0.1,
              finish: { color: "#ffffff" },
              levels: [
                {
                  id: "ground",
                  height: 3,
                  rooms: [
                    { id: "bay", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 } },
                  ],
                  openings: [
                    {
                      id: "bareVoid",
                      kind: "door",
                      wall: { from: "bay", to: null, edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } } },
                      along: { align: "start", own: "start", offset: 1 },
                      fill: { type: "void", width: 0.9, height: 2.0 },
                    },
                    {
                      id: "installedDoor",
                      kind: "door",
                      wall: { from: "bay", to: null, edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } } },
                      along: { align: "end", own: "end", offset: -1 },
                      fill: { type: "void", width: 0.9, height: 2.0 },
                    },
                    {
                      id: "modelOpening",
                      kind: "window",
                      wall: { from: "bay", to: null, edge: { from: { x: 0, z: 4 }, to: { x: 6, z: 4 } } },
                      fill: {
                        type: "model",
                        model: { part: { type: "reference", target: "part-model", id: "winModel" } },
                      },
                    },
                  ],
                },
              ],
            },
          },
          {
            type: "place",
            id: "lockers",
            content: {
              type: "furnishing",
              room: { type: "size", width: 6, depth: 4 },
              rows: [
                {
                  id: "bank",
                  wall: "north",
                  gap: 0.1,
                  aisle: 0.5,
                  keys: ["a", "b"],
                  pieces: [
                    {
                      id: "locker",
                      model: lockerUse,
                      relation: { type: "at", at: { x: 0, z: 0 } },
                    },
                  ],
                },
              ],
              overrides: {
                part: { type: "at", at: { x: 1, z: 0.5 }, heading: 45, elevation: 0.2 },
                copies: { type: "at", at: { x: -1, z: 0.25 }, heading: 90, elevation: 0.1 },
                seed: { type: "at", at: { x: 0.5, z: -0.5 }, heading: 180, elevation: 0.3 },
                rotation: { type: "at", at: { x: 2, z: 1 }, heading: 270, elevation: 0.4 },
                w: { type: "at", at: { x: -2, z: -1 }, heading: 30, elevation: 0.5 },
              },
            },
          },
        ],
      },
      openings: [
        {
          path: ["shell", "ground", "installedDoor"],
          use: {
            part: {
              type: "leaf",
              element: {
                shape: { type: "box", width: 0.9, height: 2.0, depth: 0.04 },
                color: "#886644",
                roughness: 0.6,
                weight: { type: "density", kgPerM3: 600 },
              },
              ports: {
                mount: {
                  frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
                  accepts: "both",
                },
              },
            },
          },
          mount: "mount",
          cut: [
            [-0.45, 0],
            [0.45, 0],
            [0.45, 2.0],
            [-0.45, 2.0],
          ],
          controls: [],
        },
      ],
    };

    const resolved = resolvePartSpace({
      space: {
        type: "space",
        id: "host",
        places: [],
        children: [
          {
            name: "double",
            frame: { xyz: [5, 0, 0], xyzw: [0, 0, 0, 1] },
            scale: 2,
            space: roomSpace,
          },
        ],
      },
    });
    if (!resolved.success) assert.fail(JSON.stringify(resolved.errors));
    const layout = resolved.value.layouts[0]!.layout;
    near(layout.frame!.position.x, 5);

    // Bare void opening scales width/height (0.9x2.0 -> 1.8x4.0) matching the separate installed opening,
    // and model fill gets scale 2.
    const shell = layout.entries.find((e) => e.id === "shell");
    assert.ok(shell && shell.type === "place" && shell.content.type === "building");
    const openings = shell.content.levels[0]!.openings!;
    const bareVoid = openings.find((o) => o.id === "bareVoid")!;
    assert.equal(bareVoid.fill.type, "void");
    near(bareVoid.fill.width, 1.8);
    near(bareVoid.fill.height, 4.0);
    const installedOpen = resolved.value.openings[0]!;
    near(installedOpen.cut[1]![0] - installedOpen.cut[0]![0], bareVoid.fill.width);
    near(installedOpen.cut[2]![1] - installedOpen.cut[0]![1], bareVoid.fill.height);
    near(installedOpen.scale ?? 1, 2);
    const modelOpening = openings.find((o) => o.id === "modelOpening")!;
    assert.equal(modelOpening.fill.type, "model");
    assert.ok("part" in modelOpening.fill.model);
    near(modelOpening.fill.model.scale ?? 1, 2);

    // Furnishing row scales gap (0.1 -> 0.2), aisle (0.5 -> 1.0), and locker model scale (2 -> 0.8 m each,
    // so two lockers + 0.2 m gap span 1.8 m with 1.0 m pitch).
    const lockers = layout.entries.find((e) => e.id === "lockers");
    assert.ok(lockers && lockers.type === "place" && lockers.content.type === "furnishing");
    const row0 = lockers.content.rows![0]!;
    near(row0.gap!, 0.2);
    near(row0.aisle!, 1.0);
    const lockerModel = row0.pieces[0]!.model;
    assert.ok("part" in lockerModel);
    near(lockerModel.scale ?? 1, 2);
    const scaledLockerWidth = 0.4 * lockerModel.scale!;
    const scaledPitch = scaledLockerWidth + row0.gap!;
    const scaledTotalSpan = 2 * scaledLockerWidth + row0.gap!;
    near(scaledPitch, 1.0);
    near(scaledTotalSpan, 1.8);

    // Literal override keys (`part`, `copies`, `seed`, `rotation`, `w`) stay intact as data keys
    // and scale their coordinates/elevations by 2 while keeping headings in degrees unchanged.
    const overrides = lockers.content.overrides!;
    assert.equal("scale" in overrides, false);
    assert.deepEqual(Object.keys(overrides).sort((a, b) => a.localeCompare(b)), [
      "copies",
      "part",
      "rotation",
      "seed",
      "w",
    ]);
    near(overrides.part!.at.x, 2);
    near(overrides.part!.at.z, 1);
    assert.equal(overrides.part!.heading, 45);
    near(overrides.part!.elevation!, 0.4);
    near(overrides.copies!.at.x, -2);
    near(overrides.copies!.at.z, 0.5);
    assert.equal(overrides.copies!.heading, 90);
    near(overrides.copies!.elevation!, 0.2);
    near(overrides.seed!.at.x, 1);
    near(overrides.seed!.at.z, -1);
    assert.equal(overrides.seed!.heading, 180);
    near(overrides.seed!.elevation!, 0.6);
    near(overrides.rotation!.at.x, 4);
    near(overrides.rotation!.at.z, 2);
    assert.equal(overrides.rotation!.heading, 270);
    near(overrides.rotation!.elevation!, 0.8);
    near(overrides.w!.at.x, -4);
    near(overrides.w!.at.z, -2);
    assert.equal(overrides.w!.heading, 30);
    near(overrides.w!.elevation!, 1.0);
  });

  it("reports unsupported space placement use.course while preserving sibling placements and copies", () => {
    const unitLeaf = {
      type: "leaf" as const,
      element: {
        shape: { type: "box" as const, width: 0.4, height: 0.4, depth: 0.4 },
        color: "#808080",
        roughness: 0.6,
        weight: { type: "density" as const, kgPerM3: 600 },
      },
      ports: {
        base: {
          frame: { xyz: [0, 0, 0] as [number, number, number], xyzw: [0, 0, 0, 1] as [number, number, number, number] },
          accepts: "both" as const,
        },
      },
    };
    const course = { shape: { type: "line" as const, along: "x" as const, align: "min" as const, length: 2 }, count: 2 };
    const baseSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "gate-space",
      places: [
        {
          name: "pair",
          frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
          use: { part: unitLeaf },
        },
        {
          name: "side",
          frame: { xyz: [4, 0, 0], xyzw: [0, 0, 0, 1] },
          use: {
            part: unitLeaf,
            copies: [
              { key: "a", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } },
              { key: "b", frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] } },
            ],
          },
        },
      ],
    };
    const clean = resolvePartSpace({ space: baseSpace });
    assert.equal(clean.success, true);
    assert.ok(clean.value !== null);
    assert.deepEqual(
      clean.value.occurrences.map((o) => o.path),
      [["pair"], ["side", "a"], ["side", "b"]],
    );

    const invalidSpace: IAutoMoviePartSpace = {
      ...baseSpace,
      places: [
        {
          ...baseSpace.places[0]!,
          use: { part: unitLeaf, course },
        },
        baseSpace.places[1]!,
      ],
    };
    const invalid = resolvePartSpace({ space: invalidSpace, previous: clean.value });
    assert.equal(invalid.success, false);
    assert.ok(invalid.value !== null);
    assert.ok(
      invalid.errors.some((e) => e.segments.includes("course")),
      JSON.stringify(invalid.errors),
    );
    assert.deepEqual(
      invalid.value.occurrences.map((o) => o.path),
      [["side", "a"], ["side", "b"]],
    );
    const recovered = resolvePartSpace({ space: baseSpace, previous: invalid.value });
    assert.equal(recovered.success, true);
    assert.ok(recovered.value !== null);
    assert.deepEqual(
      recovered.value.occurrences.map((o) => o.path),
      [["pair"], ["side", "a"], ["side", "b"]],
    );
  });

  it("validates, lowers, and scales carrier section pair dimensions while preserving siblings", () => {
    const baseFinish = { color: "#666666", metallic: 0.5, roughness: 0.4 };
    const plainOutline = [
      { x: -0.05, y: -0.1 },
      { x: 0.05, y: -0.1 },
      { x: 0.05, y: 0 },
      { x: -0.05, y: 0 },
    ] as const;
    const makeWaySpace = (
      pair: { readonly gauge: number; readonly width: number; readonly height: number },
    ): IAutoMoviePartSpace => ({
      type: "space",
      id: "rail-space",
      places: [],
      ways: [
        {
          id: "track",
          way: {
            direction: { x: 0, y: 0, z: 1 },
            before: 0,
            after: 2,
          },
          sections: [
            {
              id: "rails",
              pair,
              finish: baseFinish,
            },
            {
              id: "beam",
              outlines: [plainOutline],
              finish: baseFinish,
            },
          ],
        },
      ],
    });

    const ok = resolvePartSpace({
      space: makeWaySpace({ gauge: 1.0, width: 0.2, height: 0.15 }),
    });
    assert.equal(ok.success, true);
    assert.ok(ok.value !== null);
    assert.equal(ok.value.ways?.[0]?.sections.length, 2);
    // Pair lowers to 2 distinct rail solids on section "rails" and publishes track.sections.
    assert.equal(ok.value.ways?.[0]?.sections[0]?.scene.parts.length, 2);
    assert.deepEqual(
      ok.value.ways?.[0]?.track.sections?.map((s) => [s.id, s.outlines.length]),
      [["rails", 2], ["beam", 1]],
    );
    assert.deepEqual(ok.value.ways?.[0]?.track.sections?.[0]?.outlines, [
      [
        { x: -0.6, y: -0.15 },
        { x: -0.4, y: -0.15 },
        { x: -0.4, y: 0 },
        { x: -0.6, y: 0 },
      ],
      [
        { x: 0.4, y: -0.15 },
        { x: 0.6, y: -0.15 },
        { x: 0.6, y: 0 },
        { x: 0.4, y: 0 },
      ],
    ]);

    // Invalid gauge === width (equality), gauge < width (overlap), and nonpositive width/height.
    for (const [badPair, expectedField] of [
      [{ gauge: 0.2, width: 0.2, height: 0.15 }, "gauge"],
      [{ gauge: 0.1, width: 0.2, height: 0.15 }, "gauge"],
      [{ gauge: 1.0, width: 0, height: 0.15 }, "width"],
      [{ gauge: 1.0, width: 0.2, height: -0.1 }, "height"],
    ] as const) {
      const bad = resolvePartSpace({ space: makeWaySpace(badPair) });
      assert.equal(bad.success, false);
      assert.ok(bad.value !== null);
      assert.ok(
        bad.errors.some(
          (e) =>
            e.kind === "range" &&
            e.segments.at(-2) === "pair" &&
            e.segments.at(-1) === expectedField,
        ),
        JSON.stringify(bad.errors),
      );
      // Sibling plain section "beam" survives cleanly.
      assert.deepEqual(
        bad.value.ways?.[0]?.sections.map((s) => s.source.id),
        ["beam"],
      );
    }

    // Dual { pair, outlines } and absent {} (neither) are rejected while sibling "beam" survives and undo recovers.
    const validSpace = makeWaySpace({ gauge: 1.0, width: 0.2, height: 0.15 });
    const dualSpace: IAutoMoviePartSpace = {
      ...validSpace,
      ways: [
        {
          ...validSpace.ways![0]!,
          sections: [
            {
              id: "rails",
              pair: { gauge: 1.0, width: 0.2, height: 0.15 },
              outlines: [plainOutline],
              finish: baseFinish,
            } as unknown as IAutoMoviePartSpace.IWay["sections"] extends readonly (infer S)[] | undefined ? S : never,
            validSpace.ways![0]!.sections![1]!,
          ],
        },
      ],
    };
    const dual = resolvePartSpace({ space: dualSpace, previous: ok.value });
    assert.equal(dual.success, false);
    assert.ok(dual.value !== null);
    assert.ok(
      dual.errors.some((e) => e.kind === "conflict" && e.segments.at(-1) === "pair"),
      JSON.stringify(dual.errors),
    );
    assert.deepEqual(dual.value.ways?.[0]?.sections.map((s) => s.source.id), ["beam"]);

    const absentSpace: IAutoMoviePartSpace = {
      ...validSpace,
      ways: [
        {
          ...validSpace.ways![0]!,
          sections: [
            {
              id: "rails",
              finish: baseFinish,
            } as unknown as IAutoMoviePartSpace.IWay["sections"] extends readonly (infer S)[] | undefined ? S : never,
            validSpace.ways![0]!.sections![1]!,
          ],
        },
      ],
    };
    const absent = resolvePartSpace({ space: absentSpace, previous: dual.value });
    assert.equal(absent.success, false);
    assert.ok(absent.value !== null);
    assert.ok(
      absent.errors.some((e) => e.kind === "missing" && e.segments.at(-1) === "outlines"),
      JSON.stringify(absent.errors),
    );
    assert.deepEqual(absent.value.ways?.[0]?.sections.map((s) => s.source.id), ["beam"]);

    const undone = resolvePartSpace({ space: validSpace, previous: absent.value });
    assert.equal(undone.success, true);
    assert.deepEqual(
      undone.value?.ways?.[0]?.sections.map((s) => s.source.id),
      ["rails", "beam"],
    );
  });

  it("emits enclosing-space localRotation on nested slot-bounded plain and copied placements", () => {
    const baseUse = saloonSpace("slot").places[0]!.use;
    const boundedUse: IAutoMoviePartUse = {
      ...baseUse,
      slot: { demand: { maxSize: { x: 1, y: 1, z: 1 } } },
    };
    const projectedTurn = (sense: "positive" | "negative"): IAutoMoviePartDeclaredFrame => ({
      type: "turns",
      xyz: [0, 0, 0],
      turns: [{ axis: "y", length: 1, projection: 0.6, sense }],
    });
    const childSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "child",
      places: [
        { name: "plain", frame: projectedTurn("positive"), use: boundedUse },
        {
          name: "copied",
          frame: frameAt(0),
          use: {
            ...boundedUse,
            copies: [{ key: "a", frame: projectedTurn("negative") }],
          },
        },
        { name: "unbounded", frame: projectedTurn("positive"), use: baseUse },
      ],
    };
    const rootSpace: IAutoMoviePartSpace = {
      type: "space",
      id: "root",
      places: [
        { name: "rootBounded", frame: projectedTurn("positive"), use: boundedUse },
      ],
      children: [
        {
          name: "nested",
          frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "y", degrees: 90 }] },
          space: childSpace,
        },
      ],
    };
    const result = AutoMovieGeometryModel.resolvePartSpace({ space: rootSpace });
    assert.equal(result.success, true, result.success ? "" : JSON.stringify(result.errors));
    const byPath = new Map(result.value.occurrences.map((o) => [o.path.join("/"), o]));

    // Root placement and non-maxSize nested placement omit localRotation.
    assert.equal(byPath.get("rootBounded")!.localRotation, undefined);
    assert.equal(byPath.get("nested/unbounded")!.localRotation, undefined);

    // Nested plain and copied maxSize placements expose enclosing-space localRotation (not rotated by parent +90 deg).
    const plain = byPath.get("nested/plain")!;
    const copied = byPath.get("nested/copied/a")!;
    assert.ok(plain.localRotation !== undefined);
    assert.ok(copied.localRotation !== undefined);
    near(Math.abs(plain.localRotation.y), Math.sqrt(0.2));
    near(Math.abs(plain.localRotation.w), Math.sqrt(0.8));
    near(plain.localRotation.y * plain.localRotation.w, 0.4);
    near(copied.localRotation.y * copied.localRotation.w, -0.4);
    // World rotation differs from localRotation because the enclosing child space rotated +90 deg about Y.
    assert.ok(
      Math.abs(plain.worldFrame.rotation.w - plain.localRotation.w) > 0.1,
      "world rotation should include parent space turn while localRotation stays in child space",
    );
    // The receiving placement owns its slot even when a supplier replaces the filling.
    const supplied = resolvePartSpace({ space: rootSpace, resolveCopy: () => baseUse });
    assert.ok(supplied.success);
    assert.deepEqual(
      supplied.value.occurrences.find(({ path }) => path[1] === "copied")!.localRotation,
      copied.localRotation,
    );
  });

  it("assembles an aimed copy once for all its port readers and its placement", () => {
    for (const count of [4, 8]) {
      const targets = Array.from({ length: count }, (_, i) => sign("look" + i, ["row", "a", "base"]));
      const space: IAutoMoviePartSpace = {
        type: "space", id: "room", places: [
          ...targets,
          { name: "row", frame: frameAt(0), use: {
            ...unit.places[0].use, copies: [
              { key: "a", frame: frameAt(2), seed: 4 },
              { key: "b", frame: frameAt(3), seed: 6 },
            ],
          } },
        ],
      };
      const reads: string[] = [];
      const builds: string[] = [];
      const result = resolvePartSpace({
        space,
        resolveCopy: (_, path) => { reads.push(path.join("/")); return null; },
        assembleUse: (use, path) => {
          if (path[0] === "row") builds.push(path.join("/") + "=" + use.seed);
          return undefined;
        },
      });
      assert.ok(result.success);
      assert.deepEqual(result, resolvePartSpace({ space }));
      assert.deepEqual(reads, ["row/a", "row/b"]);
      assert.deepEqual(builds, ["row/a=4", "row/b=6"]);
    }
  });

  it("a choice alone on a copy overrides the common one and leaves its neighbours alone", () => {
    const use: IAutoMoviePartUse = {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 1, height: 1, depth: 1 },
          weight: { type: "measured", kg: 1 }, color: "#888888", roughness: 0.5,
        },
        ports: {
          face: { accepts: "both", frame: frameAt(0), when: { axis: "side", option: "up" } },
          foot: { accepts: "base", frame: frameAt(0), when: { axis: "base", option: "on" } },
        },
      },
      draw: {
        family: "stand", units: {}, bands: {},
        choices: {
          side: { value: "up", options: { up: {}, down: {} } },
          base: { value: "off", options: { on: {}, off: {} } },
        },
      },
      choices: { side: "down", base: "on" },
    };
    const space = (side: string): IAutoMoviePartSpace => ({
      type: "space", id: "stands", places: [{
        name: "stand", frame: frameAt(0), use: { ...use, copies: [
          { key: "left", frame: frameAt(-2) },
          { key: "middle", frame: frameAt(0), choices: { side } },
          { key: "right", frame: frameAt(2) },
        ] },
      }],
    });
    let previous: NonNullable<ReturnType<typeof resolvePartSpace>["value"]> | undefined;
    for (const side of ["up", "down", "up"]) {
      const current = space(side);
      const result = resolvePartSpace({ space: current, previous });
      assert.ok(result.success, JSON.stringify(result));
      assert.deepEqual(result.value.occurrences.map(({ compiled }) => Object.keys(compiled.ports).sort()),
        [["foot"], side === "up" ? ["face", "foot"] : ["foot"], ["foot"]]);
      assert.deepEqual(result, resolvePartSpace({ space: current }));
      previous = result.value;
    }
  });

  it("shares overridden copy bindings across rooms while preserving edits, paths and detail", () => {
    for (const rooms of [4, 8]) {
      let reads: number = 0;
      const leaf: IAutoMoviePartLeaf = {
        type: "leaf",
        element: {
          shape: { type: "box", width: 1, height: 1, depth: 1 },
          weight: { type: "measured", kg: 1 }, color: "#888888", roughness: 0.5,
        },
        ports: {
          get base() {
            ++reads;
            return { frame: frameAt(0), accepts: "base" as const };
          },
        },
      };
      const room: IAutoMoviePartSpace = {
        type: "space", id: "bay", places: [{
          name: "desk", frame: frameAt(0), use: { part: leaf, copies: [
            { key: "left", frame: frameAt(-1), seed: 0, detail: "high" },
            { key: "right", frame: frameAt(1), seed: 1, detail: "low" },
          ] },
        }],
      };
      const space = row(Array.from({ length: rooms }, () => room));
      const first = resolvePartSpace({ space });
      assert.ok(first.success);
      assert.deepEqual(first.value.occurrences.map((o) => o.compiled.occurrences[0]!.detail),
        Array.from({ length: rooms }, () => ["high", "low"]).flat());
      const initial = reads;
      const edit = { ...space, children: space.children!.slice().reverse() };
      const warm = resolvePartSpace({ space: edit, previous: first.value });
      const again = reads;
      assert.deepEqual(warm, resolvePartSpace({ space: edit }));
      assert.ok(initial > 0 && initial <= 4, `read ${initial} ports for two distinct bindings`);
      assert.equal(again, initial);
    }
  });

  it("reuses keyed-copy assemblies O(1) across N vs 2N repeated rooms and incremental re-resolves", () => {
    for (const rooms of [6, 12]) {
      let leafReads = 0;
      const sharedLeaf: IAutoMoviePartLeaf = {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.4, height: 0.8, depth: 0.4 },
          material: "wood",
          color: "#886644",
          roughness: 0.6,
          weight: { type: "measured", kg: 5 },
        },
        ports: {
          get base(): IAutoMoviePartPort {
            ++leafReads;
            return { frame: frameAt(0), accepts: "base" };
          },
        },
      };
      const sharedRoom: IAutoMoviePartSpace = {
        type: "space",
        id: "bay",
        places: [
          {
            name: "stools",
            frame: frameAt(0),
            use: {
              part: sharedLeaf,
              copies: [
                { key: "left", frame: frameAt(-1, 0) },
                { key: "right", frame: frameAt(1, 0) },
              ],
            },
          },
        ],
      };
      const children: IAutoMoviePartSpace.IChildFramed[] = Array.from({ length: rooms }, (_, i) => ({
        name: `room${i}`,
        frame: frameAt(0, i * 3),
        space: sharedRoom,
      }));
      const rootSpace: IAutoMoviePartSpace = {
        type: "space",
        id: `corridor-${rooms}`,
        places: [],
        children,
      };
      const first = AutoMovieGeometryModel.resolvePartSpace({ space: rootSpace });
      assert.equal(first.success, true, first.success ? "" : JSON.stringify(first.errors));
      assert.equal(first.value.occurrences.length, rooms * 2);
      // Keyed-copy common use is interned across all rooms: built once total regardless of room count N vs 2N.
      assert.ok(leafReads <= 2, `expected O(1) keyed-copy assembly across ${rooms} rooms, got ${leafReads}`);
      const readsAfterFirst = leafReads;

      // Incremental re-resolve with one moved room must hit cached commonUse and do 0 new assemblies.
      const editedRoot: IAutoMoviePartSpace = {
        ...rootSpace,
        children: children.map((c, i) =>
          i === rooms - 1 ? { ...c, frame: frameAt(0, i * 3 + 0.5) } : c,
        ),
      };
      const second = AutoMovieGeometryModel.resolvePartSpace({
        space: editedRoot,
        previous: first.value,
      });
      assert.equal(second.success, true, second.success ? "" : JSON.stringify(second.errors));
      assert.equal(second.value.occurrences.length, rooms * 2);
      assert.equal(leafReads, readsAfterFirst, "incremental re-resolve must not re-assemble cached keyed-copy use");
      const movedOcc = second.value.occurrences.find(
        (o) => o.path.join("/") === `room${rooms - 1}/stools/right`,
      )!;
      near(movedOcc.worldFrame.translation.x, 1);
      near(movedOcc.worldFrame.translation.z, (rooms - 1) * 3 + 0.5);
    }
  });
});
