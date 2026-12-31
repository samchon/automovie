import type { IFindings } from "../diagnostics/IFindings";
import { filmFinding } from "../diagnostics/filmFinding";
import { gatherCauses } from "../diagnostics/gatherCauses";
import type { ICompiledScene } from "./ICompiledScene";

/**
 * Tell a shot what is wrong with the scenes before its own, the first one first.
 *
 * @param later The path from the shot to the scene that goes on from the others.
 */
export function gatherEarlier(
  found: IFindings,
  current: ICompiledScene,
  later: readonly string[] = ["scene"],
): void {
  if (current.hasEarlierFindings === false) return;
  const chain: ICompiledScene[] = [];
  const path: string[] = [...later];
  for (let scene = current; scene.earlier && scene.hasEarlierFindings !== false; scene = scene.earlier) {
    chain.push(scene);
    path.push("continues", "scene");
  }
  for (const scene of chain.reverse()) {
    const earlier: ICompiledScene = scene.earlier!;
    if (!earlier.result.success || earlier.result.warnings?.length)
      gatherCauses(
        found,
        "film.bind",
        { segments: [...path, "staging"], value: earlier.staging.id },
        earlier.result,
      );
    if (scene.handoffReport &&
        (!scene.handoffReport.value.success || scene.handoffReport.value.warnings?.length))
      gatherCauses(
        found,
        "film.bind",
        { segments: [...path, "staging"], value: earlier.staging.id },
        scene.handoffReport.value,
      );
    path.pop();
    for (const { value, expected, reason, fix } of scene.faults)
      found.errors.push(
        filmFinding("film.bind", "edit", [...path, "at"], value, expected, reason, fix),
      );
    path.pop();
  }
}
