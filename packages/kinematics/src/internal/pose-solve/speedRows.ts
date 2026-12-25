import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieResolvedPose } from "@automovie/interface";

import { takeStaged } from "../staged-answers/takeStaged";
import type { IAskedRange } from "../statement-measuring/IAskedRange";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import { compareFrames } from "../statement-measuring/compareFrames";
import { measureAim } from "../statement-measuring/measureAim";
import { moveFrameColumns } from "../statement-measuring/moveFrameColumns";
import { offsetMoved } from "../statement-measuring/offsetMoved";
import { relateHold } from "../statement-measuring/relateHold";
import { sweepScene } from "../statement-measuring/sweepScene";
import type { IPoseProblem } from "./IPoseProblem";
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
  { props, ground, freedoms, speeds, findings }: IPoseProblem,
  pose: IAutoMovieResolvedPose,
): readonly ISpeedRow[] {
  if (speeds.length === 0) return [];
  const scene: IMeasuringScene = sweepScene(ground, pose, props.part.unknowns);
  const found: ISpeedRow[] = [];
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
      const related = takeStaged(relateHold(scene, ask, null), findings);
      if (related === null) continue;
      changes = related.change;
      ({ drifts } = related);
    } else {
      const [a, b] = [
        takeStaged(moveFrameColumns(scene, ask.a), findings),
        takeStaged(moveFrameColumns(scene, ask.b), findings),
      ];
      if (a === null || b === null) continue;
      // Fixed to the second frame with the attitude of the first, so its turn changes by the turning speed alone.
      const { multiply, inverse } = AutoMovieGeometryQuaternion;
      const seen = offsetMoved(
        b,
        { x: 0, y: 0, z: 0 },
        multiply(inverse(b.at.rotation), a.at.rotation),
      );
      const compared = compareFrames(a, seen, [NOTHING, NOTHING, NOTHING]);
      changes = compared.change;
      ({ drifts } = compared);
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
