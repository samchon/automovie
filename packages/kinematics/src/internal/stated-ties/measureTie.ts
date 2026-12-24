import { AutoMovieGeometryRigRoomOperations as Room } from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { sumTolerance } from "../least-work/sumTolerance";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IComparedRow } from "../statement-measuring/IComparedRow";
import type { IComparison } from "../statement-measuring/IComparison";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import type { StatedTieMember } from "./StatedTieMember";
import { readMembers } from "./readMembers";

/**
 * Compare a pose with a stated tie: the sum with its range, or the follower with its table.
 *
 * The tolerance is that of a coupling of a rig. A tie that is not engaged has a row without
 * bounds, so whoever reads it over a time sees that nothing is asked and not that something is
 * missing.
 */
export function measureTie(
  staging: IAutoMovieResolvedStaging,
  scene: IMeasuringScene,
  ask: Extract<StatementAsk, { readonly type: "tie" }>,
  statement: number,
  findings: StagedFinding[],
): readonly IComparedRow[] {
  const { tie: { members, rig, near, past }, law } = ask;
  const unitOf = (one: StatedTieMember): AutoMovieStagingUnit =>
    one.type === "direction"
      ? one.direction < 3
        ? "m"
        : "deg"
      : staging.bodies[one.use.body]!.rig.coordinates[one.use.coordinates[0]!]!
          .unit;
  const stated = law ?? (rig.couplings[0] as Exclude<typeof law, null>);
  const first: number = stated.type === "sum"
    ? stated.coordinates[0]!
    : stated.follower;
  if (law === null)
    return [
      {
        part: null,
        pair: -1,
        value: 0,
        unit: unitOf(members[first]!),
        asked: { least: -Infinity, most: Infinity, leastRate: 0, mostRate: 0 },
        tolerance: near[first]!,
        change: new Float64Array(scene.width + 1),
        drifts: true,
      },
    ];
  const read: IComparison | null = readMembers(scene, ask, statement, findings);
  if (read === null) return [];
  const { value, slopes }: Room.IRigFollow = Room.slackOf(rig, law, read.value);
  const isSum: boolean = law.type === "sum";
  const [least, most]: readonly [number, number] =
    law.type === "sum" ? [law.least, law.most] : [0, 0];
  const allowed: Float64Array = least === most ? near : past;
  const own: number = law.type === "sum"
    ? sumTolerance(law, (one) => allowed[one]!)
    : near[law.follower]!;
  /** The change of the slack, at a corner that of the side to which a step goes. */
  const changeAlong = (step: Float64Array | null): Float64Array => {
    const change: Float64Array = new Float64Array(scene.width + 1);
    for (const { leader, falling, growing } of slopes) {
      const moves: Float64Array = read.change[leader]!;
      const grows: boolean =
        step !== null &&
        step.reduce((sum, one, column) => sum + one * moves[column]!, 0) > 0;
      const slope: number = grows ? growing : falling;
      for (const [column, one] of moves.entries())
        change[column] = change[column]! + slope * one;
    }
    return change;
  };
  return [
    {
      part: null,
      pair: -1,
      value,
      unit: unitOf(members[first]!),
      asked: { least, most, leastRate: 0, mostRate: 0 },
      // A sum of flat tables never changes, so any tolerance tells the same of it.
      tolerance: own > 0 || !isSum ? own : allowed[first]!,
      change: changeAlong(null),
      drifts: read.drifts,
      ...(slopes.some(({ falling, growing }) => falling !== growing) && {
        along: changeAlong,
      }),
    },
  ];
}
