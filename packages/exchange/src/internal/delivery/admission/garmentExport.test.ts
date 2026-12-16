import { nclose } from "@automovie/config";
import type { IAutoMovieExportModel, IAutoMovieGarmentLayer } from "@automovie/interface";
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
  const result = AutoMovieExport.garment(input,[layer("body")],0.5);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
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
