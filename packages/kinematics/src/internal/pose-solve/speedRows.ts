import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieResolvedPose, IAutoMovieStagingResult } from "@automovie/interface";

import type { IAskedRange } from "../statement-measuring/IAskedRange";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import { compareFrames } from "../statement-measuring/compareFrames";
import { measureAim } from "../statement-measuring/measureAim";
import { moveFrameColumns } from "../statement-measuring/moveFrameColumns";
import { offsetMoved } from "../statement-measuring/offsetMoved";
import { sweepScene } from "../statement-measuring/sweepScene";
import type { IPoseProblem } from "./IPoseProblem";
import type { ISpeedRow } from "./ISpeedRow";

const NOTHING: IAskedRange = { least: 0, most: 0, leastRate: 0, mostRate: 0 };

/**
 * The wanted speeds as rows over the rates of the unknowns, at one pose.
 *
 * What moves outside of the part belongs to the drift of a row, so a wish against a moving
 * target is served by the difference of both. A speed whose drift is not known gives none.
 */
export function speedRows({ props, ground, freedoms, speeds }: IPoseProblem, pose: IAutoMovieResolvedPose): IAutoMovieStagingResult<readonly ISpeedRow[]> {
  if (speeds.length === 0) return { success: true, value: [] };
  const swept: IAutoMovieStagingResult<IMeasuringScene> = sweepScene(ground, pose, props.part.unknowns);
  if (!swept.success) return swept;
  const scene: IMeasuringScene = swept.value;
  const found: ISpeedRow[] = [];
  for (const speed of speeds) {
    const { ask, rows } = speed;
    let changes: readonly Float64Array[];
    let drifts: boolean;
    if (ask.type === "measure") {
      const measured = measureAim(props.staging, scene, ask, speed.statement);
      if (!measured.success) return measured;
      changes = measured.value.map(({ change }) => change);
      drifts = measured.value.every((one) => one.drifts);
    } else {
      const [a, b] = [moveFrameColumns(scene, ask.a), moveFrameColumns(scene, ask.b)];
      if (!a.success) return a;
      if (!b.success) return b;
      // Fixed to the second frame with the attitude of the first, so its turn changes by the turning speed alone.
      const { multiply, inverse } = AutoMovieGeometryQuaternion;
      const seen = offsetMoved(b.value, { x: 0, y: 0, z: 0 }, multiply(inverse(b.value.at.rotation), a.value.at.rotation));
      const compared = compareFrames(a.value, seen, [NOTHING, NOTHING, NOTHING]);
      changes = compared.change;
      ({ drifts } = compared);
    }
    if (!drifts) continue;
    for (const { row, least, most } of rows) {
      const change: Float64Array = changes[row]!;
      found.push({ speed, least, most, drift: change[freedoms.length]!, change: Float64Array.from(freedoms, ({ scale }, unknown: number): number => change[unknown]! * scale) });
    }
  }
  return { success: true, value: found };
}
