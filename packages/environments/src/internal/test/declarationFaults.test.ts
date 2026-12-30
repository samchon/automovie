import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieEnvironmentContent, IAutoMovieModelDeclaration, IAutoMoviePartSpace } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieEnvironmentBuilding,
  AutoMovieEnvironmentDefaults,
  AutoMovieEnvironmentFeature,
  AutoMovieEnvironmentLayout,
  AutoMovieEnvironmentLift,
  AutoMovieEnvironmentRide,
  AutoMovieEnvironmentRoom,
  AutoMovieEnvironmentStructure,
  AutoMovieEnvironmentTrack,
} from "../../index";
import { plainBox } from "./place-changes/plainBox";
import { plainDoor } from "./place-changes/plainDoor";

const block = plainBox([1, 0.2, 1]);
const neighbor = {
  type: "place", id: "neighbor", content: { type: "object", model: { part: block } },
  place: { offset: { x: 30, y: 0, z: 0 } },
} as const;

function inspect(owner: AutoMovieCompiler, subject: IAutoMovieEnvironmentContent | IAutoMoviePartSpace) {
  const result = owner.environment.compile({
    type: "environment", id: "yard",
    ...subject.type === "space"
      ? { entries: [neighbor], space: subject }
      : { entries: [neighbor, { type: "place" as const, id: "unit", content: subject }] },
  });
  assert.ok(result.value, JSON.stringify(!result.success && result.errors));
  const drawings = owner.environment.display(result.value);
  assert.ok(drawings.value);
  assert.ok(drawings.value.some(({ placement }) => placement === "yard/neighbor"));
  return {
    errors: result.success ? [] : result.errors.map(({ kind, segments, reason, causes }) => ({
      kind, segments, reason, causes: causes?.map((cause) => cause.kind),
    })),
    warnings: result.warnings ?? [],
    drawings: drawings.value.filter(({ placement }) => placement === "yard/unit")
      .flatMap(({ model }) => model.parts.map(({ geometry, transform }) => ({ geometry, transform }))),
    placed: result.value.placements.map(({ path, bounds }) => ({ path, bounds })),
  };
}

for (const fault of ["unknown relation", "missing model"] as const)
  test("plannedRoom preserves a required slot with " + fault, () => {
    using session = new AutoMovieCompiler();
    const read = (owner: AutoMovieCompiler, bad: boolean) => {
      const slot = { model: block, relation: { type: "at", at: { x: 2, z: 0 } } } as const;
      if (bad) {
        if (fault === "missing model") Reflect.deleteProperty(slot, "model");
        else Reflect.set(slot.relation, "type", "unplaced");
      }
      const plan = AutoMovieEnvironmentRoom.plannedRoom({
        room: { type: "size", width: 10, depth: 6 },
        slots: { target: slot, other: { model: block, relation: { type: "at", at: { x: -2, z: 0 } } } },
      });
      assert.deepEqual(plan.pieces?.map(({ id }) => id), ["target", "other"]);
      return inspect(owner, plan);
    };
    const before = read(session, false);
    assert.deepEqual(before.errors, []);
    const failed = read(session, true);
    assert.ok(failed.errors.some(({ segments }) => segments.includes("target")), JSON.stringify(failed.errors));
    assert.deepEqual(failed.placed.find(({ path }) => path[1] === "other"), before.placed.find(({ path }) => path[1] === "other"));
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(read(fresh, true), failed);
    assert.deepEqual(read(session, false), before);
  });

test("plannedRoom removes dependent groups without hiding an independent cycle", () => {
  using session = new AutoMovieCompiler();
  const read = (owner: AutoMovieCompiler, cycle: boolean) => {
    const anchor = { model: block, relation: { type: "at", at: { x: 2, z: 0 } } } as const;
    const plan = AutoMovieEnvironmentRoom.plannedRoom({
      room: { type: "size", width: 12, depth: 8 },
      slots: {
        around: { model: block, relation: {
          type: "outline", of: ["anchor", "across"], keys: ["one", "two"], gap: 1, facing: "toward",
        } },
        across: { model: block, relation: { type: "beside", piece: "anchor", across: "empty", side: "front" } },
        first: { model: block, relation: { type: "beside", piece: "second", side: "left" } },
        second: { model: block, relation: cycle
          ? { type: "beside", piece: "first", side: "right" }
          : { type: "at", at: { x: -2, z: 0 } } },
        empty: { optional: true, relation: anchor.relation },
        anchor,
      },
    });
    assert.deepEqual(plan.pieces?.map(({ id }) => id), ["first", "second", "anchor"]);
    return inspect(owner, plan);
  };
  const before = read(session, false);
  assert.deepEqual(before.errors, []);
  const anchor = before.placed.find(({ path }) => path[1] === "anchor");
  assert.ok(anchor);
  const bad = read(session, true);
  assert.deepEqual(bad.warnings, []);
  assert.ok(bad.errors.some(({ reason }) => /cycl/i.test(reason)), JSON.stringify(bad.errors));
  assert.deepEqual(bad.placed.find(({ path }) => path[1] === "anchor"), anchor);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, true), bad);
  assert.deepEqual(read(session, false), before);
});

