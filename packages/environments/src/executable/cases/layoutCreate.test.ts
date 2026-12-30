import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieEnvironmentFeature, AutoMovieEnvironmentLayout, AutoMovieEnvironmentSpace } from "../../index";
import { environmentAnchor } from "./environmentAnchor";
import { environmentCompiler } from "./environmentCompiler";
import { compileEnvironment } from "./compileEnvironment";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { plainBox } from "../../internal/test/place-changes/plainBox";
import assert from "node:assert/strict";
import { vclose } from "@automovie/config";

import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentContent,
  IAutoMovieModelDeclaration,
  IAutoMovieStaging,
  IAutoMovieSequence,
} from "@automovie/interface";
import {
  afterAll,
  describe,
  test,
} from "vitest";

afterAll(() => environmentCompiler.close());

import { requireFixture } from "./requireFixture";
import { requireDrawnFaults } from "./requireDrawnFaults";

/** A crate a hand's width across and as high as a shin. */
const CRATE: IAutoMovieModelDeclaration = {
  id: "crate",
  name: "crate",
  type: "model",
  draw: { family: "box", units: {} },
  parts: [
    {
      id: "body",
      shape: { type: "box", width: 0.1, height: 0.3, depth: 0.1 },
    },
  ],
  physics: null,
};

const origin = {
  position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
} as const;

const stage: IAutoMovieStaging = {
  type: "staging", id: "stage",
  tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
  gravity: { x: 0, y: -9.81, z: 0 }, clearance: null,
  end: { type: "instant", id: "end" },
  bodies: [{
    id: "lot", rig: { type: "reference", target: "environment", id: "lot" },
    fixed: true, start: { in: { type: "world" }, place: origin },
  }],
  statements: [{ type: "instant", id: "end", at: { type: "second", second: 2 } }],
};

for (const scope of ["root", "nested"] as const)
  test("stages changes on axes declared by the " + scope + " place", () => {
    using owner = new AutoMovieCompiler();
    const read = (compiler: AutoMovieCompiler, onSpace: boolean | "overlap", state: string, axis = "sign") => {
      const occurrence: [string, ...string[]] = scope === "root" ? ["lot"] : ["lot", "shop"];
      const axes = { sign: ["dark", "lit"] } as const;
      const layoutAxes = onSpace === "overlap"
        ? { axes: { sign: ["dark", "dim"], weather: ["dry", "rain"] } as const }
        : onSpace ? {} : { axes };
      const sign = {
        choices: { sign: "dark" },
        entries: [{ id: "lamp", type: "place", when: { axis: "sign", option: "lit" },
          content: { type: "mass", height: 1, finish: { color: "#f0f0f0", roughness: 0.5 },
            outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 } } }],
      } as const;
      const env = AutoMovieEnvironmentLayout.create(scope === "root"
        ? { id: "lot", ...sign, axes }
        : { id: "lot", entries: [], space: AutoMovieEnvironmentSpace.compose({
            id: "row", places: [], children: [{ name: "shop", frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] },
              space: AutoMovieEnvironmentSpace.compose({
                id: "store", places: [], ...(onSpace ? { axes } : {}),
                layout: { type: "environment", id: "board", ...sign, ...layoutAxes },
              }),
            }],
          }) });
      const shot: IAutoMovieStaging = { ...stage, statements: [
        ...stage.statements,
        { type: "instant", id: "change", at: { type: "second", second: 1 } },
        { type: "set", id: "switch", occurrence, axis, to: state, at: { type: "instant", id: "change" } },
      ] };
      assert.ok(compiler.replace([env, shot]).success);
      const motion = compiler.staging.motion({ staging: stage.id });
      assert.ok(motion.value, JSON.stringify(!motion.success && motion.errors));
      return {
        states: motion.value.environmentStates?.map(({ from, choices }) => [from, choices[JSON.stringify(occurrence)]]),
        errors: motion.success ? [] : motion.errors.map(({ kind, segments, value }) => [kind, segments.at(-1), value]),
        warnings: motion.warnings ?? [],
      };
    };
    const valid = read(owner, false, "lit");
    assert.deepEqual(valid, { states: [[0, { sign: "dark" }], [1, { sign: "lit" }]], errors: [], warnings: [] });
    const nested = scope === "nested";
    if (nested) {
      assert.deepEqual(read(owner, true, "lit"), valid);
      assert.deepEqual(read(owner, "overlap", "lit"), valid);
      assert.deepEqual(read(owner, "overlap", "dim"), {
        states: [[0, { sign: "dark" }]], errors: [["reference", "to", "dim"]], warnings: [],
      });
      assert.deepEqual(read(owner, "overlap", "rain", "weather"), {
        states: [[0, { sign: "dark" }], [1, { sign: "dark", weather: "rain" }]], errors: [], warnings: [],
      });
    }
    const invalid = read(owner, nested, "missing");
    assert.deepEqual(invalid.states, [[0, { sign: "dark" }]]);
    assert.deepEqual(invalid.errors, [["reference", "to", "missing"]]);
    assert.deepEqual(invalid.warnings, []);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(read(fresh, nested, "missing"), invalid);
    assert.deepEqual(read(owner, nested, "lit"), valid);
  });

