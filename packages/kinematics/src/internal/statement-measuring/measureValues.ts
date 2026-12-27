import type {
  AutoMovieStagingUnit,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { nameCoordinate } from "../motion-measuring/nameCoordinate";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IComparedRow } from "./IComparedRow";
import type { IComparison } from "./IComparison";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { StatementAsk } from "./StatementAsk";
import { sumCoordinates } from "./sumCoordinates";
import { tellMeasured } from "./tellMeasured";

/** One row for each coordinate of which keys want a value at this second. */
export function measureValues(
  staging: IAutoMovieResolvedStaging,
  scene: IMeasuringScene,
  { values, tolerance }: Extract<StatementAsk, { readonly type: "values" }>,
  statement: number,
  findings: StagedFinding[],
): readonly IComparedRow[] {
  const rows: IComparedRow[] = [];
  for (const key of values) {
    const { use, asked } = key;
    const { rig } = staging.bodies[use.body]!;
    const sum: IComparison | null = sumCoordinates(scene, use);
    if (sum === null) {
      findings.push(
        tellMeasured(
          statement,
          "missing",
          `The coordinates of ${rig.rig.id}`,
          `Keys want values of ${rig.rig.id}, which has no pose at this moment.`,
          "Place that body first, or state the keys while it is present.",
        ),
      );
      continue;
    }
    const [first] = use.coordinates;
    const unit: AutoMovieStagingUnit = rig.coordinates[first!]!.unit;
    // Several coordinates are a share, which has its own name in the rig.
    const share: number = use.coordinates.length < 2
      ? -1
      : rig.shares.findIndex(
          ({ coordinates }) => coordinates.join() === use.coordinates.join(),
        );
    rows.push({
      key,
      part: share < 0 ? nameCoordinate(rig, first!) : rig.rig.shares![share]!.id,
      pair: -1,
      value: sum.value[0]!,
      unit,
      asked,
      tolerance: unit === "m" ? tolerance.distance : tolerance.angle,
      change: sum.change[0]!,
      drifts: sum.drifts,
    });
  }
  return rows;
}
