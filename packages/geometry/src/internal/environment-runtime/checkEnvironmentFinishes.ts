import type {
  AutoMovieEnvironmentFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieEnvironmentFinish,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentKind } from "./IEnvironmentKind";
import { resolveEnvironmentKind } from "./resolveEnvironmentKind";

/**
 * Validate numeric surface appearance factors on every declared finish so
 * out-of-range `metallic` or `roughness` values produce explicit range findings.
 */
export function checkEnvironmentFinishes(
  { entries }: IEnvironmentInput["source"],
  kinds?: ReadonlyMap<string, IEnvironmentKind<unknown>>,
): IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[] {
  type Finish = IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish>;
  type Path = readonly (string | number)[];
  const findings: IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[] = [];
  for (const { id, content } of entries) {
    for (
      const { finish, path } of
      resolveEnvironmentKind(content.type, kinds)?.finishes?.(content) ?? []
    )
      check(finish, id, path);
  }
  return findings;

  function check(finish: Finish | undefined, id: string, path: Path): void {
    if (!finish) return;
    if (
      finish.metallic !== undefined &&
      !(finish.metallic >= 0 && finish.metallic <= 1)
    ) {
      findings.push(
        familyFinding(
          "environment.finish",
          "material",
          ["entries", id, "content", ...path, "metallic"],
          finish.metallic,
          "Expected metallic between 0 and 1.",
          "State metallic between 0 and 1.",
        ),
      );
    }
    if (
      finish.roughness !== undefined &&
      !(finish.roughness >= 0 && finish.roughness <= 1)
    ) {
      findings.push(
        familyFinding(
          "environment.finish",
          "material",
          ["entries", id, "content", ...path, "roughness"],
          finish.roughness,
          "Expected roughness between 0 and 1.",
          "State roughness between 0 and 1.",
        ),
      );
    }
    if (
      finish.material !== undefined &&
      typeof finish.material !== "string" &&
      finish.material.appearance !== undefined
    ) {
      const { metallic, roughness } = finish.material.appearance;
      if (metallic !== undefined && !(metallic >= 0 && metallic <= 1)) {
        findings.push(
          familyFinding(
            "environment.finish",
            "material",
            ["entries", id, "content", ...path, "material", "appearance", "metallic"],
            metallic,
            "Expected material metallic between 0 and 1.",
            "State metallic between 0 and 1.",
          ),
        );
      }
      if (roughness !== undefined && !(roughness >= 0 && roughness <= 1)) {
        findings.push(
          familyFinding(
            "environment.finish",
            "material",
            ["entries", id, "content", ...path, "material", "appearance", "roughness"],
            roughness,
            "Expected material roughness between 0 and 1.",
            "State roughness between 0 and 1.",
          ),
        );
      }
    }
  }
}
