import { AutoMovieGeometryQuaternion } from "@automovie/geometry";

import { takeStaged } from "../staged-answers/takeStaged";
import type { IAskedRange } from "../statement-measuring/IAskedRange";
import { compareFrames } from "../statement-measuring/compareFrames";
import { measureAim } from "../statement-measuring/measureAim";
import { moveFrameColumns } from "../statement-measuring/moveFrameColumns";
import { offsetMoved } from "../statement-measuring/offsetMoved";
import { relateHold } from "../statement-measuring/relateHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import type { ISpeedRow } from "./ISpeedRow";

const NOTHING: IAskedRange = { least: 0, most: 0, leastRate: 0, mostRate: 0 };

/**
 * The wanted speeds as rows over the rates of the unknowns, at one pose.
 *
 * What moves outside of the part belongs to the drift of a row, so a wish against a moving
 * target is served by the difference of both. A speed whose drift is not known gives none.
 * Neither does one that cannot be read, and the problem tells it.
 */
export function speedRows(
  { props, freedoms, speeds, findings }: IPoseProblem,
  { scene }: Pick<IPoseState, "scene">,
): readonly ISpeedRow[] {
  const found: ISpeedRow[] = [];
  // Reuse per-call frame comparisons across speeds that read the same pair (e.g. linear + angular, or x + z slip).
  const heldCache: {
    readonly a: unknown;
    readonly b: unknown;
    readonly surfaces: unknown;
    readonly result: { readonly changes: readonly Float64Array[]; readonly drifts: boolean } | null;
  }[] = [];
  const wishedCache: {
    readonly a: unknown;
    readonly b: unknown;
    readonly result: { readonly changes: readonly Float64Array[]; readonly drifts: boolean } | null;
  }[] = [];
  for (const speed of speeds) {
    const { ask, rows } = speed;
    let changes: readonly Float64Array[];
    let drifts: boolean;
    if (ask.type === "measure") {
      const measured = takeStaged(
        measureAim(props.staging, scene, ask, speed.statement),
        findings,
      );
      if (measured === null) continue;
      changes = measured.map(({ change }) => change);
      drifts = measured.every((one) => one.drifts);
    } else if (!speed.wished) {
      let cached = heldCache.find((entry) =>
        entry.a === ask.a && entry.b === ask.b && entry.surfaces === ask.surfaces,
      );
      if (cached === undefined) {
        const related = takeStaged(relateHold(scene, ask, null), findings);
        cached = {
          a: ask.a,
          b: ask.b,
          surfaces: ask.surfaces,
          result: related === null ? null : { changes: related.change, drifts: related.drifts },
        };
        heldCache.push(cached);
      }
      if (cached.result === null) continue;
      ({ changes, drifts } = cached.result);
    } else {
      let cached = wishedCache.find((entry) => entry.a === ask.a && entry.b === ask.b);
      if (cached === undefined) {
        const [a, b] = [
          takeStaged(moveFrameColumns(scene, ask.a), findings),
          takeStaged(moveFrameColumns(scene, ask.b), findings),
        ];
        if (a === null || b === null) {
          cached = { a: ask.a, b: ask.b, result: null };
        } else {
          // Fixed to the second frame with the attitude of the first, so its turn changes by the turning speed alone.
          const { multiply, inverse } = AutoMovieGeometryQuaternion;
          const seen = offsetMoved(
            b,
            { x: 0, y: 0, z: 0 },
            multiply(inverse(b.at.rotation), a.at.rotation),
          );
          const compared = compareFrames(a, seen, [NOTHING, NOTHING, NOTHING]);
          cached = {
            a: ask.a,
            b: ask.b,
            result: { changes: compared.change, drifts: compared.drifts },
          };
        }
        wishedCache.push(cached);
      }
      if (cached.result === null) continue;
      ({ changes, drifts } = cached.result);
    }
    if (!drifts) continue;
    for (const { row, least, most } of rows) {
      const change: Float64Array = changes[row]!;
      found.push({
        speed,
        least,
        most,
        drift: change[freedoms.length]!,
        change: Float64Array.from(
          freedoms,
          ({ scale }, unknown: number): number => change[unknown]! * scale,
        ),
      });
    }
  }
  return found;
}