test("Feature.demand binds both size limits without changing the part", () => {
  type Model = Parameters<typeof AutoMovieEnvironmentFeature.demand>[0]["model"];
  const acceptsDeclaration: IAutoMovieModelDeclaration extends Model ? true : false = false;
  assert.equal(acceptsDeclaration, false);
  using owner = new AutoMovieCompiler();
  const read = (own: number, stated: number) => {
    const model = AutoMovieEnvironmentFeature.demand({
      model: { part: block, slot: { demand: { maxSize: { x: own } } } },
      demand: { maxSize: { x: stated } },
    });
    assert.ok("part" in model);
    assert.deepEqual(model.slot?.demand?.maxSize?.x, { operator: "min", left: own, right: stated });
    return inspect(owner, AutoMovieEnvironmentFeature.model({ model }));
  };
  const before = read(2, 1);
  assert.deepEqual(before.errors, []);
  for (const bad of [read(2, 0.5), read(0.5, 2)]) {
    assert.ok(bad.errors.length, JSON.stringify(bad));
    assert.deepEqual(bad.placed, before.placed);
  }
  assert.deepEqual(read(2, 1), before);
});

test("Feature.demand keeps the other slot's requirements when optional fields are undefined", () => {
  using owner = new AutoMovieCompiler();
  const read = (session: AutoMovieCompiler, explicit: boolean, mount?: string) => {
    const model = AutoMovieEnvironmentFeature.demand({
      model: { part: plainDoor(), slot: { demand: {
        ...(explicit ? { mount } : {}),
        maxSize: { x: 0.5 },
        ports: { mount: { accepts: "support" } },
        sites: { way: { surface: "point" } },
        controls: { swing: { unit: "m" } },
      } } },
      demand: {
        mount: "absent",
        maxSize: explicit ? { x: undefined } : {},
        ports: { mount: explicit ? { accepts: undefined } : {} },
        sites: { way: explicit ? { surface: undefined } : {} },
        controls: { swing: explicit ? { unit: undefined } : {} },
      },
    });
    const shot = inspect(session, AutoMovieEnvironmentFeature.model({ model }));
    assert.deepEqual(shot.warnings, []);
    assert.equal(shot.drawings.length, 3);
    const door = shot.placed.find(({ path }) => path[0] === "unit");
    assert.ok(door?.bounds);
    assert.ok(Math.abs(door.bounds.max.x - door.bounds.min.x - 1) < 1e-9);
    assert.ok(Math.abs(door.bounds.max.y - door.bounds.min.y - 2) < 1e-9);
    return shot;
  };
  const before = read(owner, false);
  const findings = (shot: typeof before) => shot.errors.map(({ kind, segments, causes }) => {
    assert.equal(kind, "dependency");
    assert.deepEqual(segments.slice(0, 6), ["entries", "unit", "content", "model", "slot", "demand"]);
    return [segments.slice(6).join("/"), causes];
  }).sort();
  const conflicts = [
    ["controls/swing/unit", ["conflict"]], ["maxSize/x", ["range"]],
    ["ports/mount/accepts", ["conflict"]], ["sites/way/surface", ["conflict"]],
  ];
  assert.deepEqual(findings(before), [...conflicts, ["mount", ["reference"]]].sort());
  const after = read(owner, true);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, true), after);
  assert.deepEqual(after, before);
  const mounted = read(owner, true, "mount");
  assert.deepEqual(findings(mounted), conflicts);
  assert.deepEqual(mounted.placed, before.placed);
  assert.deepEqual(mounted.drawings, before.drawings);
  using clean = new AutoMovieCompiler();
  assert.deepEqual(read(clean, true, "mount"), mounted);
  assert.deepEqual(read(owner, false), before);
});

