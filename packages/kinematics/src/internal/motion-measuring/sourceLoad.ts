import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedRelation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { frameBodies } from "../solve-order/frameBodies";
import type { IBearing } from "./IBearing";
import type { IFramePlayer } from "./IFramePlayer";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureSource } from "./IMeasureSource";
import { cutBodies } from "./cutBodies";
import { findRelation } from "./findRelation";
import { instantRange } from "./instantRange";
import { missingRelation } from "./missingRelation";
import { nameStatement } from "./nameStatement";
import { prepareBearingMeasure } from "./prepareBearingMeasure";
import { prepareFramePlayer } from "./prepareFramePlayer";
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
  const { address, frames }: IAutoMovieResolvedStatement =
    context.staging.statements[statement]!;
  const [aBodies, bBodies]: readonly [readonly number[], readonly number[]] = [
    frameBodies(frames[0]!).filter((body) => !context.staging.bodies[body]!.fixed),
    frameBodies(frames[1]!).filter((body) => !context.staging.bodies[body]!.fixed),
  ];
  const distance: number = context.staging.staging.tolerance.distance;
  const sides: readonly (readonly [readonly number[], readonly number[], 1 | -1])[] = [
    [bBodies, aBodies, 1],
    [aBodies, bBodies, -1],
  ];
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
      let missing: IMeasureOpen | null = null;
      let force: IAutoMovieVector3 | null = null;
      let zeroLoad: boolean = false;
      for (const [own, other, sign] of sides) {
        if (own.length === 0) continue;
        const found: IBearing | IMeasureOpen = measure.bearing(
          own,
          second,
          side,
          distance,
          true,
        );
        if ("type" in found) {
          missing ??= found;
          continue;
        }
        const contactIndex: number = found.contacts.findIndex(
          ({ relation: rel }) => rel === statement,
        );
        if (contactIndex < 0) {
          if (!other.some((body) => found.bodies.includes(body))) {
            zeroLoad = true;
            break;
          }
          continue;
        }
        if (!found.support.loads)
          return {
            type: "open",
            missing: `contacts that can bear what relation ${nameStatement(address)} holds`,
            halve: false,
          };
        force = AutoMovieGeometryVector3.scale(
          found.support.loads[contactIndex]!.force,
          sign,
        );
        break;
      }
      if (zeroLoad) return instantRange(0);
      if (force === null)
        return missing ?? {
          type: "open",
          missing: `force of relation ${nameStatement(address)}`,
          halve: false,
        };
      const placed = player.place([relation.a], second, side);
      if ("type" in placed) return placed;
      const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(placed[0]!.at.rotation),
        force,
      );
      return instantRange(part === "normal" ? y : Math.sqrt(x * x + z * z));
    }),
  };
}
