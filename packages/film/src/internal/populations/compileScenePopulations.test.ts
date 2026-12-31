import { vclose } from "@automovie/config";
import { AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieModel,
  IAutoMoviePopulationDesign,
  IAutoMovieScenePopulation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IBinding } from "../binding/IBinding";
import { prepareStages } from "../staged/prepareStages";
import type { IScenePopulations } from "./IScenePopulations";
import { compileScenePopulations } from "./compileScenePopulations";
import { preparePopulationModels } from "./preparePopulationModels";

type Selection = IAutoMovieCompilerSelection<IBinding.Subject>;

/** Models by declaration, with a count of the readings of their parts. */
function library(sizes: Readonly<Record<string, number>>): {
  model: IAutoMovieCompilerRequest["model"];
  modelOf: ReturnType<typeof preparePopulationModels>;
  models: ReadonlyMap<string, IAutoMovieModel>;
  reads: () => number;
} {
  let reads: number = 0;
  const models: Map<string, IAutoMovieModel> = new Map();
  for (const [id, size] of Object.entries(sizes)) {
    const parts = [{
      id: "body", name: null, material: "skin", transform: null, attachedBone: null,
      geometry: { type: "primitive", shape: { type: "box", width: size, height: size, depth: size } },
    }];
    models.set(id, {
      id, name: null, origin: "generated", asset: null, body: null, materials: [],
      get parts() {
        ++reads;
        return parts;
      },
    } as unknown as IAutoMovieModel);
  }
  const model = {
    compile: ({ id }: Selection) => ({ success: true, value: { key: `key-${id}` } }),
    product: ({ key }: { key: string }) => ({ success: true, value: models.get(key.slice("key-".length))! }),
  } as unknown as IAutoMovieCompilerRequest["model"];
  return { model, modelOf: preparePopulationModels({ model }), models, reads: () => reads };
}

/** A row of two members whose model id `guest` stands for a declaration. */
function crowd(
  id: string,
  source: string,
  design: Partial<IAutoMoviePopulationDesign> = {},
  cues: Pick<IAutoMovieScenePopulation, "motions" | "marks"> = {},
): IBinding.IPopulation {
  return {
    declared: {
      design: {
        id, model: "guest", count: 2, seed: 1, anchor: { x: 0, y: 0, z: 0 }, facingDeg: 0,
        layout: { kind: "grid", rows: 1, columns: 2, spacing: { x: 1, z: 1 } },
        ...design,
      },
      models: [],
      ...cues,
    },
    models: new Map([["guest", { target: "model", id: source, scope: [] } as unknown as Selection]]),
  } as unknown as IBinding.IPopulation;
}

// A scene without an environment may ask nothing of one.
const REQUEST: Pick<IAutoMovieCompilerRequest, "environment"> = {
  get environment(): IAutoMovieCompilerRequest["environment"] {
    throw new Error("A crowd without a place asked for an environment.");
  },
};

function compile(
  modelOf: ReturnType<typeof preparePopulationModels>,
  ...declared: readonly IBinding.IPopulation[]
): IScenePopulations {
  return compileScenePopulations(REQUEST, modelOf, {
    scene: { target: "scene", id: "square", scope: [] },
    declared, environment: null, bodies: new Set(["lead"]), rides: () => false,
  });
}

