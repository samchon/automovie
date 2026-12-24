import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingRelation,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFaults } from "./IFaults";
import type { ISampled } from "./ISampled";
import type { ISampledRow } from "./ISampledRow";
import type { IStatementLook } from "./IStatementLook";
import { followRound } from "./followRound";
import { sampleStatement } from "./sampleStatement";
import { searchFaults } from "./searchFaults";
import { sizeRow } from "./sizeRow";
import { weighRows } from "./weighRows";

/**
 * Find whether two frames meet or part with the speed that their relation states.
 *
 * They close in along the normal of the first one just before the relation begins, and part
 * just after it ends. So the first speed is read before that second and the other one behind
 * it. Outside of the staging nothing moves, and there the speed stays open.
 *
 * @param speed The stated speed, metres per second.
 */
export function touchFaults(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  edge: "begin" | "end",
  speed: number,
  second: number,
): IFaults {
  const { schedule: { seconds }, staging } = props;
  const statement = staging.statements[number]!.statement as AutoMovieResolvedNumbers<IAutoMovieStagingRelation>;
  const tolerance: number | undefined = statement[edge]?.speedTolerance;
  const open = (missing: string): IFaults => ({ faults: [], missing });
  if (tolerance === undefined)
    return open("The greatest error of the speed with which two frames meet or part is not stated.");
  if (second === seconds[edge === "begin" ? 0 : 1])
    return open("Outside of the staging nothing moves that could meet or part.");
  const look: IStatementLook = {
    number,
    wanted: null,
    bounds: new Map(),
    rolled: followRound(props, number),
  };
  return searchFaults({
    seconds: [second],
    shortest: 0,
    side: edge === "begin" ? "left" : "right",
    read: (when, side): ISampled | string => {
      const seen: ISampled | string = sampleStatement(props, look, when, side);
      if (typeof seen === "string") return seen;
      const row: ISampledRow | undefined = seen.rows.find(
        ({ part }): boolean => part === "y",
      );
      if (row === undefined)
        return "The frames may lie apart along the normal, so no speed along it is read.";
      if (row.change === null)
        return "How fast the two frames meet or part is not known.";
      const asked: number = edge === "begin" ? -speed : speed;
      return weighRows(when, [
        sizeRow(`${edge}.speed`, "m/s", row.change, [asked, asked], tolerance),
      ]);
    },
    enclose: (): string => "The speed of a touch belongs to one second.",
  });
}
