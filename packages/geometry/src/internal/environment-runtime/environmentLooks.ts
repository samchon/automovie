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

/**
 * Warn of each roughness that neither a finish nor its material states. Finishes in one
 * material share a warning, which stands at the first of them and names them all.
 */
export function environmentLooks(
  { entries }: IEnvironmentInput["source"],
): IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[] {
  type Finish = IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish>;
  type Path = readonly (string | number)[];
  const rows: { readonly material: string | null; readonly segments: Path; readonly names: string[] }[] = [];
  for (const { id, content } of entries) {
    const at = (finish: Finish | undefined, ...path: Path): void => check(
      finish,
      id,
      path,
    );
    switch (content.type) {
      case "building":
        at(content.finish, "finish");
        at(content.floor, "floor");
        for (const roof of content.roofs ??
          [])
          at(roof.finish, "roofs", roof.id, "finish");
        for (const level of content.levels) for (
          const [i, wall] of
          (level.walls ?? []).entries()
        )
          at(wall.finish, "levels", level.id, "walls", i, "finish");
        break;
      case "lift":
        at(content.shaft?.finish, "shaft", "finish");
        at(content.landing?.finish, "landing", "finish");
        break;
      case "ride":
        at(content.rail.finish, "rail", "finish");
        for (const station of content.stations ??
          [])
          at(station.finish, "stations", station.id, "finish");
        break;
      case "terrain":
        at(content.finish, "finish");
        for (const path of content.paths ??
          [])
          at(path.finish, "paths", path.id, "finish");
        for (const water of content.water ??
          [])
          at(water.finish, "water", water.id, "finish");
        for (const stream of content.streams ??
          [])
          at(stream.finish, "streams", stream.id, "finish");
        for (const region of content.regions ??
          [])
          at(region.finish, "regions", region.id, "finish");
        break;
      case "mass":
      case "passage":
        at(content.finish, "finish");
        break;
      case "furnishing":
      case "light":
      case "object":
        break;
    }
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
