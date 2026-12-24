import { nclose } from "@automovie/config";
import type { IAutoMovieExportModel, IAutoMovieGarmentHistory, IAutoMovieGarmentLayer } from "@automovie/interface";
import { WebIO, type Document, type Primitive } from "@gltf-transform/core";
import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieExport } from "../../../export";
import { checkGltfFiles } from "../../test/export/checkGltfFiles";

function layer(subject: string): IAutoMovieGarmentLayer {
  return {
    finish:{id:"cloth",baseColor:{r:0.2,g:0.3,b:0.4,a:1,hex:null},metallic:0,roughness:0.7},
    history:{subject,item:"coat",cut:"m",material:"cloth",start:0,end:1,
      sample(t: number) {
        if (!(t >= 0 && t <= 1)) return null;
        return {time:t,support:t<1?"hand":"wearer",surface:{domain:subject,step:0,
          bounds:{min:{x:0,y:0,z:t},max:{x:1,y:1,z:t}},
          mesh:{positions:[0,0,t,1,0,t,0,1,t,0,1,t,1,0,t,1,1,t],
            normals:[0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1],
            indices:[0,1,2,3,4,5],uvs:[0,0,1,0,0,1,2,1,3,0,3,1],skin:null}}};
      }},
  };
}

const request: IAutoMovieExportModel = {
  type:"model", model:"outfit", revision:"frame-1", evaluation:{type:"rest"},
  target:{format:"glb",recipient:"glTF Transform 4.5",extensions:[],influences:4},
  allow:[{feature:"geometry",loss:"approximated",source:null},
    {feature:"physics",loss:"unsupported",source:null},{feature:"animation",loss:"unsupported",source:null}],
  required:["geometry"], budgets:[{feature:"geometry",metric:"position-m",maximum:1e-6,coverage:"sampled"}],
  limits:{captureBytes:10000,outputBytes:1000000,samples:10},
};

it.each(["glb","gltf"] as const)("decodes the midpoint and both seam charts in %s", async (format) => {
  const input: IAutoMovieExportModel = {...request,target:{...request.target,format}};
  const body: IAutoMovieGarmentLayer = layer("body");
  const frame: IAutoMovieGarmentHistory.IFrame | null = body.history.sample(0.5);
  assert.ok(frame);
  const result = AutoMovieExport.garment(input, [{
    ...body, history: { ...body.history, sample: () => frame },
  }], 0.5);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  // A new draw may reuse the sampled arrays while delivery is still pending.
  frame.surface.mesh.positions[11] = 2;
  frame.surface.mesh.uvs![6] = 4;
  const prepared = await result.value.prepare();
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  const delivered = prepared.value.write();
  if (!delivered.success) assert.fail(JSON.stringify(delivered.errors));
  const {files} = delivered.value;
  await checkGltfFiles(files);
  const io: WebIO = new WebIO();
  const doc: Document = format==="glb"? await io.readBinary(files[0]!.bytes) :
    await io.readJSON({json:JSON.parse(new TextDecoder().decode(files[0]!.bytes)),resources:{[files[1]!.name]:files[1]!.bytes}});
  const primitive: Primitive = doc.getRoot().listMeshes()[0]!.listPrimitives()[0]!;
  assert.ok(nclose(primitive.getAttribute("POSITION")!.getElement(3,[0,0,0])[2]!,0.5,1e-6));
  assert.ok(nclose(primitive.getAttribute("TEXCOORD_0")!.getElement(3,[0,0])[0]!,2,1e-6));
});

it("takes the recorded seconds of a layer unless the caller gives others", () => {
  const coat: IAutoMovieGarmentLayer = layer("coat");
  // Without recorded seconds the first and the last stand in, and each sample says so.
  const [silent] = AutoMovieExport.garmentSurfaces([coat]);
  assert.deepEqual(silent!.times, [0, 1]);
  assert.ok(silent!.sample(0)!.lost!.some(({ feature }) => feature === "timing"));
  const recorded: IAutoMovieGarmentLayer = {
    ...coat, history: { ...coat.history, times: [0, 0.5, 1] },
  };
  assert.deepEqual(AutoMovieExport.garmentSurfaces([recorded])[0]!.times, [0, 0.5, 1]);
  assert.deepEqual(AutoMovieExport.garmentSurfaces([recorded], [1])[0]!.times, [1]);
  assert.ok(!AutoMovieExport.garmentSurfaces([recorded])[0]!.sample(0)!.lost!.some(({ feature }) => feature === "timing"));
});

