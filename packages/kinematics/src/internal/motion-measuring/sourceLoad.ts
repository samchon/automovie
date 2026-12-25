import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedRelation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { frameBodies } from "../solve-order/frameBodies";
import type { IFramePlayer } from "./IFramePlayer";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureSource } from "./IMeasureSource";
import { cutBodies } from "./cutBodies";
import { findRelation } from "./findRelation";
import { instantRange } from "./instantRange";
import { missingRelation } from "./missingRelation";
import { nameStatement } from "./nameStatement";
import { prepareBearingMeasure } from "./prepareBearingMeasure";
import { prepareFramePlayer } from "./prepareFramePlayer";
import { prepareLoads } from "./prepareLoads";
import { sampleSeen } from "./sampleSeen";
import { sourceOpen } from "./sourceOpen";

/**
 * The force of a relation along its normal, which is `+Y` of its first frame, or across it.
 *
 * It is what the contacts have to give for the played movement, so it is read from that movement
 * at the seconds that are asked, and nothing bounds it between two of them.
 */
export function sourceLoad(
  context: IMeasureContext,
  statement: number,
  part: "normal" | "across",
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const relation: IAutoMovieStagedRelation | null = findRelation(
    context,
    statement,
  );
  if (!relation)
    return sourceOpen("N", `relation ${nameStatement(context.staging.statements[statement]!.address)}`);
  const player: IFramePlayer = prepareFramePlayer(context, [relation.a]);
  const measure = prepareBearingMeasure(context);
  return {
    unit: "N",
    cuts: [
      relation.interval.start,
      relation.interval.end,
      ...cutBodies(
        context.motion,
        [relation.a, relation.b].flatMap(frameBodies),
        interval,
      ),
    ],
    ...sampleSeen((second, side) => {
      const absent = missingRelation(relation, second, side);
      if (absent) return absent;
      const load = prepareLoads(context, second, side, measure)(statement);
      if (load === null) return instantRange(0);
      if ("type" in load) return load;
      const placed = player.place([relation.a], second, side);
      if ("type" in placed) return placed;
      const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(placed[0]!.at.rotation),
        load.force,
      );
      return instantRange(part === "normal" ? y : Math.sqrt(x * x + z * z));
    }),
  };
}
