import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryPicture } from "@automovie/geometry";
import assert from "node:assert/strict";
import type {
  IAutoMovieColor,
  IAutoMovieExportAdmission,
  IAutoMovieExportError,
  IAutoMovieExportEvaluation,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieExportReport,
  IAutoMovieExportRequest,
  IAutoMovieExportResource,
  IAutoMovieExportSource,
  IAutoMovieImportedModelLod,
  IAutoMovieModel,
  IAutoMovieResult,
  IAutoMovieSceneDisplay,
  IAutoMovieTransform,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieExport } from "../../../index";
import { createSkinRig } from "../../test/export/createSkinRig";
import { admitExport } from "./admitExport";
import { chooseImportedLevel } from "./chooseImportedLevel";

/** A session that counts how often a delivery closes it. */
class CountedCompiler extends AutoMovieCompiler {
  public closes: number = 0;

  public override close(): void {
    ++this.closes;
    super.close();
  }
}

type IGeneration = IAutoMovieExportSource.IGeneration;
type IResult = IAutoMovieResult<IAutoMovieExportAdmission, IAutoMovieExportError, IAutoMovieExportReport>;

const options: IAutoMovieExportOptions = {
  revision: "r1",
  target: { format: "glb", recipient: "Three 0.187", extensions: [], influences: 4 },
  limits: { captureBytes: 1000, outputBytes: 100000, samples: 500 },
  required: [],
  budgets: [],
  allow: [],
};
const sceneRequest: IAutoMovieExportRequest = {
  ...options, type: "scene", scene: "stage", evaluation: { type: "rest" }, aspectRatio: 1.5,
};
const range: IAutoMovieExportRequest = {
  ...options, type: "production", production: "movie", evaluation: { type: "range", start: 3, end: 7 },
};
const white: IAutoMovieColor = { r: 1, g: 1, b: 1, a: null, hex: null };

function model(): IAutoMovieModel {
  return {
    id: "__proto__", name: null, origin: "generated", body: null, asset: null,
    parts: ["a/b", "c"].map((id: string): IAutoMovieModel["parts"][number] => ({
      id, name: null, attachedBone: null, transform: null, material: id,
      geometry: {
        type: "mesh",
        mesh: {
          positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
          normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
          uvs: [0, 0, 1, 0, 0, 1],
          indices: [0, 1, 2], skin: null,
        },
      },
    })),
    materials: ["a/b", "c"].map((id: string): IAutoMovieModel["materials"][number] => ({
      id, name: null, baseColor: white, metallic: 0, roughness: 1, emissive: null,
      opacity: 1, baseColorTexture: id === "a/b" ? "z" : "a",
    })),
  };
}

function scene(): IAutoMovieSceneDisplay {
  const transform: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  return {
    id: "stage", name: null,
    nodes: ["a", "a/b"].map((id: string): IAutoMovieSceneDisplay["nodes"][number] => ({
      id, model: "__proto__", transform, pose: null, motion: null,
    })),
    cameras: ["wide", "close"].map((id: string): IAutoMovieSceneDisplay["cameras"][number] => ({
      id, transform, near: 0.1, far: 10, fovY: 60,
      depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.01 },
    })),
    lights: [{ id: "sun", type: "directional", color: white, intensity: 10, transform }],
  };
}

function generation(): IGeneration {
  return {
    revision: "r1", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 1000,
    models: [model()], scenes: [scene()], clips: [{ id: "move", duration: 2 }],
    production: null, outcomes: [],
    resources: ["z", "a"].map((id: string): IAutoMovieExportResource => ({
      id, digest: "sha256:" + "a".repeat(64), mimeType: "image/png", bytes: 86, distributable: true,
    })),
    release(): void {},
  };
}

function run(request: IAutoMovieExportRequest, input: IGeneration | null): IResult {
  return AutoMovieExport.admit({ request, source: { acquire: (): IGeneration | null => input } });
}

function accept(request: IAutoMovieExportRequest, input: IGeneration): IAutoMovieExportReport {
  const result: IResult = run(request, input);
  assert.ok(result.success);
  assert.deepEqual(result.warnings ?? [], []);
  result.value.dispose();
  result.value.dispose();
  return result.value.report;
}

