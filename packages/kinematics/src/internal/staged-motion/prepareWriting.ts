import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { IRelationShareRow } from "../solve-order/IRelationShareRow";
import { relationShares } from "../solve-order/relationShares";
import type { IWritingBase } from "./IWritingBase";
import { coverBody } from "./coverBody";
import { holdBodies } from "./holdBodies";
import { joinCoordinates } from "./joinCoordinates";
import { partLinks } from "./partLinks";
import { prepareRelations } from "./prepareRelations";
import { spanOf } from "./spanOf";

/**
 * Prepare to write motions of one staging at its seconds.
 *
 * Who holds whom, and when a body exists, rests on names and seconds alone. So whoever writes
 * several movements at the same seconds asks for it once.
 *
 * @param end Second at which the motions end.
 */
export function prepareWriting(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
  end: number,
): IWritingBase {
  const shares: readonly (readonly IRelationShareRow[])[] = schedule.phases.map(
    (_, phase) => relationShares(staging, schedule, phase),
  );
  const held: readonly (readonly AutoMovieKinematicsHolderReading.IHeld[])[] = holdBodies(
    staging,
    schedule,
    shares,
  );
  const spans: readonly (readonly IAutoMovieMotionInterval[])[] = staging.bodies.map(
    ({ from, to }) => {
      const span: IAutoMovieMotionInterval | null = spanOf(
        schedule,
        from,
        to,
        [],
        end,
      );
      return span ? [span] : [];
    },
  );
  return {
    spans,
    relations: prepareRelations(
      staging,
      schedule,
      { start: schedule.seconds[0]!, end },
      shares,
    ),
    cover: (body, entries, report) =>
      partLinks(
        staging.bodies[body]!.id,
        coverBody(
          staging,
          schedule,
          end,
          body,
          spans[body]![0] ?? null,
          entries,
          held[body]!,
          report,
        ),
        report,
      ),
    join: (body, entries, report) =>
      joinCoordinates(staging.bodies[body]!, entries, report),
  };
}
