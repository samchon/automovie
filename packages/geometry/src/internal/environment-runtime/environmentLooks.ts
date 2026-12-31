import type {
  AutoMovieEnvironmentFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieEnvironmentFinish,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { COMMON_MATERIALS } from "../physical-material/COMMON_MATERIALS";
import { UNSTATED_LOOK } from "../physical-material/UNSTATED_LOOK";
import { materialId } from "../physical-material/materialId";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentKind } from "./IEnvironmentKind";
import { resolveEnvironmentKind } from "./resolveEnvironmentKind";

/**
 * Warn of each roughness that neither a finish nor its material states. Finishes in one
 * material share a warning, which stands at the first of them and names them all.
 */
export function environmentLooks(
  { entries }: IEnvironmentInput["source"],
  kinds?: ReadonlyMap<string, IEnvironmentKind<unknown>>,
): IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[] {
  type Finish = IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish>;
  type Path = readonly (string | number)[];
  const rows: { readonly material: string | null; readonly segments: Path; readonly names: string[] }[] = [];
  for (const { id, content } of entries) {
    for (
      const { finish, path } of
      resolveEnvironmentKind(content.type, kinds)?.finishes?.(content) ??
      []
    )
      check(finish, id, path);
  }
  return rows.map(({ material, segments, names }) => ({
    ...familyFinding("environment.finish", "material" as const, segments, material,
      `No roughness is stated ${material === null ? "" : `by the material ${material} or `}by ${names.join(", ")}. ` +
        `Drawn with ${UNSTATED_LOOK.roughness}, which is no measurement.`,
      `State the roughness on the finish${material === null ? "" : `, or in the appearance of its material`}.`),
    severity: "warning" as const,
  }));

  function check(finish: Finish | undefined, id: string, path: Path): void {
    if (!finish || finish.roughness !== undefined) return;
    const { material } = finish;
    const known = typeof material === "string"
      ? COMMON_MATERIALS[material]
      : material;
    if (known?.appearance?.roughness !== undefined) return;
    const name: string | null = material === undefined
      ? null
      : materialId(material);
    const place: string = [id, ...path].join("/");
    const row = rows.find((r) => r.material === name);
    if (row) row.names.push(place);
    else rows.push({ material: name, segments: ["entries", id, "content", ...path, "roughness"], names: [place] });
  }
}