describe("compileScenePopulations", (): void => {
  test("prepareStages compiles once per scene and environment across shots", () => {
    const { model } = library({ small: 1 });
    const first = { key: "hall" } as unknown as IAutoMovieCompiledEnvironment;
    const second = { ...first };
    let traces = 0;
    const stages = prepareStages({
      model,
      trace(run: () => unknown) {
        ++traces;
        return { value: run(), dependency: { complete: true, digest: String(traces) } };
      },
    } as unknown as IAutoMovieCompilerRequest);
    const shot = (id: string, compiled: IAutoMovieCompiledEnvironment | null) =>
      stages.captureDependencies!(() => stages.populations!({
        scene: { target: "scene", id, scope: [] },
        declared: [crowd("a", "small")],
        environment: compiled && { id: "hall", compiled },
        bodies: new Set<string>(), rides: () => false,
      }));
    const seen = new Set<IScenePopulations>();
    for (const id of ["square", "gate"])
      for (const environment of [first, null, second]) {
        const a = shot(id, environment);
        assert.deepEqual(a.value.errors, []);
        assert.equal(a.value.crowds.length, 1);
        assert.equal(a.dependencies.length, 1);
        seen.add(a.value);
        const b = shot(id, environment);
        assert.equal(b.value, a.value);
        assert.deepEqual(b.dependencies, a.dependencies);
      }
    assert.equal(seen.size, 6);
    assert.equal(traces, 6);
  });

  test("keeps the models of two crowds apart that mean different ones by one id", (): void => {
    const { modelOf, models } = library({ small: 1, great: 4 });
    const { crowds, errors } = compile(modelOf, crowd("a", "small"), crowd("b", "great"), crowd("c", "small"));
    assert.deepEqual(errors, []);
    assert.deepEqual(crowds.map(({ crowd: { record } }) => record.id), ["a", "b", "c"]);
    for (const [i, id, size] of [[0, "small", 1], [1, "great", 4], [2, "small", 1]] as const) {
      const { record, models: drawn } = crowds[i]!.crowd;
      assert.ok(Math.abs(record.projectionRadius - (size * Math.sqrt(3)) / 2) <= 1e-12);
      assert.deepEqual([...drawn.values()], [models.get(id)]);
      assert.deepEqual([...drawn.keys()], record.prototypes.flatMap(({ lod }) => lod.map(({ runtimeModel }) => runtimeModel)));
    }
  });

  test("measures no model again after an edit of the colours or its undo", (): void => {
    const { modelOf, reads } = library({ small: 1 });
    const dressed = (colour: string) =>
      crowd("a", "small", { variation: { scale: { min: 1, max: 1 }, palette: [colour], traits: [] } });
    const [first] = compile(modelOf, dressed("#ff0000")).crowds;
    const once: number = reads();
    assert.ok(once > 0);
    const [edited] = compile(modelOf, dressed("#0000ff")).crowds;
    const [undone] = compile(modelOf, dressed("#ff0000")).crowds;
    assert.equal(reads(), once);
    assert.notEqual(edited!.crowd.record.digest, first!.crowd.record.digest);
    assert.deepEqual(undone!.crowd.record, first!.crowd.record);
    // A preparation of its own finds the same record and measures the model for it.
    const fresh = library({ small: 1 });
    assert.deepEqual(compile(fresh.modelOf, dressed("#ff0000")).crowds[0]!.crowd.record, first!.crowd.record);
    assert.equal(fresh.reads(), once);
  });

  test("tells each finding at its place in the scene and compiles the rest", (): void => {
    const { modelOf } = library({ small: 1 });
    const { crowds, errors } = compile(
      modelOf,
      crowd("a", "small"),
      crowd("b", "small", { heroes: [{ slot: 0, actor: "ghost" }, { slot: 1, actor: "lead" }, { slot: 7, actor: "lead" }] }, {
        marks: [
          { id: "far", start: 0, end: 1, marks: [{ slot: 9, lateral: 0, depth: 0 }] },
          { id: "near", start: 1, end: 2, marks: [{ slot: 0, lateral: 0, depth: 3 }] },
        ],
      }),
    );
    const told: string[] = errors.map(({ segments }) => segments.join("/"));
    assert.ok(told.includes("scene/populations/1/design/heroes/0/actor"), told.join());
    // The hero before it has no body and is left out. This one keeps its index of the scene.
    assert.ok(told.includes("scene/populations/1/design/heroes/2/slot"), told.join());
    assert.ok(told.includes("scene/populations/1/marks/0/marks/0/slot"), told.join());
    assert.ok(told.every((path) => path.startsWith("scene/populations/1/")), told.join());
    assert.equal(crowds.length, 2);
    const { record, slotMotions } = crowds[1]!.crowd;
    assert.deepEqual(record.heroes.map(({ slot, actor }) => [slot, actor]), [[1, "lead"]]);
    // The mark that can be reached becomes a cue of its member, which rests half a metre to the left.
    assert.deepEqual(slotMotions.map(({ formation, slots, to }) => [formation, slots, to.offset]), [["b", [0], { x: 0.5, y: 0, z: 3 }]]);
  });

  test("seats and leads the crowds in the environment of the scene, each part of it read once", (): void => {
    const { modelOf } = library({ small: 1 });
    const calls: string[] = [];
    const answer = (name: string, value: unknown) => (): unknown => {
      calls.push(name);
      return { success: true, value };
    };
    const gate = { path: ["gate"], frame: { position: { x: 3, y: 9, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    // A yard with a well in it rises half a metre per metre along +Z, and a lane runs up.
    const request = {
      environment: {
        anchors: answer("anchors", [gate]),
        collisionWorld: answer("ground", {
          anchored: [{
            id: "yard",
            geometry: {
              kind: "ground", rule: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0.5 }, holes: [[]],
              boundary: [[-20, -20], [20, -20], [20, 20], [-20, 20]].map(([x, z]) => ({ x, y: 0, z })),
            },
          }],
        }),
        routeGraph: answer("ways", {
          links: [{ connectorId: "lane", sections: [{ points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 5, z: 10 }] }] }],
        }),
      },
    } as unknown as Pick<IAutoMovieCompilerRequest, "environment">;
    const march: Partial<IAutoMoviePopulationDesign> = {
      layout: { kind: "path", along: { route: "lane" }, spacing: 2 }, grounded: true,
    };
    const { crowds, errors } = compileScenePopulations(request, modelOf, {
      scene: { target: "scene", id: "square", scope: [] },
      declared: [
        crowd("guards", "small", { count: 1, place: { environment: "hall", sites: [["gate"]], ground: true } }),
        crowd("a", "small", march), crowd("b", "small", march),
      ],
      environment: { id: "court", compiled: {} as unknown as IAutoMovieCompiledEnvironment },
      bodies: new Set<string>(), rides: ([name]) => name === "gate",
    });
    assert.deepEqual([...calls].sort(), ["anchors", "ground", "ways"]);
    assert.deepEqual(errors.map(({ segments, value }) => [segments.join("/"), value]), [
      ["scene/populations/0/design/place/environment", "hall"],
      ["scene/populations/0/design", "yard"], ["scene/populations/1/design", "yard"], ["scene/populations/2/design", "yard"],
    ]);
    const [guards, ...marching] = crowds;
    assert.deepEqual(guards!.riders, [{ slot: 0, ...gate }]);
    assert.deepEqual(guards!.crowd.riders, [0]);
    const guard = AutoMovieGeometryPopulationRuntime.preparePopulationSlot(guards!.crowd.record)(0);
    assert.ok(vclose(guard.position, { x: 3, y: 2, z: 4 }, 1e-12), JSON.stringify(guard.position));
    assert.equal(marching.length, 2);
    for (const { crowd: { record, riders } } of marching) {
      const member = AutoMovieGeometryPopulationRuntime.preparePopulationSlot(record);
      const [first, second] = [member(0).position, member(1).position];
      assert.ok(vclose(second, { x: first.x, y: first.y + 1, z: first.z + 2 }, 1e-12), JSON.stringify([first, second]));
      assert.ok(Math.abs(first.y - first.z / 2) <= 1e-12);
      assert.deepEqual(riders, []);
    }
  });

  test("names the crowd in its cues and keeps the last of two crowds with one id", (): void => {
    const { modelOf } = library({ small: 1 });
    const rest = { translation: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0, spacingScale: { lateral: 1, depth: 1 } };
    const { crowds, errors } = compile(
      modelOf,
      crowd("a", "small"),
      crowd("a", "small", { count: 1 }, { motions: [{ id: "go", start: 0, end: 1, from: rest, to: rest, easing: "linear" }] }),
    );
    assert.equal(crowds.length, 1);
    assert.equal(crowds[0]!.crowd.record.count, 1);
    assert.deepEqual(crowds[0]!.crowd.motions.map(({ id, formation }) => [id, formation]), [["go", "a"]]);
    assert.deepEqual(crowds[0]!.crowd.riders, []);
    assert.equal(errors.length, 1);
  });
});
