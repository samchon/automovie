import type {
  IAutoMovieModelFriction,
  IAutoMovieModelYield,
} from "@automovie/interface";

import type { IModelInput } from "./IModelInput";
import type { ModelIssues } from "./ModelIssues";
import { checkFriction } from "./checkFriction";

/**
 * The friction and the give of each part that a test could have measured. The rest is
 * told and left out, or taken at the nearest admitted value.
 */
export function checkPartContacts(input: IModelInput, issues: ModelIssues): {
  frictions: ReadonlyMap<string, readonly IAutoMovieModelFriction[]>;
  yields: ReadonlyMap<string, IAutoMovieModelYield>;
} {
  const frictions: Map<string, readonly IAutoMovieModelFriction[]> = new Map();
  const yields: Map<string, IAutoMovieModelYield> = new Map();
  for (const [index, part] of input.parts.entries()) {
    const path: Path = ["parts", input.partIndices?.[index] ?? index];
    const rigidOnly = part.shape.type === "assembly"
      ? "A placed model states this on its own parts."
      : part.drawn || !input.physics
        ? "A part without mass and collider touches nothing."
        : null;
    if (part.friction) {
      if (rigidOnly)
        issues.tell("model.friction", "unsupported", [...path, "friction"], rigidOnly, part.id);
      else frictions.set(part.id, checkFriction(part.friction, [...path, "friction"], issues));
    }
    if (part.yields) {
      const give = rigidOnly
        ? undefined
        : checkYield(part.yields, input, [...path, "yields"], issues);
      if (rigidOnly)
        issues.tell("model.yields", "unsupported", [...path, "yields"], rigidOnly, part.id);
      else if (give) yields.set(part.id, give);
    }
  }
  return { frictions, yields };
}

type Path = readonly (string | number)[];

function checkYield(
  give: IAutoMovieModelYield, input: IModelInput, path: Path, issues: ModelIssues,
): IAutoMovieModelYield | undefined {
  const tell = (
    kind: "range" | "reference",
    at: Path,
    reason: string,
    value: string | number | null = null,
  ): void =>
    issues.tell("model.yields", kind, [...path, ...at], reason, value);
  if (give.type === "sheet") {
    const { warp, weft, shear, damping, bending, ...rest } = give.fabric;
    const stiff = (
      name: string,
      value: number | undefined,
    ): number | undefined => {
      if (value === undefined || value > 0) return value;
      tell("range", ["fabric", name], "Expected a positive stiffness.", value);
      return undefined;
    };
    const own = {
      warp: stiff("warp", warp),
      weft: stiff("weft", weft),
      shear: stiff("shear", shear),
    };
    const bent: number | undefined = stiff("bending", bending);
    const slow: boolean = damping !== undefined && damping < 0;
    if (slow)
      tell("range", ["fabric", "damping"], "Expected zero or more seconds.", damping);
    if (!give.held.length)
      tell("reference", ["held"], "A sheet hangs from at least one site.");
    const held: string[] = give.held.filter((id, index) => {
      if (input.sites.some((site) => site.id === id)) return true;
      tell(
        "reference",
        ["held", index],
        "The sheet is held at an unknown site.",
        id,
      );
      return false;
    });
    // Without a stiffness of its own or a place to hang from, the part stays rigid.
    if (!held.length || bent === undefined) return undefined;
    return {
      ...give,
      held,
      fabric: {
        ...rest,
        bending: bent,
        ...(own.warp !== undefined && { warp: own.warp }),
        ...(own.weft !== undefined && { weft: own.weft }),
        ...(own.shear !== undefined && { shear: own.shear }),
        ...(damping !== undefined && { damping: slow ? 0 : damping }),
      },
    };
  }
  if (give.area <= 0)
    tell("range", ["area"], "Expected a positive indenter area.", give.area);
  if (!give.readings.length)
    tell("reference", ["readings"], "A squeeze needs at least one measured load.");
  let load: number = 0;
  let depth: number = 0;
  const readings = give.readings.filter((reading, index) => {
    if (reading.load <= 0 || reading.load < load) {
      tell(
        "range",
        ["readings", index, "load"],
        "Expected a positive load, no less than the one before.",
        reading.load,
      );
      return false;
    }
    if (reading.depth <= depth) {
      tell(
        "range",
        ["readings", index, "depth"],
        "Expected a depth below the one before.",
        reading.depth,
      );
      return false;
    }
    ({ load, depth } = reading);
    return true;
  });
  if (give.greatest < depth)
    tell("range", ["greatest"], "A measured depth passes the greatest one.", give.greatest);
  return give.area > 0 && readings.length
    ? { ...give, readings, greatest: Math.max(give.greatest, depth) }
    : undefined;
}
