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

it("refuses an incomplete layer set or an unacknowledged loss", () => {
  assert.ok(!AutoMovieExport.garment(request,[layer("a")],2).success);
  assert.ok(!AutoMovieExport.garment(request,[layer("a"),layer("a")],0).success);
  const result = AutoMovieExport.garment({...request,allow:[]},[layer("a")],0);
  assert.ok(!result.success);
  assert.ok(result.errors.some(e=>e.kind==="loss" && e.value==="physics"));
});

it("reports independent request and layer errors before reading any surface", () => {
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
  for (const layers of [[observed], [observed, observed]]) {
    const result = AutoMovieExport.garment(invalid, layers, 0);
    assert.ok(!result.success);
    assert.equal(reads, 0);
    assert.ok(result.errors.some((error) => error.kind === "capacity"));
    assert.ok(result.errors.some((error) => error.kind === "policy"));
    assert.equal(result.errors.some((error) => error.kind === "binding"), layers.length > 1);
  }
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

it("requires world-space positions after all garment deformation", () => {
  const coat: IAutoMovieGarmentLayer = layer("coat");
  const frame: IAutoMovieGarmentHistory.IFrame | null = coat.history.sample(0);
  assert.ok(frame);
  frame.surface.mesh.targets = [{
    name: "fold", indices: [2], positions: [0, 0, 0.01], normals: null,
  }];
  const result = AutoMovieExport.garment(request, [{
    ...coat, history: { ...coat.history, sample: () => frame },
  }], 0);
  assert.ok(!result.success);
  assert.ok(result.errors.some((error) => error.kind === "binding" && error.value === "coat"));
});