test("Feature.finish keeps the color-only defaults when optional factors are undefined", () => {
  using owner = new AutoMovieCompiler();
  type Stated = Parameters<typeof AutoMovieEnvironmentFeature.finish>[0]["stated"];
  const read = (session: AutoMovieCompiler, stated: Stated) => {
    const finish = AutoMovieEnvironmentFeature.finish({ color: "#223344", stated });
    const result = session.environment.compile({
      type: "environment", id: "yard", entries: [{
        type: "place", id: "wall", content: {
          type: "mass", outline: { type: "rectangle", x: 0, z: 0, width: 3, depth: 1 }, height: 2, finish,
        },
      }],
    });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    const display = session.environment.display(result.value);
    assert.ok(display.success);
    return {
      warnings: result.warnings ?? [],
      factors: display.value.flatMap(({ model }) => model.materials.map(({ baseColor, metallic, roughness }) =>
        [baseColor.hex, metallic, roughness])),
    };
  };
  const before = read(owner, {});
  assert.deepEqual(before.factors, [["#223344", 0, 1]]);
  assert.deepEqual(before.warnings, []);
  const explicit = { metallic: undefined, roughness: undefined };
  const after = read(owner, explicit);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, explicit), after);
  assert.deepEqual(after, before);
  const rail = AutoMovieEnvironmentDefaults.RAIL.finish;
  const coated = read(owner, rail);
  assert.deepEqual(coated.factors, [["#223344", rail.metallic, rail.roughness]]);
  assert.deepEqual(coated.warnings, []);
  using clean = new AutoMovieCompiler();
  assert.deepEqual(read(clean, rail), coated);
  assert.deepEqual(read(owner, {}), before);
});

for (const kind of ["Building.building", "Layout.building", "Structure.building", "Track.carrier"] as const)
  test(kind + " keeps both occurrences of one supplied model", () => {
    using owner = new AutoMovieCompiler();
    const read = (session: AutoMovieCompiler, second: "reference" | "reuse" | "conflict") => {
      const panel = {
        type: "model", id: "panel", name: "panel", draw: { family: "panel", units: {} }, physics: null,
        parts: [{ id: "body", shape: { type: "box", width: 1, height: 2, depth: 0.04 } }],
      } as const;
      const other = second === "reference" ? { type: "reference", target: "model", id: panel.id } as const
        : second === "reuse" ? panel
        : { ...panel, parts: [{ id: "body", shape: { type: "box", width: 1, height: 2, depth: 0.08 } }] } as const;
      if (kind === "Track.carrier")
        return inspect(session, AutoMovieEnvironmentTrack.carrier({
          way: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 15 }] },
          cars: [{ id: "left", model: panel, rest: 3 }, { id: "right", model: other, rest: 8 }],
        }));
      if (kind === "Building.building")
        return inspect(session, AutoMovieEnvironmentBuilding.building({
          finish: { color: "#887766", roughness: 0.6 }, wallThickness: 0.15, slabThickness: 0.1,
          levels: [{ id: "ground", height: 3,
            rooms: [{ id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 } }],
            openings: [panel, other].map((model, index) => ({
              id: index === 0 ? "left" : "right", kind: "window",
              wall: { from: "hall", to: null, edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } } },
              along: { align: "center" as const, offset: index === 0 ? -1.5 : 1.5 },
              sill: 0, fill: { type: "model" as const, model },
            })),
          }],
        }));
      const building: AutoMovieEnvironmentLayout.IBuildingProps = {
        color: "#887766", wallThickness: 0.15, slabThickness: 0.1,
        levels: [{ id: "ground", height: 3,
          rooms: { hall: { type: "rectangle", value: { x: 0, z: 0, width: 6, depth: 4 } } },
          openings: [panel, other].map((model, index) => ({
            id: index === 0 ? "left" : "right", kind: "window", between: { from: "hall", to: null },
            offset: index === 0 ? -1.5 : 1.5, edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } },
            fill: { type: "model" as const, model },
          })),
        }],
      };
      return inspect(session, kind === "Layout.building" ? AutoMovieEnvironmentLayout.building(building)
        : AutoMovieEnvironmentStructure.building({ id: "unit", building }));
    };
    const reference = read(owner, "reference");
    assert.deepEqual(reference.errors, []);
    for (const name of ["left", "right"])
      assert.equal(reference.placed.filter(({ path }) => path.at(-1) === name).length, 1);
    const changed = read(owner, "conflict");
    assert.ok(changed.errors.some(({ kind }) => kind === "duplicate"), JSON.stringify(changed.errors));
    const reused = read(owner, "reuse");
    assert.deepEqual(reused.errors, []);
    assert.deepEqual(reused, reference);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(read(fresh, "reuse"), reference);
    assert.deepEqual(read(owner, "reference"), reference);
  });