/** The delivery goes on, and names these findings beside it. */
function tell(
  request: IAutoMovieExportRequest,
  input: IGeneration,
  ...expected: string[]
): readonly IAutoMovieExportError[] {
  const result: IResult = run(request, input);
  assert.ok(result.success, JSON.stringify(result));
  result.value.dispose();
  const warnings: readonly IAutoMovieExportError[] = result.warnings ?? [];
  assert.deepEqual(
    warnings.map((error: IAutoMovieExportError): string => error.kind + " " + error.path),
    expected,
  );
  return warnings;
}

/** No file can come of the request. */
function refuse(
  request: IAutoMovieExportRequest,
  input: IGeneration | null,
  ...expected: string[]
): readonly IAutoMovieExportError[] {
  const result: IResult = run(request, input);
  assert.ok(!result.success);
  assert.deepEqual(
    result.errors.map((error: IAutoMovieExportError): string => error.kind + " " + error.path),
    expected,
  );
  return result.errors;
}

describe("capture portable delivery", (): void => {
  test("collects independent request faults without touching a live source", (): void => {
    let calls: number = 0;
    const invalid: IAutoMovieExportRequest = {
      ...options, type: "selection", scene: "",
      revision: "", target: { ...options.target, recipient: "", spotPenumbra: -0.5 },
      limits: { captureBytes: 0, outputBytes: Infinity, samples: 1.5 },
      placements: [{ id: "a", parts: ["a", "a"] }, { id: "b", parts: [] }],
      evaluation: { type: "snapshot", clip: "", seconds: -1 },
      required: ["fog"], allow: [{ feature: "fog", loss: "unsupported", source: null }],
      budgets: [{ feature: "geometry", metric: "position-m", maximum: -1, coverage: "sampled" }],
    };
    const source: IAutoMovieExportSource = {
      acquire(): null { ++calls; return null; },
    };
    const result: IResult = AutoMovieExport.admit({ request: invalid, source });
    assert.ok(!result.success);
    assert.equal(calls, 0);
    assert.equal(result.value.capture, null);
    assert.deepEqual(result.errors.map((error: IAutoMovieExportError): string => error.path), [
      "limits.captureBytes", "limits.outputBytes", "limits.samples", "revision",
      "target.recipient", "target.spotPenumbra", "scene", "placements[0].parts",
      "placements[1].parts", "evaluation.clip", "evaluation.seconds",
      "budgets[0].maximum", "allow[0]",
    ]);
    for (const spotPenumbra of [0, 1.01])
      tell({ ...sceneRequest, target: { ...options.target, spotPenumbra } }, generation(), "policy target.spotPenumbra");
  });

  test("reads each model part identity once across repeated partial placements", (): void => {
    const input: IGeneration = generation();
    const subject: IAutoMovieModel = input.models[0]!;
    const ids: string[] = subject.parts.map((part: IAutoMovieModel["parts"][number]): string => part.id);
    let reads: number = 0;
    subject.parts = subject.parts.map((part: IAutoMovieModel["parts"][number]): IAutoMovieModel["parts"][number] => ({
      ...part, get id(): string { ++reads; return part.id; },
    }));
    const report: IAutoMovieExportReport = accept({
      ...options, type: "selection", scene: "stage", evaluation: { type: "rest" },
      placements: [{ id: "a", parts: ids }, { id: "a/b", parts: ids }],
    }, input);
    assert.equal(report.resources.length, 2);
    assert.equal(reads, ids.length);
  });

  test("propagates acquisition failures and releases after an unexpected read", (): void => {
    const refused: CountedCompiler = new CountedCompiler();
    const result: IResult = admitExport({
      request: { ...sceneRequest, limits: { ...options.limits, samples: 0 } },
      source: { acquire: (): IGeneration => generation() },
    }, refused);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ kind, path }): string => kind + " " + path), ["capacity limits.samples"]);
    assert.equal(refused.closes, 1);
    const fault: Error = new Error("provider");
    const failed: CountedCompiler = new CountedCompiler();
    assert.throws((): IResult => admitExport({
      request: sceneRequest,
      source: { acquire(): never { throw fault; } },
    }, failed), (cause: unknown): boolean => cause === fault);
    assert.equal(failed.closes, 1);
    let releases: number = 0;
    const input: IGeneration = {
      ...generation(),
      get scenes(): never { throw fault; },
      release(): void { ++releases; },
    };
    const broken: CountedCompiler = new CountedCompiler();
    assert.throws((): IResult => admitExport({
      request: sceneRequest,
      source: { acquire: (): IGeneration => input },
    }, broken), (cause: unknown): boolean => cause === fault);
    assert.equal(releases, 1);
    assert.equal(broken.closes, 1);
  });

  test("hands the open compiler to the admission and closes it once even if release throws", (): void => {
    const compiler: CountedCompiler = new CountedCompiler();
    const fault: Error = new Error("release");
    let releases: number = 0;
    const input: IGeneration = {
      ...generation(),
      release(): never {
        ++releases;
        assert.equal(compiler.closes, 0);
        throw fault;
      },
    };
    const result: IResult = admitExport({
      request: sceneRequest,
      source: { acquire: (): IGeneration => input },
    }, compiler);
    assert.ok(result.success);
    assert.equal(compiler.closes, 0);
    assert.equal(releases, 0);
    assert.throws(() => result.value.dispose(), (error: unknown) => error === fault);
    result.value.dispose();
    assert.equal(releases, 1);
    assert.equal(compiler.closes, 1);
  });

  test("shares ordered resources across placements and scopes partial geometry to each instance", (): void => {
    const input: IGeneration = generation();
    const evaluations: IAutoMovieExportEvaluation[] = [
      { type: "rest" }, { type: "snapshot", clip: "move", seconds: 2 },
      { type: "clips", clips: [{ id: "move", start: 0.5, end: 2 }] },
    ];
    for (const evaluation of evaluations) {
      const request: IAutoMovieExportRequest = {
        ...options, type: "selection", scene: "stage", evaluation,
        placements: [{ id: "a", parts: ["a/b"] }, { id: "a/b", parts: ["c"] }],
      };
      for (const report of [
        accept({ ...sceneRequest, evaluation }, input),
        accept({ ...options, type: "model", model: "__proto__", evaluation }, input),
        accept(request, input),
      ])
        assert.deepEqual(report.resources.map((r: IAutoMovieExportResource): string => r.id), ["a", "z"]);
      const partial: IAutoMovieExportReport = accept(
        { ...request, placements: request.placements.slice(0, 1) },
        { ...input, resources: input.resources.slice(0, 1) },
      );
      assert.deepEqual(partial.resources.map((r: IAutoMovieExportResource): string => r.id), ["z"]);
    }
    tell({ ...sceneRequest, evaluation: { type: "snapshot", clip: "move", seconds: 2.01 } }, input, "interval evaluation");
    tell({ ...sceneRequest, evaluation: { type: "clips", clips: [{ id: "move", start: 1, end: 1 }] } }, input, "interval evaluation.clips[0]");
    tell({ ...sceneRequest, evaluation: { type: "snapshot", clip: "absent", seconds: 0 } }, input, "binding evaluation");
  });

  test("pins a rational output clock, keeps an overlap, tells gaps and a late end, and refuses frames outside it", (): void => {
    const frameRate: { numerator: number; denominator: number } = { numerator: 24000, denominator: 1001 };
    const production: IAutoMovieExportSource.IProduction = {
      id: "movie", frames: 7, frameRate,
      segments: [{ scene: "stage", start: 3, end: 5 }, { scene: "stage", start: 5, end: 7 }],
    };
    const input: IGeneration = { ...generation(), production };
    const report: IAutoMovieExportReport = accept(range, input);
    frameRate.numerator = 24;
    assert.equal(report.capture?.production?.frameRate.numerator, 24000);
    const second = (start: number): IGeneration => ({ ...input, production: { ...production, segments: [
      production.segments[0]!, { scene: "stage", start, end: 7 },
    ] } });
    accept(range, second(4));
    tell(range, second(6), "interval production.segments");
    tell(range, { ...input, production: { ...production, frames: 6 } }, "interval evaluation");
    const single: IGeneration = { ...input, production: {
      ...production, segments: [{ scene: "stage", start: 6, end: 7 }],
    } };
    accept({ ...range, evaluation: { type: "frame", frame: 6 } }, single);
    for (const frame of [-1, 0.5, 7])
      refuse({ ...range, evaluation: { type: "frame", frame } }, single, "interval evaluation");
  });

  test("tells flat playback collisions and conflicting pose producers before sampling", (): void => {
    const input: IGeneration = generation();
    const stage: IAutoMovieSceneDisplay = input.scenes[0]!;
    const subject: IAutoMovieModel = input.models[0]!;
    const node: IAutoMovieSceneDisplay["nodes"][number] = stage.nodes[0]!;
    stage.cameras[0]!.id = node.id;
    stage.lights[0]!.id = "close";
    node.pose = { root: null, values: [] };
    node.motion = "move";
    const errors: readonly IAutoMovieExportError[] = tell(sceneRequest, input, "identity [\"scene\",\"stage\"]", "identity [\"scene\",\"stage\"]", "binding [\"scene\",\"stage\"].nodes");
    assert.equal(errors.filter((error: IAutoMovieExportError): boolean => error.kind === "identity").length, 2);
    stage.cameras[0]!.id = "wide";
    stage.lights[0]!.id = "sun";
    node.motion = null;
    subject.rig = createSkinRig([["hips", null, 0], ["tongueTip", "hips", 1]]);
    stage.nodes[1]!.id = "a/tongueTip";
    tell(sceneRequest, input, 'identity ["scene","stage"]');
    stage.nodes[1]!.id = "a/hips";
    tell(sceneRequest, input, "identity [\"scene\",\"stage\"]");
  });

  test("tells two parts of one ID and a part whose material the model lacks", (): void => {
    const input: IGeneration = generation();
    const [first, second]: IAutoMovieModel["parts"] = input.models[0]!.parts;
    second!.material = "none";
    input.models[0]!.parts.push({ ...first!, material: null });
    const told: readonly IAutoMovieExportError[] = tell(
      sceneRequest, input, 'identity ["model","__proto__"].parts', 'binding ["model","__proto__"].materials',
    );
    assert.deepEqual(told.map(({ value }: IAutoMovieExportError): unknown => value), ["a/b", "none"]);
  });

  test("releases exactly once and produces stable findings for reordered asset registries", (): void => {
    let releases: number = 0;
    const input: IGeneration = { ...generation(), release(): void { ++releases; } };
    accept(sceneRequest, input);
    assert.equal(releases, 1);
    refuse(sceneRequest, { ...input, revision: "r2" }, "revision revision");
    refuse(sceneRequest, { ...input, captureBytes: 1001 }, "capacity captureBytes");
    refuse(sceneRequest, null, "revision revision");
    assert.equal(releases, 3);
    const restricted: IAutoMovieExportResource[] = input.resources.map(
      (r: IAutoMovieExportResource): IAutoMovieExportResource => ({ ...r, distributable: false }),
    );
    const errors: readonly IAutoMovieExportError[] = tell(sceneRequest, { ...input, resources: restricted }, "resource resources", "resource resources");
    assert.deepEqual(errors, tell(sceneRequest, { ...input, resources: restricted.reverse() }, "resource resources", "resource resources"));
    tell(sceneRequest, { ...input, resources: [] }, "resource resources", "resource resources");
    assert.equal(releases, 6);
  });

  test("tells each loss without its exact permission and distinguishes a sampled residual from a proof", (): void => {
    const input: IGeneration = generation();
    input.scenes[0]!.fog = { color: white, density: 0.2 };
    tell(sceneRequest, input, "loss [\"scene\",\"stage\",\"fog\"]");
    const fog: IAutoMovieExportRequest = {
      ...sceneRequest, allow: [{ feature: "fog", loss: "unsupported", source: ["scene", "stage", "fog"] }],
    };
    accept(fog, input);
    tell({ ...fog, required: ["fog"] }, input, "policy allow[0]");
    const outcome: IAutoMovieExportOutcome = {
      source: ["scene", "stage", "light", "sun"], feature: "light", status: "approximated",
      destination: { file: "scene.glb", pointer: "/nodes/1" },
      evidence: [{ type: "measured", metric: "illuminance-lux", maximum: 1, witness: ["origin"], bound: null }],
    };
    const measured: IGeneration = { ...input, outcomes: [outcome] };
    tell(fog, measured, "loss [\"scene\",\"stage\",\"light\",\"sun\"]");
    const approved: IAutoMovieExportRequest = {
      ...fog, allow: [...fog.allow, { feature: "light", loss: "approximated", source: outcome.source }],
      budgets: [{ feature: "light", metric: "illuminance-lux", maximum: 1, coverage: "sampled" }],
    };
    accept(approved, measured);
    tell({ ...approved, budgets: [{ ...approved.budgets[0]!, coverage: "continuous" }] }, measured, "loss [\"scene\",\"stage\",\"light\",\"sun\"]");
    tell({ ...approved, budgets: [{ ...approved.budgets[0]!, maximum: 0.99 }] }, measured, "loss [\"scene\",\"stage\",\"light\",\"sun\"]");
  });

  test("keeps failed reports independent of the provider", (): void => {
    const retained: IAutoMovieExportRequest[] = [];
    const result: IResult = AutoMovieExport.admit({
      request: sceneRequest,
      source: {
        acquire(request: IAutoMovieExportRequest): null {
          retained.push(request);
          return null;
        },
      },
    });
    assert.ok(!result.success);
    assert.notEqual(result.value.request, retained[0]);
  });

  test("refuses a generation that changes while its resources are inspected", (): void => {
    const input: IGeneration = generation();
    let revision: string = "r1";
    refuse(sceneRequest, {
      ...input,
      get revision(): string { return revision; },
      get resources(): readonly IAutoMovieExportResource[] {
        revision = "r2";
        return input.resources;
      },
    }, "revision revision");
  });

  test("tells a substitution of different imported bytes at the same ID", (): void => {
    const input: IGeneration = generation();
    const imported: IAutoMovieModel = input.models[0]!;
    const digest: string = "sha256:" + "b".repeat(64);
    imported.origin = "imported";
    imported.asset = "object.glb";
    imported.imported = {
      lod: [{ level: "near", asset: imported.asset, digest }],
      assets: [{ path: imported.asset, digest }],
    };
    const resource: IAutoMovieExportResource = {
      ...input.resources[0]!, id: imported.asset, mimeType: "model/gltf-binary",
    };
    tell(sceneRequest, { ...input, resources: [...input.resources, resource] }, "resource [\"model\",\"__proto__\"].imported");
    accept(sceneRequest, { ...input, resources: [...input.resources, { ...resource, digest }] });
  });

  test("chooses the level of an imported model by its name or its triangles, or the nearest one", (): void => {
    const levels: IAutoMovieImportedModelLod[] = [["near", 9000], ["far", 300], ["card", undefined]].map(
      ([level, triangles]): IAutoMovieImportedModelLod => ({
        level: level as string, triangles: triangles as number | undefined, asset: level + ".glb",
        digest: "sha256:" + "b".repeat(64),
      }),
    );
    const choose = (detail: IAutoMovieExportOptions.Detail): [string, boolean] => {
      const { level, asked }: ReturnType<typeof chooseImportedLevel> = chooseImportedLevel(levels, detail);
      return [level.asset, asked];
    };
    assert.deepEqual(choose({ type: "level", level: "far" }), ["far.glb", true]);
    assert.deepEqual(choose({ type: "level", level: "middle" }), ["near.glb", false]);
    assert.deepEqual(choose({ type: "triangles", maximum: 9000 }), ["near.glb", true]);
    assert.deepEqual(choose({ type: "triangles", maximum: 8999 }), ["far.glb", true]);
    assert.deepEqual(choose({ type: "triangles", maximum: 299 }), ["card.glb", false]);
    const input: IGeneration = generation();
    const [model] = input.models;
    Object.assign(model!, {
      origin: "imported", asset: "near.glb",
      imported: { lod: levels, assets: [{ path: "near.glb", digest: levels[0]!.digest }] },
    });
    tell({ ...sceneRequest, detail: { type: "triangles", maximum: 1 } }, {
      ...input,
      resources: [...input.resources, ...["near.glb", "card.glb"].map((id: string): IAutoMovieExportResource => ({
        ...input.resources[0]!, id, mimeType: "model/gltf-binary", digest: levels[0]!.digest,
      }))],
    }, "resource detail");
  });

  test("refuses a request that selects nothing and tells doubled or superfluous operands", (): void => {
    const input: IGeneration = generation();
    const selection: IAutoMovieExportRequest = {
      ...options, type: "selection", scene: "stage", evaluation: { type: "rest" },
      placements: [{ id: "a", parts: null }],
    };
    refuse({ ...sceneRequest, scene: "missing" }, input, "binding scenes");
    refuse({ ...options, type: "model", model: "missing", evaluation: { type: "rest" } }, input, "binding models");
    refuse({ ...selection, placements: [] }, input, "binding placements");
    refuse({ ...selection, placements: [{ id: "unknown", parts: null }] }, input, "binding [\"scene\",\"stage\"].nodes");
    refuse({ ...selection, placements: [{ id: "a", parts: ["missing"] }] }, input, "binding [\"model\",\"__proto__\",\"parts\"]");
    tell({ ...selection, placements: [...selection.placements, ...selection.placements] }, input, "identity placements");
    tell({ ...sceneRequest, evaluation: { type: "clips", clips: [] } }, input, "interval evaluation.clips");
    tell({ ...sceneRequest, evaluation: { type: "clips", clips: [
      { id: "move", start: 0, end: 1 }, { id: "move", start: 1, end: 2 },
    ] } }, input, "identity evaluation.clips");
    refuse({ ...sceneRequest, limits: { ...options.limits, samples: 0 } }, input, "capacity limits.samples");
    refuse({ ...sceneRequest, revision: "" }, input, "identity revision", "revision revision");
    tell({ ...sceneRequest, target: { ...options.target, recipient: "" } }, input, "identity target.recipient");
    refuse(range, input, "binding production");
    tell(sceneRequest, { ...input, production: {
      id: "movie", frames: 7, frameRate: { numerator: 24, denominator: 1 }, segments: [],
    } }, "binding production");
    const budget: IAutoMovieExportOptions.IBudget = {
      feature: "light", metric: "illuminance-lux", maximum: 1, coverage: "continuous",
    };
    const grant: IAutoMovieExportOptions.IGrant = { feature: "fog", loss: "unsupported", source: null };
    tell({ ...sceneRequest, budgets: [budget, budget] }, input, "identity budgets");
    tell({ ...sceneRequest, allow: [grant, grant] }, input, "identity allow");
  });

  test("tells repeated recipient features and extension capabilities", (): void => {
    const input: IGeneration = generation();
    tell({ ...sceneRequest, required: ["hierarchy", "hierarchy"] }, input, "identity required");
    tell({ ...sceneRequest, target: { ...options.target, extensions: ["X", "X"] } }, input, "identity target.extensions");
  });

  test("tells mixed embedded and external image ownership across selected models", (): void => {
    const input: IGeneration = generation();
    const second: IAutoMovieModel = model();
    second.id = "other";
    second.images = [{ id: "z", mimeType: "image/png", data: "AA==" }];
    input.scenes[0]!.nodes[1]!.model = second.id;
    tell(sceneRequest, { ...input, models: [...input.models, second] }, "resource resources");
  });

  test("orders source paths independently of asynchronous producer completion", (): void => {
    const input: IGeneration = generation();
    const outcomes: IAutoMovieExportOutcome[] = ["b", "a"].map((id: string): IAutoMovieExportOutcome => ({
      feature: "driver", source: ["placement", id], status: "unsupported", destination: null,
      evidence: [{ type: "unknown", metric: null, reason: "No procedural driver." }],
    }));
    const first: readonly IAutoMovieExportError[] = tell(sceneRequest, { ...input, outcomes }, "loss [\"placement\",\"a\"]", "loss [\"placement\",\"b\"]");
    assert.deepEqual(first, tell(sceneRequest, { ...input, outcomes: outcomes.reverse() }, "loss [\"placement\",\"a\"]", "loss [\"placement\",\"b\"]"));
  });

  test("reports the reduced rational production rate", (): void => {
    const report: IAutoMovieExportReport = accept(range, { ...generation(), production: {
      id: "movie", frames: 7, frameRate: { numerator: 48000, denominator: 2002 },
      segments: [{ scene: "stage", start: 3, end: 7 }],
    } });
    assert.equal(report.capture?.production?.frameRate.numerator, 24000);
    assert.equal(report.capture?.production?.frameRate.denominator, 1001);
  });

  test("tells negative clock operands", (): void => {
    const snapshot: IAutoMovieExportRequest = {
      ...sceneRequest, evaluation: { type: "snapshot", clip: "move", seconds: 1 },
    };
    tell({ ...snapshot, evaluation: { type: "snapshot", clip: "move", seconds: -1 } }, generation(), "interval evaluation.seconds");
    tell(snapshot, { ...generation(), clips: [{ id: "move", duration: -1 }] }, "interval source.clips", "binding evaluation");
  });

  test("tells negative error evidence or budgets and inconsistent bounds", (): void => {
    const budget: IAutoMovieExportOptions.IBudget = {
      feature: "light", metric: "illuminance-lux", maximum: 1, coverage: "continuous",
    };
    tell({ ...sceneRequest, budgets: [{ ...budget, maximum: -1 }] }, generation(), "policy budgets[0].maximum");
    for (const [maximum, bound] of [[-1, 1], [1, 0.5]])
      tell({ ...sceneRequest, budgets: [budget] }, { ...generation(), outcomes: [{
        feature: "light", source: ["light", "sun"], status: "preserved",
        destination: { file: "scene.glb", pointer: "/nodes/0" },
        evidence: [{ type: "measured", metric: budget.metric, maximum, bound, witness: ["origin"] }],
      }] }, "policy [\"light\",\"sun\"]");
  });

  test("keeps capture errors when provider cleanup fails and never releases twice", (): void => {
    let releases: number = 0;
    const input: IGeneration = {
      ...generation(),
      release(): void {
        ++releases;
        throw new Error("release failure");
      },
    };
    const errors: readonly IAutoMovieExportError[] = refuse(sceneRequest, { ...input, revision: "r2" }, "revision revision", "resource source.release");
    assert.equal(errors.length, 2);
    assert.equal(releases, 1);
    const broken: IGeneration = {
      ...input,
      get models(): readonly IAutoMovieModel[] { throw new Error("read failure"); },
    };
    assert.throws((): IResult => run(sceneRequest, broken), (cause: unknown): boolean => {
      assert.ok(cause instanceof AggregateError);
      assert.equal(cause.cause, cause.errors[0]);
      assert.deepEqual(cause.errors.map((error: Error): string => error.message), ["read failure", "release failure"]);
      return true;
    });
    assert.equal(releases, 2);
  });

  test("admits distinct spans of one prop binding and tells a frame that is not normalized", (): void => {
    const input: IGeneration = {
      ...generation(), models: [], props: [{ node: "__proto__", model: model() }],
    };
    const request: IAutoMovieExportRequest = {
      ...sceneRequest, evaluation: { type: "clips", clips: [
        { id: "move", name: "opening", start: 0, end: 1 },
        { id: "move", name: "ending", start: 1, end: 2 },
      ] },
    };
    accept(request, input);
    tell(request, { ...input, basis: "left-handed-y-up" }, "binding capture.basis");
    tell(request, { ...input, metersPerUnit: 0.01 }, "binding capture.metersPerUnit");
  });

  test("prefers sibling companion resources under baseDir over root-level resources of the same name", async (): Promise<void> => {
    const siblingPositions: Float32Array = new Float32Array([
      0, 0, 0,
      2, 0, 0,
      0, 3, 0,
    ]);
    const rootPositions: Float32Array = new Float32Array([
      0, 0, 0,
      9, 0, 0,
      0, 9, 0,
    ]);
    const siblingBytes: Uint8Array = new Uint8Array(siblingPositions.buffer.slice(0));
    const rootBytes: Uint8Array = new Uint8Array(rootPositions.buffer.slice(0));
    const gltfBytes: Uint8Array = Uint8Array.from(
      Buffer.from(
        JSON.stringify({
          asset: { version: "2.0" },
          scene: 0,
          scenes: [{ nodes: [0] }],
          nodes: [{ name: "panel", mesh: 0 }],
          meshes: [{ name: "panel", primitives: [{ attributes: { POSITION: 0 } }] }],
          buffers: [{ uri: "buf.bin", byteLength: siblingBytes.byteLength }],
          bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: siblingBytes.byteLength }],
          accessors: [
            {
              bufferView: 0,
              componentType: 5126,
              count: 3,
              type: "VEC3",
              min: [0, 0, 0],
              max: [2, 3, 0],
            },
          ],
        }),
        "utf8",
      ),
    );
    const gltfDigest: string = AutoMovieGeometryPicture.digestAutoMovieBytes(gltfBytes);
    const siblingDigest: string = AutoMovieGeometryPicture.digestAutoMovieBytes(siblingBytes);
    const rootDigest: string = AutoMovieGeometryPicture.digestAutoMovieBytes(rootBytes);

    const externalModel: IAutoMovieModel = {
      id: "ext",
      name: "ext",
      origin: "imported",
      body: null,
      asset: "assets/dir/model.gltf",
      parts: [],
      materials: [],
      imported: {
        lod: [],
        assets: [
          { path: "assets/dir/model.gltf", digest: gltfDigest },
          { path: "assets/dir/buf.bin", digest: siblingDigest },
          { path: "buf.bin", digest: rootDigest },
        ],
      },
    };
    const bytesById: ReadonlyMap<string, Uint8Array> = new Map([
      ["assets/dir/model.gltf", gltfBytes],
      ["assets/dir/buf.bin", siblingBytes],
      ["buf.bin", rootBytes],
    ]);
    const input: IGeneration = {
      revision: "r1",
      basis: "right-handed-y-up",
      metersPerUnit: 1,
      captureBytes: 1000,
      models: [externalModel],
      scenes: [],
      clips: [],
      production: null,
      outcomes: [],
      resources: [
        {
          id: "assets/dir/model.gltf",
          digest: gltfDigest,
          mimeType: "model/gltf+json",
          bytes: gltfBytes.byteLength,
          distributable: true,
        },
        {
          id: "assets/dir/buf.bin",
          digest: siblingDigest,
          mimeType: "application/octet-stream",
          bytes: siblingBytes.byteLength,
          distributable: true,
        },
        {
          id: "buf.bin",
          digest: rootDigest,
          mimeType: "application/octet-stream",
          bytes: rootBytes.byteLength,
          distributable: true,
        },
      ],
      release(): void {},
    };
    const admitted: IResult = run(
      { ...options, type: "model", model: "ext", evaluation: { type: "rest" } },
      input,
    );
    assert.ok(admitted.success);
    const prepared = await admitted.value.prepare(
      async (resource: IAutoMovieExportResource): Promise<Uint8Array | null> =>
        bytesById.get(resource.id) ?? null,
    );
    assert.ok(prepared.success);
    const delivered = prepared.value.write();
    assert.ok(delivered.success);
    const glb: Uint8Array = delivered.value.files[0]!.bytes;
    const view: DataView = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
    const jsonLength: number = view.getUint32(12, true);
    const doc = JSON.parse(
      new TextDecoder().decode(glb.subarray(20, 20 + jsonLength)),
    ) as { accessors: { type: string; max?: number[] }[] };
    const posAccessor = doc.accessors.find(
      (accessor): boolean => accessor.type === "VEC3" && accessor.max !== undefined,
    );
    assert.deepEqual(posAccessor?.max, [2, 3, 0]);
  });
});
