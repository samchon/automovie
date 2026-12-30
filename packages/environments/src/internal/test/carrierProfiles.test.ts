import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieEnvironmentDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieEnvironmentLayout,
  AutoMovieEnvironmentLift,
  AutoMovieEnvironmentRide,
  AutoMovieEnvironmentStructure,
  AutoMovieEnvironmentTrack,
} from "../../index";
import { plainBox } from "./place-changes/plainBox";
import { plainDoor } from "./place-changes/plainDoor";

const path = { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 15 }] };
const platform = { length: 3, width: 1.5, thickness: 0.18 };
const block = plainBox([0.4, 0.4, 0.4]);
const neighbor = {
  type: "place", id: "neighbor", content: { type: "object", model: { part: block } },
  place: { offset: { x: 30, y: 0, z: 0 } },
} as const;

const finish = { color: "#686868", roughness: 0.5 };
const lift = {
  car: { part: plainDoor() }, entrances: { front: {
    site: "gate", joints: ["swing"],
    doors: { type: "model", model: { part: plainDoor() }, joints: ["swing"], aperture: "way" },
  } },
  rest: { stop: "low", doors: "closed" }, stops: { low: 0, high: 3 },
  gap: 0.15, landingDepth: 1.5,
  build: { wall: 0.05, slab: 0.05, pit: 0.25, overhead: 0.5, shaft: finish, landing: finish },
} as const;

for (const kind of ["Layout", "Structure"] as const)
  test(kind + ".building retains an ordinary model in an outlined opening", () => {
    using owner = new AutoMovieCompiler();
    const faults = ["aperture", "joint", "width", "height"] as const;
    const read = (session: AutoMovieCompiler, depth: number, fault?: typeof faults[number]) => {
      const pane = {
        type: "model", id: "pane", name: "pane", draw: { family: "pane", units: {} },
        parts: [{ id: "panel", shape: {
          type: "box", width: fault === "width" ? 1.2 : 1, height: fault === "height" ? 2.2 : 2, depth,
        } }], physics: null,
      } as const;
      const building: AutoMovieEnvironmentLayout.IBuildingProps = {
        color: "#887766", wallThickness: 0.15, slabThickness: 0.1,
        levels: [{ id: "ground", height: 3,
          rooms: { hall: { type: "rectangle", value: { x: 0, z: 0, width: 6, depth: 4 } } },
          openings: [{
            id: "exit", kind: "door", between: { from: "hall", to: null }, offset: 0,
            edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } },
            outline: [{ x: -0.5, y: 0 }, { x: 0.5, y: 0 }, { x: 0.5, y: 2 }, { x: -0.5, y: 2 }],
            fill: {
              type: "model", model: pane,
              ...(fault === "aperture" ? { aperture: "absent" } : {}),
              ...(fault === "joint" ? { joints: ["absent"] } : {}),
            },
          }],
        }],
      };
      const declaration: IAutoMovieEnvironmentDeclaration = kind === "Layout"
        ? { type: "environment", id: "house", entries: [
            neighbor, { type: "place", id: "building", content: AutoMovieEnvironmentLayout.building(building) },
          ] }
        : { type: "environment", id: "house", entries: [neighbor],
            space: AutoMovieEnvironmentStructure.building({ id: "floor", building }) };
      const result = session.environment.compile(declaration);
      const errors = result.success ? [] : result.errors.map(({ kind, segments, reason }) => ({ kind, segments, reason }));
      assert.ok(result.value, JSON.stringify(errors));
      const adjacent = result.value.placements.filter(({ path }) => path[0] === "neighbor");
      assert.equal(adjacent.length, 1);
      const display = session.environment.display(result.value);
      assert.ok(display.value, JSON.stringify(errors));
      assert.ok(display.value.some(({ placement }) => placement === "house/neighbor"));
      const paneParts = display.value.filter(({ placement }) => placement.includes("/exit"))
        .flatMap(({ model }) => model.parts.map(({ geometry }) => geometry));
      assert.ok(paneParts.length, JSON.stringify(display.value.map(({ placement }) => placement)));
      if (!fault) assert.deepEqual(errors, []);
      if (fault === "width" || fault === "height") {
        const pane = result.value.placements.find(({ path }) => path.at(-1) === "exit");
        assert.ok(pane?.bounds);
        const { min, max } = pane.bounds;
        assert.ok(Math.abs(max.x - min.x - (fault === "width" ? 1.2 : 1)) < 1e-9);
        assert.ok(Math.abs(max.y - min.y - (fault === "height" ? 2.2 : 2)) < 1e-9);
        const room = result.value.spaces.find(({ path }) => path.at(-1) === "hall");
        assert.ok(room);
        const faces = session.environment.roomFaces({ environment: result.value, spaceId: room.id });
        const cut = faces.value?.flatMap(({ openings }) => openings).find(({ placement }) => placement === pane.id);
        assert.ok(cut);
        const xs = cut.outline.map(({ x }) => x);
        const ys = cut.outline.map(({ y }) => y);
        assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - 1) < 1e-9);
        assert.ok(Math.abs(Math.max(...ys) - Math.min(...ys) - 2) < 1e-9);
      }
      return {
        paneParts, paths: result.value.placements.map(({ path }) => path), errors,
        warnings: result.warnings ?? [],
        neighbor: adjacent.map(({ path, frame, bounds }) => ({ path, frame, bounds })),
      };
    };
    const before = read(owner, 0.03);
    const after = read(owner, 0.06);
    assert.notDeepEqual(after.paneParts, before.paneParts);
    assert.deepEqual(after.paths, before.paths);
    assert.deepEqual(after.neighbor, before.neighbor);
    assert.deepEqual(after.warnings, before.warnings);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(read(fresh, 0.06), after);
    const invalid = faults.map((fault) => read(owner, 0.03, fault));
    for (const [i, fault] of faults.entries()) {
      const bad = invalid[i]!;
      const reason = fault === "aperture" ? /Missing or unmeasured aperture/ : fault === "joint" ? /Missing panel joint/
        : fault === "width" ? /frame width .* exceeds outline width/ : /frame height .* exceeds outline height/;
      assert.equal(bad.errors.length, 1, JSON.stringify(bad.errors));
      const finding = bad.errors[0]!;
      assert.equal(finding.kind, "placement");
      const at = ["entries", "building", "content", "levels", "ground", "openings", "exit", "fill"];
      assert.deepEqual(finding.segments, kind === "Layout" ? at : ["space", "layout", ...at]);
      assert.match(finding.reason, reason);
      assert.deepEqual(bad.paths, before.paths);
      assert.deepEqual(bad.neighbor, before.neighbor);
      assert.deepEqual(bad.warnings, before.warnings);
      if (fault === "aperture" || fault === "joint") assert.deepEqual(bad.paneParts, before.paneParts);
      assert.deepEqual(read(fresh, 0.03, fault), bad);
      assert.deepEqual(read(owner, 0.03), before);
    }
  });