for (const kind of ["Layout.lift", "Lift.lift", "Structure.lift", "Track.carrier"] as const)
  test(kind + " shares one supplied model across the car and both call plates", () => {
    using owner = new AutoMovieCompiler();
    const read = (session: AutoMovieCompiler, reuse: boolean) => {
      const scene = session.model.product({
        type: "part-model", id: "module", root: { part: plainBox([1, 0.2, 1]) },
      }, { type: "scene" });
      assert.ok(scene.success);
      const { id: _id, ...model } = scene.value;
      const car = { type: "supplied-model", id: "module-body", source: { type: "asset", model } } as const;
      const other = reuse ? { ...car } : { type: "reference", target: "supplied-model", id: car.id } as const;
      const base = {
        car, runs: "top", unlocking: 0.35, entrances: { front: { site: "top" } },
        rest: { stop: "low", doors: "closed" }, stops: { low: 0, high: 3 },
        gap: 0.15, landingDepth: 1.5,
        build: { wall: 0.05, slab: 0.05, shaft: { color: "#888888", roughness: 0.6 }, landing: { color: "#777777", roughness: 0.5 } },
      } as const;
      const props = { ...base, call: { model: other, y: 1 } };
      if (kind === "Structure.lift")
        return inspect(session, AutoMovieEnvironmentStructure.lift({ id: "shaft", lift: props }));
      if (kind === "Track.carrier") {
        const carrier = AutoMovieEnvironmentLayout.lift(base);
        return inspect(session, AutoMovieEnvironmentTrack.carrier({
          ...carrier, stops: carrier.stops!.map((stop) => ({
            ...stop, fittings: [{ id: "call", model: other, y: 1 }],
          })),
        }));
      }
      return inspect(session, kind === "Layout.lift"
        ? AutoMovieEnvironmentLayout.lift(props) : AutoMovieEnvironmentLift.lift(props));
    };
    const reference = read(owner, false);
    assert.deepEqual(reference.errors, []);
    assert.deepEqual(reference.warnings, []);
    const plates = reference.placed.filter(({ path }) => path.at(-1) === "call");
    assert.deepEqual(plates.map(({ path }) => path.at(-2)), ["low", "high"]);
    assert.notDeepEqual(plates[0]!.bounds, plates[1]!.bounds);
    const reused = read(owner, true);
    assert.deepEqual(reused.errors, []);
    assert.deepEqual(reused, reference);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(read(fresh, true), reference);
    assert.deepEqual(read(owner, false), reference);
  });

