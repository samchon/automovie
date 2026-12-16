import type { IAutoMovieGeometryError, IAutoMovieHumanUnderwear, IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear as Underwear } from "../../garment/AutoMovieArchetypeUnderwear";
import { prepareUnderwearPose } from "./prepareUnderwearPose";

/** Never reuse earlier draw buffers on a failed publication attempt. */
export function garmentWeb(input: Underwear.IPresentation): IAutoMovieResult<Underwear.IVerified, IAutoMovieGeometryError, null> {
  function reject(path: string, value: unknown, reason: string): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
    return {success:false,value:null,errors:[{domain:"geometry",kind:"surface",severity:"error",path,value,reason,
      expected:"A current wearer with verified opaque chest and pelvic coverage.",
      fix:"Rebind fitted layers to the displayed skin and verify the final pose before publishing."}]};
  }
  const {wearer,revision,current,positions} = input;
  if (!revision.trim() || current() !== revision) return reject("revision",revision,"Stale wearer or pose.");
  const choices: IAutoMovieHumanUnderwear = input.underwear ?? {top:"bra",bottom:"boxerBriefs",color:"#124155"};
  if (choices.top !== "bra" || (choices.bottom !== "briefs" && choices.bottom !== "boxerBriefs") || !/^#[0-9a-f]{6}$/iu.test(choices.color))
    return reject("underwear",choices,"Missing or invalid fitted coverage.");
  try {
    const fit: Underwear.IPose = prepareUnderwearPose(wearer,choices);
    const layers: Float32Array[] = fit.shells.map((shell: Underwear.IShell): Float32Array => new Float32Array(shell.positions.length));
    const report: Underwear.ICoverageReport = fit.update(positions,layers);
    if (!report.success) return reject("coverage",report,"The final garment buffers failed coverage.");
    if (current() !== revision) return reject("revision",revision,"The wearer changed during verification.");
    return {success:true,value:{revision,report,layers:fit.shells.map((shell: Underwear.IShell,i: number): Underwear.ILayer =>
      ({name:shell.name,positions:layers[i]!,indices:shell.indices,colors:shell.colors}))}};
  } catch (error) {
    return reject("wearer",revision,error instanceof Error ? error.message : "Invalid wearable surface.");
  }
}
