import type { assemblePartModel } from "./assemblePartModel";
import { scopePartAssembly } from "./scopePartAssembly";
import { unstatedPartLook } from "./unstatedPartLook";

type Result = ReturnType<typeof assemblePartModel>;

/**
 * Place a successful assembly and its findings at another root. Only a root
 * leaf takes its name from the placement. Child names stay local, even when
 * they happen to equal the old root. Rebuild when a finding cannot travel.
 */
export function scopePartResult(source: Result, id: string): Result | undefined {
  if (!source.success) return undefined;
  const warnings: NonNullable<Result["warnings"]>[number][] = [];
  for (const warning of source.warnings ?? []) {
    const path = warning.segments;
    const field = path.at(-1);
    if (warning.producer !== "model.material" || warning.kind !== "unsupported" ||
      (field !== "color" && field !== "roughness") || path[0] !== "root") return undefined;
    if (path.length === 3 && path[1] === "element") {
      if (warning.value !== source.value.id) return undefined;
      const placed = unstatedPartLook(field, path, [id]);
      warnings.push({ ...warning, value: placed.value, reason: placed.reason });
    } else if (path.length > 3) warnings.push(warning);
    else return undefined;
  }
  return {
    ...source,
    value: scopePartAssembly(source.value, id),
    ...(warnings.length ? { warnings } : {}),
  };
}
