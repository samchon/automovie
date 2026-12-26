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
  { earlier, faults }: ICompiledScene,
  later: readonly string[] = ["scene"],
): void {
  if (!earlier) return;
  const continues: readonly string[] = [...later, "continues"];
  const scene: readonly string[] = [...continues, "scene"];
  gatherEarlier(found, earlier, scene);
  gatherCauses(
    found,
    "film.bind",
    { segments: [...scene, "staging"], value: earlier.staging.id },
    earlier.result,
  );
  for (const { value, expected, reason, fix } of faults)
    found.errors.push(
      filmFinding("film.bind", "edit", [...continues, "at"], value, expected, reason, fix),
    );
}