test("Track.carrier keeps reused landing doors distinct from a conflicting definition", () => {
  using owner = new AutoMovieCompiler();
  const read = (session: AutoMovieCompiler, mode: "reference" | "reuse" | "conflict") => {
    const door = (jamb: number) => {
      const panel = plainDoor({ jamb });
      const { sill, left, right } = panel.uses;
      const frame = {
        ...panel, uses: { sill: sill!, left: left!, right: right! },
        joins: { left: panel.joins!.left!, right: panel.joins!.right! },
        sites: { way: panel.sites!.way! }, controls: {},
      };
      const scene = session.model.product({
        type: "part-model", id: "panel-" + jamb, root: { part: frame },
      }, { type: "scene" });
      assert.ok(scene.success);
      const { id: _id, ...model } = scene.value;
      return { type: "supplied-model", id: "panel", source: { type: "asset", model } } as const;
    };
    const first = door(0.05);
    const next = mode === "reference" ? { type: "reference", target: "supplied-model", id: first.id } as const
      : mode === "reuse" ? { ...first } : door(0.1);
    const carrier = AutoMovieEnvironmentLayout.lift({
      car: { part: plainDoor() }, entrances: { front: {
        site: "gate",
        doors: { type: "model", model: first, aperture: "way" },
      } },
      rest: { stop: "low", doors: "closed" }, stops: { low: 0, high: 3 },
      gap: 0.15, landingDepth: 1.5, build: { wall: 0.05, slab: 0.05, pit: 0.25, overhead: 0.5 },
    });
    return inspect(session, AutoMovieEnvironmentTrack.carrier({
      ...carrier, stops: carrier.stops!.map((stop) => ({
        ...stop, doors: {
          ...stop.doors!, fill: { ...stop.doors!.fill, model: stop.id === "low" ? first : next },
        },
      })),
    }));
  };
  const reference = read(owner, "reference");
  assert.deepEqual(reference.errors, []);
  assert.deepEqual(reference.warnings, []);
  assert.deepEqual(reference.placed.filter(({ path }) => path.at(-1) === "doors")
    .map(({ path }) => path.at(-2)), ["low", "high"]);
  const conflict = read(owner, "conflict");
  assert.ok(conflict.errors.some(({ kind }) => kind === "duplicate"), JSON.stringify(conflict.errors));
  const reused = read(owner, "reuse");
  assert.deepEqual(reused.errors, []);
  assert.deepEqual(reused, reference);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, "reuse"), reference);
  assert.deepEqual(read(owner, "reference"), reference);
});

test("Layout.lift moves only the supplied door at the occupied landing", () => {
  using owner = new AutoMovieCompiler();
  const read = (session: AutoMovieCompiler, supplied: boolean) => {
    const scene = session.model.product({
      type: "part-model", id: "door", root: { part: plainDoor() },
    }, { type: "scene" });
    assert.ok(scene.success, JSON.stringify(!scene.success && scene.errors));
    const { id: _id, ...model } = scene.value;
    const swing = model.affordances?.find(({ id }) => id === "swing");
    assert.ok(swing?.kind !== undefined, "The exported door must carry its swing joint");
    assert.equal(model.affordances?.find(({ id }) => id === "tip")?.rides, swing.id);
    const leaf = model.parts.find(({ name }) => name === "leaf");
    assert.ok(leaf);
    assert.deepEqual(swing.parts, [leaf.id]);
    const lift = AutoMovieEnvironmentLayout.lift({
      car: { part: plainDoor() }, entrances: { front: {
        site: "gate", joints: ["swing"],
        doors: {
          type: "model", aperture: "way", joints: ["swing"],
          model: supplied ? { type: "supplied-model", id: "panel", source: { type: "asset", model } }
            : { part: plainDoor() },
        },
      } },
      rest: { stop: "low", doors: "closed" }, stops: { low: 0, high: 3 },
      gap: 0.15, landingDepth: 1.5, build: { wall: 0.05, slab: 0.05, pit: 0.25, overhead: 0.5 },
    });
    const result = session.environment.compile({
      type: "environment", id: "yard", entries: [neighbor, { type: "place", id: "lift", content: lift }],
    });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    assert.deepEqual(result.warnings ?? [], []);
    const view = (cab: number, swing: number) => {
      const pose = session.environment.pose({
        environment: result.value, at: 0, states: [
          { path: ["lift"], state: { cab: [cab] } },
          { path: ["lift", "cab"], state: { swing: [swing] } },
        ],
      });
      assert.ok(pose.success, JSON.stringify(!pose.success && pose.errors));
      const display = session.environment.display(pose.value);
      assert.ok(display.success, JSON.stringify(!display.success && display.errors));
      const at = (id: string) => display.value.filter(({ placement }) =>
        placement.endsWith("/stops/" + id + "/doors")).flatMap(({ model }) =>
          model.parts.map(({ transform }) => transform));
      return { low: at("low"), high: at("high") };
    };
    const closed = view(0, 0);
    const low = view(0, 60);
    const high = view(3, 60);
    assert.equal(closed.low.length, 3);
    assert.equal(closed.high.length, 3);
    assert.notDeepEqual(low.low, closed.low);
    assert.deepEqual(low.high, closed.high);
    assert.notDeepEqual(high.high, closed.high);
    assert.deepEqual(high.low, closed.low);
    assert.deepEqual(view(0, 0), closed);
    return { closed, low, high };
  };
  const direct = read(owner, false);
  const asset = read(owner, true);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, true), asset);
  assert.deepEqual(asset, direct);
  assert.deepEqual(read(owner, false), direct);
});

