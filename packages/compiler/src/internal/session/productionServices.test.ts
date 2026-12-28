import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerModelProvider,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePartModel,
  IAutoMovieResult,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { finding } from "../diagnostics/finding";
import { box } from "../test/box";
import { createBarrierStaging } from "../test/createBarrierStaging";
import { saloonModel } from "../test/saloonRooms";
import type { ISession } from "./ISession";
import { createSession } from "./createSession";
import { productionServices } from "./productionServices";

test("real AutoMovieGeometryModel.install routes provider host.assemble through model.assembly without double assembly (#8747)", (): void => {
  const executed: string[] = [];
  let brokenMaterial: boolean = false;
  const paint: IAutoMovieMaterial = {
    id: "paint",
    name: "paint",
    baseColor: { r: 0.5, g: 0.6, b: 0.7, a: 1, hex: "#8099b3" },
    metallic: 0,
    roughness: 0.5,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
  };
  const partDecl = (width: number): IAutoMoviePartModel => ({
    type: "part-model",
    id: "assembled-prop",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width, height: 1, depth: 1 },
          material: "wood",
          weight: { type: "measured", kg: 1 },
        },
        ports: {
          origin: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        },
      },
    },
  });
  const assembledProvider: IAutoMovieCompilerModelProvider = {
    products: { "part-model": ["scene"] },
    install(registry, host) {
      assert.ok(host !== undefined, "AutoMovieGeometryModel.install must inject host.assemble");
      const build = registry.register<
        { readonly id: string; readonly broken: boolean },
        IAutoMovieModel,
        IAutoMovieModelReader.Finding,
        IAutoMovieModel | null
      >({
        name: "test.assembledPropScene",
        execute(context, { input: { id, broken } }) {
          const member = context.member("part-model", id);
          const root = member?.field("root")?.value;
          const width: number =
            root?.part.type === "leaf" &&
            root.part.element.shape.type === "box" &&
            typeof root.part.element.shape.width === "number"
              ? root.part.element.shape.width
              : 1;
          return host.assemble(context, {
            id,
            name: id,
            materials: [paint],
            rig: {
              rig: {
                type: "rig",
                id: "prop-rig",
                links: [{ id: "spine", mass: null, solids: [] }],
                joints: [],
                materials: [],
              },
              root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            },
            parts: [
              {
                id: "torso",
                name: null,
                attachedBone: "spine",
                material: "paint",
                transform: null,
                geometry: { type: "primitive", shape: { type: "box", width, height: 1, depth: 1 } },
              },
              ...(broken
                ? [{
                    id: "bad-trim",
                    name: null,
                    attachedBone: "spine",
                    material: "missing-paint",
                    transform: null,
                    geometry: { type: "primitive" as const, shape: { type: "box" as const, width: 0.2, height: 0.2, depth: 0.2 } },
                  }]
                : []),
            ],
          });
        },
      });
      return (request) => {
        function product<const T extends IAutoMovieCompilerModel.IProduct>(
          ...args: T
        ): IAutoMovieResult<
          IAutoMovieModelProducts[T[1]["type"]],
          IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">,
          IAutoMovieModelProducts[T[1]["type"]] | null
        >;
        function product(
          source: IAutoMovieCompilerModel.IProduct[0],
          demand: IAutoMovieCompilerModel.IProduct[1],
        ): IAutoMovieResult<
          IAutoMovieModelProducts[keyof IAutoMovieModelProducts],
          IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">,
          IAutoMovieModelProducts[keyof IAutoMovieModelProducts] | null
        > {
          const id: string =
            typeof source === "string"
              ? source
              : "id" in source
                ? source.id
                : "assembled-prop";
          if (demand.type === "scene") {
            return request.run(
              { selection: { target: "part-model", id } },
              (context) => build(context, { input: { id, broken: brokenMaterial } }),
            );
          }
          return {
            success: false,
            value: null,
            errors: [
              finding("unsupported", [], [], demand.type, "scene", "Only scene is provided.", "Request scene."),
            ],
          };
        }
        return { product };
      };
    },
  };
  const session: ISession = createSession(
    {
      observe({ type, name }) {
        if (type === "execute") executed.push(name);
      },
    },
    {
      ...productionServices,
      model: (registry) => AutoMovieGeometryModel.install(registry, [assembledProvider]),
    },
  );
  try {
    assert.ok(session.database.submit("", [partDecl(2)]).success);
    const model = session.open("").model;
    const ref = { type: "reference" as const, target: "part-model" as const, id: "assembled-prop" };

    // 1. Cold scene runs model.assembly ONCE, zero model.supplied, preserves rig and attachedBone.
    executed.length = 0;
    const cold = model.product(ref, { type: "scene" });
    assert.ok(cold.success, JSON.stringify(cold.success ? [] : cold.errors));
    assert.equal(cold.value.id, "assembled-prop");
    assert.equal(cold.value.rig?.rig.id, "prop-rig");
    assert.equal(cold.value.parts[0]?.attachedBone, "spine");
    assert.equal(executed.filter((n) => n === "model.assembly").length, 1);
    assert.equal(executed.filter((n) => n === "model.supplied").length, 0);

    // 2. Warm repeat and model.compile reuse assembled result with 0 extra model.assembly runs.
    executed.length = 0;
    const repeat = model.product(ref, { type: "scene" });
    assert.deepEqual(repeat, cold);
    const compiled = model.compile(ref);
    assert.ok(compiled.success, JSON.stringify(compiled.success ? [] : compiled.errors));
    assert.equal(compiled.value.model.id, "assembled-prop");
    assert.equal(compiled.value.model.parts[0]?.attachedBone, "spine");
    const publishedScene = model.product(compiled.value, { type: "scene" });
    assert.ok(publishedScene.success);
    assert.equal(publishedScene.value.rig?.rig.id, "prop-rig");
    assert.equal(publishedScene.value.parts[0]?.attachedBone, "spine");
    assert.equal(executed.filter((n) => n === "model.assembly").length, 0);

    // 3. Unrelated edit triggers 0 model.assembly runs; editing the prop triggers exactly 1.
    executed.length = 0;
    assert.ok(session.database.submit("", { add: [box(3)] }).success);
    assert.ok(model.product(ref, { type: "scene" }).success);
    assert.equal(executed.filter((n) => n === "model.assembly").length, 0);

    executed.length = 0;
    assert.ok(session.database.submit("", { update: [partDecl(4)] }).success);
    const updated = model.product(ref, { type: "scene" });
    assert.ok(updated.success);
    assert.equal(executed.filter((n) => n === "model.assembly").length, 1);
    assert.equal(executed.filter((n) => n === "model.supplied").length, 0);

    // 4. Recoverable assembly defect retains usable partial model with attachedBone beside located error.
    brokenMaterial = true;
    executed.length = 0;
    const partial = model.product(ref, { type: "scene" });
    assert.equal(partial.success, false);
    assert.ok(partial.value !== null);
    assert.equal(partial.value.parts[0]?.attachedBone, "spine");
    assert.ok(partial.errors.length > 0);
    assert.equal(executed.filter((n) => n === "model.assembly").length, 1);
  } finally {
    session.database.close();
  }
});

