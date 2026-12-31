import type {
  IAutoMovieModelFriction,
  IAutoMovieModelYield,
} from "@automovie/interface";

import type { IModelInput } from "./IModelInput";
import type { ModelIssues } from "./ModelIssues";
import { checkFriction } from "./checkFriction";
import { checkSheetAccuracy } from "./checkSheetAccuracy";
import { isCordMatter } from "./isCordMatter";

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
  let siteIds: ReadonlySet<string> | undefined;
  let partIds: ReadonlySet<string> | undefined;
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
      if (rigidOnly)
        issues.tell("model.yields", "unsupported", [...path, "yields"], rigidOnly, part.id);
      else {
        siteIds ??= new Set(input.sites.map((site) => site.id));
        partIds ??= new Set(input.parts.map((one) => one.id));
        const give = checkYield(
          part,
          part.yields,
          siteIds,
          partIds,
          [...path, "yields"],
          issues,
        );
        if (give) yields.set(part.id, give);
      }
    }
  }
  return { frictions, yields };
}

type Path = readonly (string | number)[];

/** The shapes that have a centreline to lie along. */
const LONG_SHAPES: ReadonlySet<string> = new Set(["strut", "path", "torus"]);

function checkYield(
  part: IModelInput["parts"][number],
  give: IAutoMovieModelYield,
  siteIds: ReadonlySet<string>,
  partIds: ReadonlySet<string>,
  path: Path,
  issues: ModelIssues,
): IAutoMovieModelYield | undefined {
  const tell = (
    kind: "range" | "reference" | "unsupported",
    at: Path,
    reason: string,
    value: string | number | null = null,
  ): void =>
    issues.tell("model.yields", kind, [...path, ...at], reason, value);
  const sited = (held: readonly string[]): string[] => held.filter(
    (id, index) => {
      if (siteIds.has(id)) return true;
      tell(
        "reference",
        ["held", index],
        `The ${give.type} is held at an unknown site.`,
        id,
      );
      return false;
    },
  );
  const carried = (
    carries: readonly string[] | undefined,
  ): { readonly carries?: readonly string[] } => {
    const known: readonly string[] | undefined = carries?.filter(
      (id, index) => {
        if (id !== part.id && partIds.has(id)) return true;
        tell(
          "reference",
          ["carries", index],
          `The ${give.type} carries no other part of this name.`,
          id,
        );
        return false;
      },
    );
    return known?.length ? { carries: known } : {};
  };
  if (give.type === "cord") {
    const { carries, deviation, ...rest } = give;
    const isLong: boolean = LONG_SHAPES.has(part.shape.type);
    if (isLong === false)
      tell("unsupported", [], "A cord needs the shape of a strut, a path or a torus.", part.shape.type);
    const isMade: boolean = isCordMatter(give.matter);
    if (isMade === false)
      tell("range", ["matter"], "Expected a stretch above 0 and no other value below it.");
    const isShort: boolean = deviation !== undefined && deviation <= 0;
    if (isShort)
      tell("range", ["deviation"], "Expected a distance above 0.", deviation);
    const held: readonly string[] = sited(give.held);
    // A cord that has lost every place where it was fast stays rigid, and does not fall.
    if (!isLong || !isMade || (give.held.length > 0 &&
      held.length === 0))
      return undefined;
    return {
      ...rest,
      held,
      ...carried(carries),
      ...(deviation !== undefined && !isShort && { deviation }),
    };
  }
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
    const held: string[] = sited(give.held);
    const { carries, open, ...sheet } = give;
    const isMesh: boolean = open !== undefined && open >= 0 && open < 1;
    if (open !== undefined && !isMesh)
      tell("range", ["open"], "Expected a share from 0 to below 1.", open);
    if (give.accuracy !== undefined && !checkSheetAccuracy(give.accuracy, path, issues))
      return undefined;
    // Never turn missing named supports into a request for free fall.
    if ((give.held.length > 0 && !held.length) || bent === undefined) return undefined;
    return {
      ...sheet,
      held,
      ...carried(carries),
      ...(open !== undefined && isMesh && { open }),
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