test("trackedRideSpace keeps deck dimensions when the optional part is unset", () => {
  using owner = new AutoMovieCompiler();
  const read = (session: AutoMovieCompiler, unset: boolean, width: number) => {
    const platform = { width, length: 3, thickness: 0.2, ...(unset ? { part: undefined } : {}) };
    return inspect(session, AutoMovieEnvironmentRide.trackedRideSpace({
      id: "loop", platform, path: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 15 }] },
      rail: { gauge: 0.7, width: 0.1, height: 0.12 },
      cars: [{ id: "car", part: block, rest: 3 }],
      stations: [{ id: "dock", frame: { xyz: [3, 0, 4], xyzw: [0, 0, 0, 1] } }],
    }));
  };
  const baseline = read(owner, false, 2);
  assert.deepEqual(baseline.errors, []);
  assert.deepEqual(read(owner, true, 2), baseline);
  const resized = read(owner, true, 3);
  const bounds = (shot: typeof baseline, id: string) => shot.placed.find(({ path }) => path[0] === id)!.bounds!;
  assert.equal(bounds(baseline, "stops/dock").min.x, 2);
  assert.equal(bounds(resized, "stops/dock").min.x, 1.5);
  assert.deepEqual(bounds(resized, "car"), bounds(baseline, "car"));
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, true, 3), resized);
  assert.deepEqual(read(owner, false, 2), baseline);
});

test("trackedRide shares repeated train models when optional materials are undefined", () => {
  using owner = new AutoMovieCompiler();
  const read = (session: AutoMovieCompiler, explicit: boolean, width: number) => {
    const car = {
      type: "model", id: "train", name: "train", draw: { family: "cab", units: {} }, physics: null,
      parts: [{ id: "body", shape: { type: "box", width: 1, height: 1, depth: 1 } }],
    } as const;
    const next = {
      ...car, ...(explicit ? { materials: undefined } : {}),
      parts: [{ id: "body", shape: { type: "box", width, height: 1, depth: 1 } }],
    } as const;
    const ride = AutoMovieEnvironmentRide.trackedRide({
      car, id: "lead", rest: 3, boarding: "top", stops: {},
      train: [{ id: "tail", rest: 8, model: next }],
      rail: { gauge: 0.7, width: 0.1, height: 0.12 },
      platform: { width: 1.5, length: 3, thickness: 0.18 },
      path: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 15 }] },
    });
    return inspect(session, ride);
  };
  const before = read(owner, false, 1);
  assert.deepEqual(before.errors, []);
  assert.equal(before.placed.filter(({ path }) => path.includes("tail")).length, 1);
  const after = read(owner, true, 1);
  assert.deepEqual(after, before);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, true, 1), after);
  const changed = read(owner, true, 1.5);
  assert.ok(changed.errors.some(({ kind }) => kind === "duplicate"), JSON.stringify(changed.errors));
  assert.deepEqual(read(owner, false, 1), before);
});

test("trackedRide treats explicitly undefined finish and gap as omitted", () => {
  using owner = new AutoMovieCompiler();
  const platform = { width: 1.5, length: 3, thickness: 0.18 };
  const ride = (deck: AutoMovieEnvironmentRide.IPlatform) => AutoMovieEnvironmentRide.trackedRide({
    platform: deck, path: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 15 }] },
    rail: { gauge: 0.7, width: 0.1, height: 0.12 },
    car: { part: { ...block, sites: {
      boarding: {
        frame: { xyz: [0.4, 0.1, 0], xyzw: [0, 0, 0, 1] },
        surface: { type: "rectangle", width: 0.2, depth: 0.5 },
      },
    } } }, boarding: "boarding",
    rest: 3, stops: { start: 3 },
  });
  const plain = ride(platform);
  const explicit = ride({ ...platform, finish: undefined, gap: undefined });
  assert.deepEqual(explicit, plain);
  const before = inspect(owner, plain);
  assert.deepEqual(before.errors, []);
  assert.deepEqual(inspect(owner, explicit), before);
});

