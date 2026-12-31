import type {
  IAutoMoviePartLeaf,
  IAutoMoviePartYield,
} from "@automovie/interface";

import type { ModelIssues } from "../model-runtime/ModelIssues";
import { checkSheetAccuracy } from "../model-runtime/checkSheetAccuracy";
import { isCordMatter } from "../model-runtime/isCordMatter";

type Path = readonly (string | number)[];

/** Shapes that have a centreline a cord can follow. */
const LONG_SHAPES: ReadonlySet<string> = new Set(["strut", "path", "torus"]);

/**
 * Validate a leaf's `yields` declaration (cord, sheet, or squeeze) against its shape,
 * physical mass status, and form declaration.
 *
 * Returns the normalized `IAutoMoviePartYield` when valid enough to publish, or `undefined`
 * when a required property fails validation (leaving the leaf rigid with findings).
 */
export function validatePartYield(
  give: IAutoMoviePartYield,
  shapeType: IAutoMoviePartLeaf.Shape["type"],
  drawnOnly: boolean,
  hasForm: boolean,
  leafName: string,
  path: Path,
  issues: ModelIssues,
): IAutoMoviePartYield | undefined {
  const tell = (
    kind: "range" | "reference" | "unsupported" | "conflict",
    at: Path,
    reason: string,
    value: string | number | null = null,
  ): void =>
    issues.tell("model.yields", kind, [...path, ...at], reason, value);

  if (drawnOnly) {
    tell("unsupported", [], "A part without mass and collider touches nothing.", leafName);
    return undefined;
  }
  if (hasForm && (give.type === "cord" || give.type === "sheet")) {
    tell("conflict", [], "A cord or a sheet cannot also declare a form.", give.type);
    return undefined;
  }

  if (give.type === "cord") {
    const { deviation, ...rest } = give;
    const isLong: boolean = LONG_SHAPES.has(shapeType);
    if (!isLong)
      tell("unsupported", [], "A cord needs the shape of a strut, a path or a torus.", shapeType);
    const isMade: boolean = isCordMatter(give.matter);
    if (!isMade)
      tell("range", ["matter"], "Expected a stretch above 0 and no other value below it.");
    const isShort: boolean = deviation !== undefined && deviation <= 0;
    if (isShort)
      tell("range", ["deviation"], "Expected a distance above 0.", deviation);
    if (!isLong || !isMade) return undefined;
    return {
      ...rest,
      ...(deviation !== undefined && !isShort ? { deviation } : {}),
    };
  }

  if (give.type === "sheet") {
    const { warp, weft, shear, damping, bending, ...rest } = give.fabric;
    const stiff = (name: string, value: number | undefined): number | undefined => {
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
    const { open, ...sheet } = give;
    const isMesh: boolean = open !== undefined && open >= 0 && open < 1;
    if (open !== undefined && !isMesh)
      tell("range", ["open"], "Expected a share from 0 to below 1.", open);
    if (give.accuracy !== undefined && !checkSheetAccuracy(give.accuracy, path, issues))
      return undefined;
    if (bent === undefined) return undefined;
    return {
      ...sheet,
      ...(open !== undefined && isMesh ? { open } : {}),
      fabric: {
        ...rest,
        bending: bent,
        ...(own.warp !== undefined ? { warp: own.warp } : {}),
        ...(own.weft !== undefined ? { weft: own.weft } : {}),
        ...(own.shear !== undefined ? { shear: own.shear } : {}),
        ...(damping !== undefined ? { damping: slow ? 0 : damping } : {}),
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
  return give.area > 0 && readings.length > 0
    ? { ...give, readings, greatest: Math.max(give.greatest, depth) }
    : undefined;
}