for (const kind of ["Layout", "Lift", "Structure"] as const)
  test(kind + ".lift diagnoses missing sites and joints on a supplied car beside a sound placement", () => {
    using owner = new AutoMovieCompiler();
    const read = (session: AutoMovieCompiler, fault?: "site" | "joint") => {
      const scene = session.model.product({
        type: "part-model", id: "platform", root: { part: plainBox([1, 0.2, 1]) },
      }, { type: "scene" });
      assert.ok(scene.success, JSON.stringify(!scene.success && scene.errors));
      const { id: _id, ...model } = scene.value;
      const car = { type: "supplied-model", id: "cab", source: { type: "asset", model } } as const;
      const props = {
        ...lift, car, runs: "top", unlocking: 0.35,
        entrances: { front: {
          site: fault === "site" ? "absent" : "top",
          joints: fault === "joint" ? ["absent"] : [],
        } },
      };
      const declaration: IAutoMovieEnvironmentDeclaration = kind === "Structure"
        ? { type: "environment", id: "house", entries: [neighbor],
            space: AutoMovieEnvironmentStructure.lift({ id: "shaft", lift: props }) }
        : { type: "environment", id: "house", entries: [neighbor, {
            type: "place", id: "lift", content: kind === "Lift"
              ? AutoMovieEnvironmentLift.lift(props) : AutoMovieEnvironmentLayout.lift(props),
          }] };
      const result = session.environment.compile(declaration);
      const errors = result.success ? [] : result.errors.map(({ kind, segments, reason }) => ({ kind, segments, reason }));
      assert.ok(result.value, JSON.stringify(errors));
      const display = session.environment.display(result.value);
      assert.ok(display.value?.some(({ placement }) => placement === "house/neighbor"), JSON.stringify(errors));
      assert.ok(result.value.placements.some(({ path }) => path.join("/") === "lift/cab"), JSON.stringify(errors));
      return { errors, paths: result.value.placements.map(({ path }) => path) };
    };
    const before = read(owner);
    assert.deepEqual(before.errors, []);
    const invalid = [read(owner, "site"), read(owner, "joint")];
    for (const [i, field] of (["site", "joint"] as const).entries()) {
      using fresh = new AutoMovieCompiler();
      const bad = invalid[i]!;
      assert.ok(bad.errors.some(({ kind, segments, reason }) => kind === "placement" &&
        segments.includes("front") && segments.includes(field === "site" ? "site" : "joints") &&
        reason.includes("absent")), JSON.stringify(invalid.map((shot) => shot.errors)));
      assert.deepEqual(read(fresh, field), bad);
      assert.deepEqual(read(owner), before);
    }
  });