it("states the whole material of a finish, and the alpha of its color without an opacity", () => {
  const coat: IAutoMovieGarmentLayer = layer("coat");
  const plain = AutoMovieExport.garmentSurfaces([coat], [0])[0]!.material;
  assert.equal(plain.opacity, 1);
  assert.equal(plain.name, null);
  const veil = AutoMovieExport.garmentSurfaces([{
    ...coat, finish: { ...coat.finish, name: "voile", opacity: 0.25 },
  }], [0])[0]!.material;
  assert.equal(veil.opacity, 0.25);
  assert.equal(veil.name, "voile");
  assert.equal(veil.roughness, coat.finish.roughness);
});

/** Findings of an outfit that is delivered all the same. */
function told(input: IAutoMovieExportModel, layers: IAutoMovieGarmentLayer[], t: number): [string, unknown][] {
  const result = AutoMovieExport.garment(input, layers, t);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  result.value.dispose();
  return (result.warnings ?? []).map(({ kind, value }) => [kind, value]);
}

it("tells a second past the record, a repeated layer, a foreign finish and an unacknowledged loss", () => {
  const a: IAutoMovieGarmentLayer = layer("a");
  assert.deepEqual(told(request, [a], 2), [["interval", "a"]]);
  assert.deepEqual(told(request, [a, a], 0), [["identity", "a"]]);
  assert.deepEqual(told(request, [{ ...a, finish: { ...a.finish, id: "linen" } }], 0), [["binding", "a"]]);
  assert.ok(told({ ...request, allow: [] }, [a], 0).some(([kind, value]) => kind === "loss" && value === "physics"));
});

it("reads no surface for a request whose limits bound nothing", () => {
  const coat: IAutoMovieGarmentLayer = layer("coat");
  let reads: number = 0;
  const observed: IAutoMovieGarmentLayer = {
    ...coat,
    history: {
      ...coat.history,
      sample(t: number): IAutoMovieGarmentHistory.IFrame | null {
        ++reads;
        return coat.history.sample(t);
      },
    },
  };
  const invalid: IAutoMovieExportModel = {
    ...request,
    limits: { ...request.limits, samples: 0 },
    required: ["physics"],
  };
  const result = AutoMovieExport.garment(invalid, [observed], 0);
  assert.ok(!result.success);
  assert.equal(reads, 0);
  assert.ok(result.errors.some((error) => error.kind === "capacity"));
  assert.ok(result.errors.some((error) => error.kind === "policy"));
});

it("counts color and relief arrays before advancing to another garment", () => {
  const coat: IAutoMovieGarmentLayer = layer("coat");
  const frame: IAutoMovieGarmentHistory.IFrame | null = coat.history.sample(0);
  assert.ok(frame);
  frame.surface.mesh.colors = Array<number>(18).fill(1);
  frame.surface.mesh.reliefWeights = Array<number>(6).fill(1);
  const colored: IAutoMovieGarmentLayer = {
    ...coat, history: { ...coat.history, sample: () => frame },
  };
  const shirt: IAutoMovieGarmentLayer = layer("shirt");
  // Six vertices with position, normal, UV, RGB and relief, plus six indices.
  const bytes: number = (6 * 12 + 6) * 8;
  const result = AutoMovieExport.garment({
    ...request, limits: { ...request.limits, captureBytes: bytes - 1 },
  }, [colored, {
    ...shirt, history: { ...shirt.history, sample: () => assert.fail("over budget") },
  }], 0);
  assert.ok(!result.success);
  assert.ok(result.errors.some((error) => error.kind === "capacity" && error.value === bytes));
});

it("writes a layer that still has a deformation as it lies, and tells it", () => {
  const coat: IAutoMovieGarmentLayer = layer("coat");
  const frame: IAutoMovieGarmentHistory.IFrame | null = coat.history.sample(0);
  assert.ok(frame);
  frame.surface.mesh.targets = [{
    name: "fold", indices: [2], positions: [0, 0, 0.01], normals: null,
  }];
  assert.deepEqual(told(request, [{
    ...coat, history: { ...coat.history, sample: () => frame },
  }], 0), [["binding", "coat"]]);
});

