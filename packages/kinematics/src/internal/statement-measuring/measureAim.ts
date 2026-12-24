import type {
  AutoMovieStagingUnit,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { nearestTurn } from "../motion-measuring/nearestTurn";
import { addWarnings } from "../staged-answers/addWarnings";
import type { IComparedRow } from "./IComparedRow";
import type { IComparison } from "./IComparison";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { IMovedFrame } from "./IMovedFrame";
import type { StatementAsk } from "./StatementAsk";
import { measureAngle } from "./measureAngle";
import { measureDistance } from "./measureDistance";
import { moveFrameColumns } from "./moveFrameColumns";
import { refuseMeasured } from "./refuseMeasured";
import { sumCoordinates } from "./sumCoordinates";

/** The one row of a goal that wants a measure within bounds. */
export function measureAim(
  staging: IAutoMovieResolvedStaging,
  scene: IMeasuringScene,
  { reader, asked, tolerance }: Extract<StatementAsk, { readonly type: "measure" }>,
  statement: number,
): IAutoMovieStagingResult<readonly IComparedRow[]> {
  const row = (
    { value, change, drifts }: IComparison,
    unit: AutoMovieStagingUnit,
    near: number = value[0]!,
  ): IAutoMovieStagingResult<readonly IComparedRow[]> =>
    ({
      success: true,
      value: [
        {
          part: null,
          pair: -1,
          value: near,
          unit,
          asked,
          tolerance,
          change: change[0]!,
          drifts,
        },
      ],
    });
  if (reader.type === "coordinate") {
    const { rig } = staging.bodies[reader.use.body]!;
    const sum: IComparison | null = sumCoordinates(scene, reader.use);
    return sum === null
      ? refuseMeasured(
          statement,
          "missing",
          `The coordinates of ${rig.rig.id}`,
          `A goal wants a value of ${rig.rig.id}, which has no pose at this moment.`,
          "Place that body first, or name one that is present.",
        )
      : row(sum, rig.coordinates[reader.use.coordinates[0]!]!.unit);
  }

  const from: IAutoMovieStagingResult<IMovedFrame> = moveFrameColumns(
    scene,
    reader.from,
  );
  if (!from.success) return from;
  const to: IAutoMovieStagingResult<IMovedFrame> = moveFrameColumns(
    scene,
    reader.to,
  );
  if (!to.success) return to;
  if (reader.type === "distance")
    return addWarnings(row(measureDistance(from.value, to.value, reader.along), "m"), [from, to]);
  const angle: IComparison | null = measureAngle(from.value, to.value, reader);
  if (angle === null)
    return refuseMeasured(
      statement, "undecided", "Two axes that show an angle about the third one", "An axis of the angle lies along the one about which it is measured, so there is no angle here, and none is held.",
      "Measure without the third axis, or name axes that stand square to it.",
    );
  // A signed angle comes back after a whole turn, and the value nearest to its bounds is meant.
  return addWarnings(
    row(
      angle,
      "deg",
      reader.about === null
        ? angle.value[0]!
        : nearestTurn(angle.value[0]!, [asked.least, asked.most], 360),
    ),
    [from, to],
  );
}