for (const kind of ["Layout", "Lift", "Structure"] as const)
  test(kind + ".lift reads the door profile in the compiled track and moves the selected landing", () => {
    using owner = new AutoMovieCompiler();
    const read = (session: AutoMovieCompiler, unlocking: AutoMovieEnvironmentLift.IProps["unlocking"]) => {
      const plate = {
        type: "model", id: "plate", name: "plate", draw: { family: "plate", units: {} },
        parts: [{ id: "panel", shape: { type: "box", width: 0.05, height: 0.1, depth: 0.02 } }], physics: null,
      } as const;
      const props = { ...lift, unlocking, call: { model: plate, y: 1 } };
      assert.deepEqual(
        AutoMovieEnvironmentLayout.lift({ ...props, car: lift.car.part }),
        AutoMovieEnvironmentLayout.lift(props),
      );
      const request: IAutoMovieEnvironmentDeclaration = kind === "Structure"
        ? { type: "environment", id: "shaft", entries: [], space: AutoMovieEnvironmentStructure.lift({ id: "placed", lift: props }) }
        : { type: "environment", id: "shaft", entries: [{
            type: "place", id: "lift", content: kind === "Lift"
              ? AutoMovieEnvironmentLift.lift(props)
              : AutoMovieEnvironmentLayout.lift(props),
          }] };
      const result = session.environment.compile(request);
      assert.ok(result.success, JSON.stringify(!result.success && result.errors));
      const track = session.environment.track({ environment: result.value, path: ["lift"] });
      assert.ok(track.success, JSON.stringify(!track.success && track.errors));
      const rows = track.value.couplings?.map((law) => {
        assert.equal(law.type, "sum");
        return law.terms[1]?.table?.rows;
      });
      const pose = session.environment.pose({
        environment: result.value, at: 0,
        states: [
          { path: ["lift"], state: { cab: [0.2] } },
          { path: ["lift", "cab"], state: { swing: [60] } },
        ],
      });
      assert.ok(pose.success, JSON.stringify(!pose.success && pose.errors));
      const display = session.environment.display(pose.value);
      assert.ok(display.success, JSON.stringify(!display.success && display.errors));
      const inStop = (name: string) => display.value.filter(({ placement }) =>
        placement.includes("/stops/" + name + "/doors")).flatMap(({ model }) => model.parts.map(({ transform }) => transform));
      const plates = display.value.filter(({ placement }) => placement.includes("/call")).map(({ placement }) => placement);
      assert.equal(plates.length, 2, JSON.stringify(display.value.map(({ placement }) => placement)));
      return { rows, low: inStop("low"), high: inStop("high"), plates };
    };
    const before = read(owner, 0.35);
    assert.ok(before.low.length && before.high.length);
    assert.deepEqual(before.rows?.map((rows) => rows?.map(({ at }) => at)), [
      [-0.35, -0.175, 0.175, 0.35], [-0.35, -0.175, 0.175, 0.35],
    ]);
    const after = read(owner, 0.2);
    assert.deepEqual(after.rows?.map((rows) => rows?.map(({ at }) => at)), [
      [-0.2, -0.1, 0.1, 0.2], [-0.2, -0.1, 0.1, 0.2],
    ]);
    assert.notDeepEqual(after.low, before.low);
    assert.deepEqual(after.high, before.high);
    assert.deepEqual(after.plates, before.plates);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(after, read(fresh, 0.2));
    const profile = { rows: [
      { at: -0.2, value: 0 }, { at: 0, value: 1 }, { at: 0.2, value: 1 }, { at: 0.3, value: 0 },
    ] };
    const custom = read(owner, profile);
    assert.deepEqual(custom.rows, [profile.rows, profile.rows]);
    assert.notDeepEqual(custom.low, after.low);
    assert.notDeepEqual(custom.low, before.low);
    assert.deepEqual(custom.high, before.high);
    assert.deepEqual(read(fresh, profile), custom);
    assert.deepEqual(read(owner, 0.35), before);
  });