it("pins the outfit identity and samples each layer only for matching requests", () => {
  let reads: number = 0;
  const coat: IAutoMovieGarmentLayer = layer("coat");
  const source = AutoMovieExport.garmentSource(request, [{
    ...coat,
    history: {
      ...coat.history,
      sample(t: number): IAutoMovieGarmentHistory.IFrame | null {
        ++reads;
        return coat.history.sample(t);
      },
    },
  }], 0.5);
  const wrapper: typeof source = {
    acquire(input, reject) { return source.acquire(input, reject); },
  };
  for (const input of [
    { ...request, revision: "next" },
    { ...request, model: "unrelated" },
    { ...request, type: "scene" as const, scene: "set" },
  ]) {
    const result = AutoMovieExport.admit({ source: wrapper, request: input });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((error) => error.kind), [
      input.revision === request.revision ? "binding" : "revision",
    ]);
  }
  assert.equal(reads, 0);
  const invalid = AutoMovieExport.admit({
    source, request: { ...request, limits: { ...request.limits, captureBytes: 1 } },
  });
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map((error) => error.kind), ["capacity"]);
  const result = AutoMovieExport.admit({ source, request });
  assert.ok(result.success);
  result.value.dispose();
  assert.equal(reads, 2);
});

it("tells conflicting finishes and reports each layer's exact losses", async () => {
  const coat: IAutoMovieGarmentLayer = layer("outer");
  const shirt: IAutoMovieGarmentLayer = layer("inner");
  assert.deepEqual(told(request, [coat, {
    ...shirt, finish: { ...shirt.finish, roughness: 0.5 },
  }], 1), [["identity", "cloth"]]);
  const result = AutoMovieExport.garment(request, [coat, shirt], 1);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const prepared = await result.value.prepare();
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  const delivery = prepared.value.write();
  if (!delivery.success) assert.fail(JSON.stringify(delivery.errors));
  const document: Document = await new WebIO().readBinary(delivery.value.files[0]!.bytes);
  assert.equal(document.getRoot().listMaterials().length, 1);
  const nodes = document.getRoot().listNodes().filter((node) => node.getMesh());
  assert.equal(nodes.length, 2);
  for (const node of nodes) {
    const part: Primitive = node.getMesh()!.listPrimitives()[0]!;
    assert.equal(part.getMaterial(), document.getRoot().listMaterials()[0]);
    assert.deepEqual(part.getAttribute("NORMAL")!.getElement(3, [0, 0, 0]), [0, 0, 1]);
  }
  const losses = delivery.value.report.outcomes.filter((entry) => entry.status === "unsupported");
  assert.equal(losses.length, 4);
  for (const subject of ["inner", "outer"])
    for (const feature of ["animation", "physics"]) {
      const loss = losses.find((entry) => entry.feature === feature && entry.source[1] === subject);
      assert.deepEqual(loss?.source, [
        "garment", subject, "item", "coat", "cut", "m", "support", "wearer", "time", "1", feature,
      ]);
    }
});

it("tells relief on a sampled layer unless its loss is permitted", async () => {
  const coat: IAutoMovieGarmentLayer = layer("outer");
  const frame: IAutoMovieGarmentHistory.IFrame | null = coat.history.sample(0);
  assert.ok(frame);
  frame.surface.mesh.reliefWeights = [1, 2, 1, 1, 2, 1];
  const source = AutoMovieExport.garmentSource(request, [{
    ...coat, history: { ...coat.history, sample: () => frame },
  }], 0);
  for (const permit of [false, true]) {
    const result = AutoMovieExport.admit({ source, request: permit ? {
      ...request, allow: [...request.allow, { feature: "material", loss: "unsupported", source: null }],
    } : request });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const prepared = await result.value.prepare();
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    assert.equal(
      (prepared.warnings ?? []).some((error) => error.kind === "loss" && error.value === "material"), !permit,
    );
    const delivery = prepared.value.write();
    if (!delivery.success) assert.fail(JSON.stringify(delivery.errors));
    assert.ok(delivery.value.report.outcomes.some((entry) =>
      entry.feature === "material" && entry.status === "unsupported" && entry.source.at(-1) === "reliefWeights"));
  }
});