for (const kind of ["Layout", "Lift", "Structure"] as const)
  test(kind + ".lift passes empty entrances through and follows a removed stop", () => {
    using owner = new AutoMovieCompiler();
    const read = (session: AutoMovieCompiler, empty: boolean, omit: boolean, reverse = false) => {
      const entrances: Record<string, { site: string }> = empty ? {} : { front: { site: "top" } };
      const stops: Record<string, number> = reverse ? { high: 6, middle: 3, low: 0 }
        : omit ? { low: 0, high: 6 } : { low: 0, middle: 3, high: 6 };
      const props = {
        car: { part: block }, runs: "top", entrances,
        stops, unlocking: 0.35,
        rest: { stop: "low", doors: "closed" }, gap: 0.15, landingDepth: 1.5,
        build: { wall: 0.05, slab: 0.05, shaft: { color: "#888888" }, landing: { color: "#777777" } },
      } as const;
      if (kind === "Structure")
        return inspect(session, AutoMovieEnvironmentStructure.lift({ id: "shaft", lift: props }));
      const carrier = kind === "Layout" ? AutoMovieEnvironmentLayout.lift(props) : AutoMovieEnvironmentLift.lift(props);
      if (empty) assert.ok(carrier.stops?.every((one) => one.entrance === undefined));
      return inspect(session, carrier);
    };
    const before = read(owner, false, false);
    assert.deepEqual(before.errors, []);
    const landings = (shot: typeof before) => shot.placed.filter(({ path }) => path.at(-1) === "landing");
    assert.equal(landings(before).length, 3);
    const after = read(owner, false, true);
    assert.deepEqual(landings(after), landings(before).filter(({ path }) => !path.includes("middle")));
    const reordered = read(owner, false, false, true);
    assert.deepEqual(reordered.errors, []);
    assert.deepEqual(landings(reordered), landings(before).reverse());
    const invalid = read(owner, true, true);
    assert.ok(invalid.errors.some(({ segments }) => segments.includes("entrance")), JSON.stringify(invalid.errors));
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(read(fresh, true, true), invalid);
    assert.deepEqual(read(owner, false, false), before);
  });

for (const kind of ["Layout", "Structure"] as const)
  test(kind + ".building carries the cut and a tighter caller bound to the mounted filling", () => {
    using owner = new AutoMovieCompiler();
    const read = (session: AutoMovieCompiler, width: number, bound: number) => {
      const building: AutoMovieEnvironmentLayout.IBuildingProps = {
        color: "#887766", wallThickness: 0.15, slabThickness: 0.1,
        levels: [{ id: "ground", height: 3,
          rooms: { hall: { type: "rectangle", value: { x: 0, z: 0, width: 6, depth: 4 } } },
          openings: [{
            id: "exit", kind: "door", between: { from: "hall", to: null }, offset: 0, edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } },
            outline: [{ x: -width, y: 0 }, { x: width, y: 0 }, { x: width, y: 2 }, { x: -width, y: 2 }],
            fill: {
              type: "model", aperture: "way", joints: ["swing"],
              model: { part: plainDoor(), slot: { demand: { maxSize: { x: bound } } } },
            },
          }],
        }],
      };
      return inspect(session, kind === "Layout" ? AutoMovieEnvironmentLayout.building(building)
        : AutoMovieEnvironmentStructure.building({ id: "building", building }));
    };
    const before = read(owner, 0.5, 2);
    assert.deepEqual(before.errors, []);
    for (const [width, bound] of [[0.4, 2], [0.5, 0.8]] as const) {
      using fresh = new AutoMovieCompiler();
      const bad = read(owner, width, bound);
      assert.ok(bad.errors.some(({ reason }) => /size|bound|width|exceed/i.test(reason)), JSON.stringify(bad.errors));
      assert.deepEqual(read(fresh, width, bound), bad);
    }
    assert.deepEqual(read(owner, 0.5, 2), before);
  });

test("Layout.building leaves an unknown footprint discriminator for diagnosis", () => {
  using owner = new AutoMovieCompiler();
  const hull = { type: "polygon", value: { vertices: [{ x: 0, z: 0 }, { x: 5, z: 0 }, { x: 1, z: 3 }] } } as const;
  Reflect.set(hull, "type", "triangle");
  const building = AutoMovieEnvironmentLayout.building({
    color: "#887766", wallThickness: 0.15, slabThickness: 0.1,
    levels: [{ id: "floor", height: 3, rooms: { hall: hull } }],
  });
  assert.equal(building.levels[0]!.rooms[0]!.outline.type, "triangle");
  assert.ok(inspect(owner, building).errors.length);
});
