import type {
  IAutoMovieExportAdmission, IAutoMovieExportError, IAutoMovieExportModel, IAutoMovieExportOutcome,
  IAutoMovieExportReport, IAutoMovieExportSource, IAutoMovieGarmentHistory, IAutoMovieGarmentLayer,
  IAutoMovieMaterial, IAutoMovieMesh, IAutoMovieModel, IAutoMovieResult,
} from "@automovie/interface";

import { admitExport } from "./admitExport";
import { exportError } from "./exportError";

/** Capture the displayed world-space layers as separate parts of one static model. */
export function garmentExport(
  request: IAutoMovieExportModel,
  layers: readonly IAutoMovieGarmentLayer[],
  t: number,
): IAutoMovieResult<IAutoMovieExportAdmission, IAutoMovieExportError, IAutoMovieExportReport> {
  const errors: IAutoMovieExportError[] = [];
  const report: IAutoMovieExportReport = {request,capture:null,resources:[],outcomes:[]};
  if (request.evaluation.type !== "rest" || !Number.isFinite(t) || !layers.length)
    errors.push(exportError("interval","evaluation",t,"A snapshot of one or more layers at a finite time.",
      "A garment snapshot cannot carry a clip.","Choose rest evaluation and a recorded second."));
  const subjects: Set<string> = new Set();
  const materials: Map<string,IAutoMovieMaterial> = new Map();
  for (const {history,finish} of layers) {
    const {subject,material,start,end} = history;
    if (!subject.trim() || subjects.has(subject) || material !== finish.id || !(t >= start && t <= end))
      errors.push(exportError("binding","layers",subject,"Distinct subjects with matching material and time.",
        "Layer identity or accepted interval does not match.","Bind the accepted generation at this second."));
    subjects.add(subject);
    const prior: IAutoMovieMaterial | undefined = materials.get(material);
    const color: IAutoMovieMaterial["baseColor"] = finish.baseColor;
    if ((color.a !== null && color.a !== 1) || (prior && (prior.roughness !== finish.roughness ||
        prior.metallic !== finish.metallic || prior.baseColor.r !== color.r || prior.baseColor.g !== color.g || prior.baseColor.b !== color.b)))
      errors.push(exportError("identity","material",material,"One opaque finish per material.",
        "The supplied finish is ambiguous or translucent.","Use distinct opaque finishes."));
    materials.set(material, {
      id: material, name: null, baseColor: { ...color }, metallic: finish.metallic,
      roughness: finish.roughness, emissive: null, opacity: 1, baseColorTexture: null,
    });
  }
  if (errors.length) return {success:false,value:report,errors};
  const model: IAutoMovieModel = {id:request.model,name:null,origin:"generated",asset:null,body:null,
    skeleton:null,parts:[],materials:[...materials.values()]};
  const outcomes: IAutoMovieExportOutcome[] = [];
  let captureBytes: number = 0;
  for (const {history} of layers) {
    const {subject,material,item,cut} = history;
    const frame: IAutoMovieGarmentHistory.IFrame | null = history.sample(t);
    if (!frame || frame.time !== t || frame.surface.domain !== subject)
      return {success:false,value:report,errors:[exportError("binding","layers",subject,"The requested accepted frame.",
        "The recorded frame is missing or belongs to another instance.","Reprepare the required interval.")]};
    const mesh: IAutoMovieMesh = frame.surface.mesh;
    captureBytes += 8 * (mesh.positions.length + (mesh.normals?.length ?? 0) + (mesh.uvs?.length ?? 0) + (mesh.indices?.length ?? 0));
    if (captureBytes > request.limits.captureBytes)
      return {success:false,value:report,errors:[exportError("capacity","captureBytes",captureBytes,"A bounded snapshot.",
        "The layer arrays exceed the capture budget.","Reduce the selection or increase the capture budget.")]};
    model.parts.push({id:subject,name:item,attachedBone:null,transform:null,material,geometry:{type:"mesh",mesh}});
    for (const feature of ["animation","physics"] as const)
      outcomes.push({source:["garment",subject,"item",item,"cut",cut,"support",frame.support,"time",String(t),feature],
        feature,status:"unsupported",destination:null,evidence:[{type:"unknown",metric:null,reason:feature==="animation"?
          "A single snapshot omits the recorded trajectory and support changes.":
          "The surface cannot recover panel edits, seam constraints or material response."}]});
  }
  return admitExport({request,source:{acquire(): IAutoMovieExportSource.IGeneration {
    return {revision:request.revision,basis:"right-handed-y-up",metersPerUnit:1,captureBytes,models:[model],
      scenes:[],resources:[],production:null,clips:[],outcomes,release(): void {}};
  }}});
}
