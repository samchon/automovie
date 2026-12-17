import {
  AutoMovieCoreGarmentWearer,
  AutoMovieCoreGarmentCoverage as Coverage,
} from "@automovie/core";
import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanUnderwear,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear as Underwear } from "../../garment/AutoMovieArchetypeUnderwear";
import { prepareUnderwearCoverage } from "../garment-coverage/prepareUnderwearCoverage";
import { prepareUnderwearPose } from "./prepareUnderwearPose";

/** Never reuse earlier draw buffers on a failed publication attempt. */
export function garmentWeb(
  input: Underwear.IPresentation,
): IAutoMovieResult<Underwear.IVerified, IAutoMovieGeometryError, null> {
  function reject(
    path: string,
    value: unknown,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
    return {
      success: false,
      value: null,
      errors: [
        {
          domain: "geometry",
          kind: "surface",
          severity: "error",
          path,
          value,
          reason,
          expected: "A current wearer with verified opaque chest and pelvic coverage.",
          fix: "Rebind fitted layers to the displayed skin and verify the final pose before publishing.",
        },
      ],
    };
  }
  const { wearer,revision,current,positions } = input;
  if (!revision.trim() || current() !== revision)
    return reject("revision", revision, "Stale wearer or pose.");
  const choices: IAutoMovieHumanUnderwear = input.underwear ??
    { top: "bra",bottom: "boxerBriefs",color: "#124155" };
  if (
    choices.top !== "bra" ||
    (choices.bottom !== "briefs" &&
    choices.bottom !== "boxerBriefs") ||
    !/^#[0-9a-f]{6}$/iu.test(choices.color)
  )
    return reject("underwear", choices, "Missing or invalid fitted coverage.");
  try {
    const specification = prepareUnderwearCoverage(wearer, choices);
    const fit: Underwear.IPose = prepareUnderwearPose(
      wearer,
      choices,
      specification,
    );
    const layers: Float32Array[] = fit.shells.map(
      (shell: Underwear.IShell): Float32Array => new Float32Array(
        shell.positions.length,
      ),
    );
    const report: Underwear.ICoverageReport = fit.update(positions, layers);
    if (!report.success)
      return reject("coverage", report, "The final garment buffers failed coverage.");
    // The anchor and centroid checks do not see every ray. Keep the
    // region bound to the neutral skin while testing the final draw.
    const aliases = wearer.physicalVertices && AutoMovieCoreGarmentWearer.rows({
      physicalVertices: wearer.physicalVertices, positions: wearer.positions,
    });
    for (const region of specification.requirements) {
      const id = fit.shells.findIndex((shell) =>
        region.panels.includes(shell.name),
      );
      if (id < 0)
        return reject("coverage", region.name, "Required panel is missing.");
      const inside = Float64Array.from(region.inside);
      if (aliases) {
        for (const [i, row] of aliases.entries())
          inside[row] =
          Math.max(inside[row]!, inside[i]!);
        for (const [i, row] of aliases.entries()) inside[i] = inside[row]!;
      }
      const faces: number[] = [];
      const { indices } = wearer;
      for (let i: number = 0; i < indices.length; i += 3) {
        const a = indices[i]!;
        const b = indices[i + 1]!;
        const c = indices[i + 2]!;
        if (
          aliases &&
          (aliases[a] === aliases[b] ||
          aliases[b] === aliases[c] ||
          aliases[c] === aliases[a])
        )
          continue;
        if (inside[a]! > 0 || inside[b]! > 0 || inside[c]! > 0)
          faces.push(i / 3);
      }
      const result = Coverage.measureAttached({
        wearer: { ...wearer, positions }, faces, inside, ...specification.standoff,
        positions: layers[id]!, indices: fit.shells[id]!.indices,
        // These cap work only. An unresolved fragment fails the pose.
        budget: 48, refinements: 10,
      });
      if (!result.success) return result;
      if (result.value.first !== null)
        return reject("coverage." + region.name, result.value, "The final panel leaves an opening or unresolved area.");
    }
    if (current() !== revision)
      return reject("revision", revision, "The wearer changed during verification.");
    return {success: true,value: {revision,report,layers: fit.shells.map((
      shell: Underwear.IShell,
      i: number,
    ): Underwear.ILayer =>
      ({ name: shell.name,positions: layers[i]!,indices: shell.indices,colors: shell.colors }))}};
  } catch (error) {
    return reject(
      "wearer",
      revision,
      error instanceof Error ? error.message : "Invalid wearable surface.",
    );
  }
}
