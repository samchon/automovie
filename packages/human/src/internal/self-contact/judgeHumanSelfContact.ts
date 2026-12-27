import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";

import type { IHumanSelfContactDeclaration } from "./IHumanSelfContactDeclaration";
import type { IHumanSelfContactVerdict } from "./IHumanSelfContactVerdict";
import type { IHumanTissuePlace } from "./IHumanTissuePlace";
import { limitHumanPress } from "./limitHumanPress";

/**
 * Judge one pose's measured region pairs against its declared contacts.
 *
 * A press may go as deep as the soft tissue of both sides gives way there
 * (`limitHumanPress`). A crossing that nobody declared has the same limit and
 * is told as `pressed`. One without a limit or a depth is `unmeasured` where a
 * press is declared and a defect otherwise. A `touch` declaration admits
 * contact but no crossing. Declared pairs that never met close the list as
 * `apart`.
 *
 * @param tissue Where the pair is pressed deepest and what lies under the skin
 *   there, in the order of its regions; `null` where that is not known.
 */
export function judgeHumanSelfContact(
  pairs: readonly AutoMovieGeometryMeshInspectionOperations.IRegionContactPair[],
  declarations: readonly IHumanSelfContactDeclaration[],
  tissue: (
    pair: AutoMovieGeometryMeshInspectionOperations.IRegionContactPair,
  ) => readonly [IHumanTissuePlace, IHumanTissuePlace] | null,
): IHumanSelfContactVerdict[] {
  const key = (regions: readonly [string, string]): string =>
    regions[0] < regions[1]
      ? `${regions[0]}\u0000${regions[1]}`
      : `${regions[1]}\u0000${regions[0]}`;
  const declared: Map<string, IHumanSelfContactDeclaration> = new Map();
  for (const declaration of declarations) {
    const at: string = key(declaration.regions);
    // A press admits what a touch does, so the looser declaration wins.
    if (declared.get(at)?.kind !== "press") declared.set(at, declaration);
  }
  const met: Set<string> = new Set();
  const verdicts: IHumanSelfContactVerdict[] = pairs.map(
    (
      pair: AutoMovieGeometryMeshInspectionOperations.IRegionContactPair,
    ): IHumanSelfContactVerdict => {
      const at: string = key(pair.regions);
      met.add(at);
      const kind: "touch" | "press" | null = declared.get(at)?.kind ?? null;
      const places: IHumanSelfContactVerdict["places"] =
        pair.crossings === 0 ? null : tissue(pair);
      const limit: number | null =
        places === null
          ? null
          : limitHumanPress(places[0].tissue, places[1].tissue);
      return {
        regions: pair.regions,
        pair,
        declared: kind,
        places,
        limit,
        verdict:
          pair.crossings === 0
            ? kind === null
              ? "contact"
              : "declared"
            : crossing(kind, pair.depth, limit),
      };
    },
  );
  for (const [at, declaration] of declared)
    if (!met.has(at))
      verdicts.push({
        regions: declaration.regions,
        pair: null,
        declared: declaration.kind,
        places: null,
        limit: null,
        verdict: "apart",
      });
  return verdicts;
}

function crossing(
  declared: "touch" | "press" | null,
  depth: number | null,
  limit: number | null,
): IHumanSelfContactVerdict["verdict"] {
  if (declared === "touch") return "defect";
  if (depth === null || limit === null)
    return declared === "press" ? "unmeasured" : "defect";
  if (depth > limit) return "defect";
  return declared === "press" ? "declared" : "pressed";
}