test("planned mid-request release bounds staging.report and parts.prepare under zero capacity while preserving warm reuse (#8750)", (): void => {
  const zeroEvicts: string[] = [];
  const warmRuns: string[] = [];
  const zeroSession: ISession = createSession(
    {
      capacity: 0,
      observe({ type, name }) {
        if (type === "evict") zeroEvicts.push(name);
      },
    },
    productionServices,
  );
  using warm = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute") warmRuns.push(name);
    },
  });

  try {
    // 1. staging.report releases played/checkedReport intermediates immediately at capacity: 0
    //    while producing identical report output and preserving warm reuse on normal capacity.
    const staging: IAutoMovieStaging = createBarrierStaging();
    assert.ok(zeroSession.database.submit("", [staging]).success);
    assert.ok(warm.replace([staging]).success);
    const zeroView = zeroSession.open("");
    const zeroReport = zeroView.staging.report({ staging: staging.id });
    const warmReport = warm.staging.report({ staging: staging.id });
    assert.ok(zeroReport.success && warmReport.success);
    assert.deepEqual(zeroReport, warmReport);
    assert.equal(zeroSession.database.memory().retained, 0);
    assert.ok(zeroEvicts.includes("stagingCompilation.played"), JSON.stringify(zeroEvicts));
    warmRuns.length = 0;
    assert.deepEqual(warm.staging.report({ staging: staging.id }), warmReport);
    assert.deepEqual(warmRuns, []);

    // 2. parts.prepare releases top-level partModel.compile at capacity: 0 without breaking shared
    //    child references, preserves exact reader pose parity, and preserves warm reuse on normal capacity.
    const child: IAutoMoviePartModel = {
      type: "part-model",
      id: "shared-leaf",
      root: {
        part: {
          type: "leaf",
          element: {
            shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
            material: "wood",
            weight: { type: "measured", kg: 1 },
          },
          ports: {
            mount: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
            tip: { frame: { xyz: [0.1, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
          },
        },
      },
    };
    const parent: IAutoMoviePartModel = {
      type: "part-model",
      id: "dual-parent",
      root: {
        part: {
          type: "assembly",
          base: "a",
          uses: {
            a: { part: { type: "reference", target: "part-model", id: "shared-leaf" } },
            b: { part: { type: "reference", target: "part-model", id: "shared-leaf" } },
          },
          joins: {
            hinge: {
              type: "hinge",
              from: { use: "a", name: "tip" },
              to: { use: "b", name: "mount" },
              range: [0, 90],
              home: 0,
            },
          },
          ports: {
            left: { use: "a", name: "mount" },
            right: { use: "b", name: "tip" },
          },
          controls: { swing: { joint: "hinge" } },
        },
      },
    };
    zeroEvicts.length = 0;
    assert.ok(zeroView.parts.replace([saloonModel(), child, parent]).success);
    assert.ok(warm.parts.replace([saloonModel(), child, parent]).success);
    const req = { ports: ["left", "right"], controls: ["swing"] };
    const zeroPrep = zeroView.parts.prepare("dual-parent", req);
    const warmPrep = warm.parts.prepare("dual-parent", req);
    assert.ok(zeroPrep.success && warmPrep.success);
    try {
      assert.deepEqual(zeroPrep.value.pose({ swing: 45 }), warmPrep.value.pose({ swing: 45 }));
    } finally {
      zeroPrep.value.close();
      warmPrep.value.close();
    }
    assert.equal(zeroSession.database.memory().retained, 0);
    assert.ok(zeroEvicts.includes("partModel.compile"), JSON.stringify(zeroEvicts));
    warmRuns.length = 0;
    const warmRepeat = warm.parts.prepare("dual-parent", req);
    assert.ok(warmRepeat.success);
    warmRepeat.value.close();
    assert.equal(warmRuns.filter((n) => n === "partModel.compile").length, 0);

    // 3. Inline and named staging.report with a part-model body preserve local request owner across
    //    withPlan on root, guarded secondary, and pinned views (and still report stale after close/release).
    const partStaging: IAutoMovieStaging = {
      type: "staging",
      id: "saloon-inline-report",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      report: [
        {
          type: "coordinate-sampling",
          coordinate: { body: "door", of: "left" },
          seconds: [0, 0.5, 1],
          sampleRate: 2,
          drift: { substeps: 1 },
        },
      ],
      bodies: [{
        id: "door",
        fixed: true,
        rig: { type: "reference", target: "part-model", id: "saloon" },
        start: {
          in: { type: "world" },
          place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      }],
      statements: [{ type: "instant", id: "finish", at: { type: "second", second: 1 } }],
      end: { type: "instant", id: "finish" },
    };
    using publicZero = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(publicZero.replace([saloonModel(), partStaging]).success);
    const namedPartReport = publicZero.staging.report({ staging: partStaging.id });
    const inlinePartReport = publicZero.staging.report({ staging: partStaging });
    assert.ok(namedPartReport.success, JSON.stringify(namedPartReport.success ? [] : namedPartReport.errors));
    assert.ok(inlinePartReport.success, JSON.stringify(inlinePartReport.success ? [] : inlinePartReport.errors));
    assert.deepEqual(inlinePartReport, namedPartReport);

    const pinned = publicZero.pin();
    assert.ok(pinned.staging.report({ staging: partStaging.id }).success);
    assert.ok(pinned.staging.report({ staging: partStaging }).success);
    pinned.release();
    const stalePinnedNamed = pinned.staging.report({ staging: partStaging.id });
    const stalePinnedInline = pinned.staging.report({ staging: partStaging });
    assert.equal(stalePinnedNamed.success, false);
    assert.equal(stalePinnedNamed.errors[0]?.kind, "stale");
    assert.equal(stalePinnedInline.success, false);
    assert.equal(stalePinnedInline.errors[0]?.kind, "stale");

    const secondary = publicZero.open("secondary");
    assert.ok(secondary.replace([saloonModel(), child, partStaging]).success);
    assert.ok(secondary.staging.report({ staging: partStaging.id }).success);
    assert.ok(secondary.staging.report({ staging: partStaging }).success);
    secondary.close();
    const stalePrep = secondary.parts.prepare("shared-leaf", { ports: ["mount"], controls: [] });
    const staleReportNamed = secondary.staging.report({ staging: partStaging.id });
    const staleReportInline = secondary.staging.report({ staging: partStaging });
    assert.equal(stalePrep.success, false);
    assert.equal(stalePrep.errors[0]?.kind, "stale");
    assert.equal(staleReportNamed.success, false);
    assert.equal(staleReportNamed.errors[0]?.kind, "stale");
    assert.equal(staleReportInline.success, false);
    assert.equal(staleReportInline.errors[0]?.kind, "stale");
  } finally {
    zeroSession.database.close();
  }
});