test("a prepared shot follows layout north and the model viewing distance independently", () => {
  using owner = new AutoMovieCompiler();
  const film: IAutoMovieSequence = {
    type: "sequence", id: "film", name: null, rate: { numerator: 24, denominator: 1 },
    entries: [{
      type: "play", id: "play", playbackRate: 1, trim: null, transition: null,
      shot: {
        type: "shot", id: "shot", name: null,
        scene: {
          type: "scene", id: "scene", name: null,
          environment: { type: "reference", target: "environment", id: "lot" },
          staging: { type: "reference", target: "staging", id: stage.id },
          sky: { type: "angles", elevationDeg: 0, azimuthDeg: 0 },
        },
        source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 2 } },
        subjects: [],
        placement: { type: "fixed", frame: { ...origin, position: { x: 0, y: 0, z: 3 } } },
        solve: { type: "track" },
        lens: { focalLength: 35, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
        focus: { type: "distance", metres: 3 },
        exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
        clearance: { type: "refuse", radius: 0.1 }, lightSet: null,
      },
    }],
  };
  const read = (compiler: AutoMovieCompiler, northBearingDeg: number, minimumViewingDistance: number) => {
    const env = AutoMovieEnvironmentLayout.create({
      id: "lot", northBearingDeg, entries: [{
        id: "screen", type: "place", content: AutoMovieEnvironmentFeature.model({
          model: { part: plainBox([2, 2, 2]) }, minimumViewingDistance,
        }),
      }],
    });
    const written = compiler.replace([env, stage, film]);
    assert.ok(written.success, JSON.stringify(!written.success && written.errors));
    const reader = compiler.film.prepare("film");
    assert.ok(reader.success, JSON.stringify(!reader.success && reader.errors));
    const sample = reader.value.read(1);
    assert.ok(sample.success && sample.value.picture.type === "play", JSON.stringify(!sample.success && sample.errors));
    const view = sample.value.picture.view;
    const sun = view.lighting?.lights[0]?.light;
    assert.ok(sun);
    return {
      direction: AutoMovieGeometryQuaternion.rotateVector(sun.transform.rotation, { x: 0, y: 0, z: 1 }),
      paths: view.environment?.placements.map(({ path }) => path),
      warnings: (reader.warnings ?? []).map(({ segments, severity }) => [segments.slice(-3), severity]),
    };
  };
  const north = read(owner, 0, 2);
  assert.deepEqual(north.paths, [["screen"]]);
  assert.deepEqual(north.warnings, []);
  assert.ok(vclose(north.direction, { x: 0, y: 0, z: 1 }, 1e-12));
  const east = read(owner, 90, 2);
  assert.ok(vclose(east.direction, { x: 1, y: 0, z: 0 }, 1e-12));
  assert.deepEqual(east.paths, north.paths);
  assert.deepEqual(east.warnings, []);
  const close = read(owner, 90, 2.01);
  assert.deepEqual(close, { ...east, warnings: [[["environment", "screen", "minimumViewingDistance"], "error"]] });
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, 90, 2.01), close);
  assert.deepEqual(read(owner, 0, 2), north);
});

describe("AutoMovieEnvironmentLayout.create references", (): void => {
  const table = (): IAutoMovieEnvironmentContent =>
    AutoMovieEnvironmentFeature.model({
        model: CRATE,
        anchors: {
          top: {
            position: { x: 0.02, y: 0.3, z: -0.01 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
      });
  const cup = (): IAutoMovieEnvironmentContent =>
    AutoMovieEnvironmentFeature.model({ model: CRATE });

  test("places an entry on the anchor of one declared after it, and keeps the source order", (): void => {
    const environment: IAutoMovieCompiledEnvironment = requireFixture(
      compileEnvironment({
        id: "site",
        entries: [
          { id: "cup", type: "place", content: cup(), place: { on: ["table", "top"] } },
          {
            id: "table",
            type: "place", content: table(),
            place: { offset: { x: 2, y: 0, z: 3 } },
          },
        ],
      }),
    );
    assert.deepEqual(
      environment.placements.map(({ id }) => id),
      ["site/cup", "site/table"],
    );
    const top = environmentAnchor(environment, "table", "top").position;
    assert.ok(
      vclose(environment.placements[0]!.frame.position, top, 1e-9),
      JSON.stringify([environment.placements[0]!.frame.position, top]),
    );
    assert.ok(
      vclose(
        top,
        AutoMovieGeometryVector3.add(environment.placements[1]!.frame.position, {
          x: 0.02,
          y: 0.3,
          z: -0.01,
        }),
        1e-9,
      ),
      JSON.stringify(top),
    );
  });

  test("reports an anchor no entry has, naming the anchors there are", (): void => {
    const result = compileEnvironment({
      id: "site",
      entries: [
        { id: "table", type: "place", content: table() },
        { id: "cup", type: "place", content: cup(), place: { on: ["table", "side"] } },
      ],
    });
    const faults = requireDrawnFaults(result);
    const fault = faults.find(
      ({ path }) => path === "$.entries.cup.place.on",
    );
    assert.ok(fault !== undefined, JSON.stringify(faults));
    assert.deepEqual(fault.value, ["table", "side"]);
    assert.ok(
      "feasible" in fault &&
        fault.feasible?.kind === "alternatives" &&
        fault.feasible.values.includes("table/top"),
      JSON.stringify(fault),
    );
  });

  test("reports entries that stand on each other, naming the circle once", (): void => {
    const result = compileEnvironment({
      id: "site",
      entries: [
        { id: "a", type: "place", content: cup(), place: { on: ["b"] } },
        { id: "b", type: "place", content: cup(), place: { on: ["a"] } },
        { id: "c", type: "place", content: cup() },
      ],
    });
    const faults = requireDrawnFaults(result);
    assert.equal(faults.length, 1, JSON.stringify(faults));
    assert.match(faults[0]!.path, /^\$\.entries\.(a|b)\.place\.on$/);
    assert.match(faults[0]!.reason, /wait for each other/);
  });
});