for (const kind of ["Track.carrier", "Ride.trackedRide", "Ride.trackedRideSpace"] as const)
  test(kind + " compiles the dimensions of a rail pair and identifies each faulty field", () => {
    using owner = new AutoMovieCompiler();
    const base = { gauge: 1.25, width: 0.125, height: 0.12 };
    const read = (session: AutoMovieCompiler, rail: typeof base) => {
      const declaration: IAutoMovieEnvironmentDeclaration = kind === "Ride.trackedRideSpace"
        ? {
            type: "environment", id: "yard", entries: [neighbor],
            space: AutoMovieEnvironmentRide.trackedRideSpace({
              id: "line", path, rail, platform, cars: [{ id: "car", part: block, rest: 3 }],
            }),
          }
        : {
            type: "environment", id: "yard", entries: [neighbor, {
              type: "place", id: "line",
              content: kind === "Track.carrier"
                ? AutoMovieEnvironmentTrack.carrier({
                    way: path, sections: [AutoMovieEnvironmentTrack.section(rail)],
                    cars: [{ id: "car", model: block, rest: 3 }],
                  })
                : AutoMovieEnvironmentRide.trackedRide({
                    path, rail, platform, car: { part: block }, boarding: "top", rest: 3, stops: {},
                  }),
            }],
          };
      const result = session.environment.compile(declaration);
      assert.ok(result.value, JSON.stringify(!result.success && result.errors));
      if (result.success) {
        const track = session.environment.track({
          environment: result.value, path: [kind === "Ride.trackedRideSpace" ? "track" : "line"],
        });
        assert.ok(track.success, JSON.stringify(!track.success && track.errors));
        const outlines = track.value.sections?.find(({ id }) => id === "track")?.outlines;
        assert.ok(outlines);
        if (rail.gauge === 1.25 && rail.width === 0.125) assert.equal(outlines[1]![0]!.x, 0.5625);
        if (rail.gauge === 1.5) assert.equal(outlines[0]![1]!.x, -0.6875);
      }
      const display = session.environment.display(result.value);
      assert.ok(display.value);
      assert.ok(display.value.some(({ placement }) => placement === "yard/neighbor"));
      return {
        errors: result.success ? [] : result.errors.map(({ kind, segments }) => ({ kind, segments })),
        draws: display.value.map(({ model }) => model.parts.map(({ geometry }) => geometry)),
        neighbor: result.value.placements.find(({ path }) => path[0] === "neighbor"),
      };
    };
    const first = read(owner, base);
    assert.deepEqual(first.errors, []);
    assert.ok(first.neighbor);
    for (const edit of [{ gauge: 1.5 }, { width: 0.2 }, { height: 0.3 }]) {
      using fresh = new AutoMovieCompiler();
      const changed = read(owner, { ...base, ...edit });
      assert.deepEqual(changed.errors, []);
      assert.notDeepEqual(changed.draws, first.draws);
      assert.deepEqual(changed.neighbor, first.neighbor);
      assert.deepEqual(read(fresh, { ...base, ...edit }), changed);
      assert.deepEqual(read(owner, base), first);
    }
    for (const [field, value] of [
      ["gauge", base.width], ["gauge", 0.0625], ["gauge", 0], ["gauge", -1.25],
      ["width", 0], ["width", -0.125], ["height", 0], ["height", -0.12],
    ] as const) {
      using fresh = new AutoMovieCompiler();
      const input = { ...base, [field]: value };
      const bad = read(owner, input);
      const expected = kind === "Ride.trackedRideSpace" ? "range" : "placement";
      assert.equal(bad.errors.filter(({ kind, segments }) =>
        kind === expected && segments.slice(-2).join("/") === "pair/" + field).length, 1,
      JSON.stringify({ input, errors: bad.errors }));
      assert.deepEqual(bad.neighbor, first.neighbor);
      assert.deepEqual(read(fresh, input), bad);
      assert.deepEqual(read(owner, base), first);
    }
  });
