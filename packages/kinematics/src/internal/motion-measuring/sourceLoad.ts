import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedRelation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { frameBodies } from "../solve-order/frameBodies";
import { holdsAt } from "../staged-motion/holdsAt";
import type { IBearing } from "./IBearing";
import type { IFramePlayer } from "./IFramePlayer";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import { cutBodies } from "./cutBodies";
import { findRelation } from "./findRelation";
import { hasStandingLoads } from "./hasStandingLoads";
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
 *
 * @param measure Reads what the contacts bear.
 */
export function sourceLoad(
  context: IMeasureContext,
  statement: number,
  part: "normal" | "across",
  interval: IAutoMovieMotionInterval,
  measure: ReturnType<typeof prepareBearingMeasure> = prepareBearingMeasure(
    context,
  ),
): IMeasureSource {
  const resolved: IAutoMovieResolvedStatement | undefined = context.staging.statements[statement];
  if (resolved?.statement.type !== "relation" || resolved.frames.length < 2)
    return sourceOpen("N", `staging relation ${resolved ? nameStatement(resolved.address) : statement}`);
  const relation: IAutoMovieStagedRelation | null = findRelation(
    context,
    statement,
  );
  if (!relation)
    return sourceOpen("N", `relation ${nameStatement(resolved.address)}`);
  const normal = [relation.a];
  const player: IFramePlayer = prepareFramePlayer(context, normal);
  const { address, frames } = resolved;
  const [aBodies, bBodies]: readonly [readonly number[], readonly number[]] = [
    frameBodies(frames[0]!).filter(
      (body) => !context.staging.bodies[body]!.fixed,
    ),
    frameBodies(frames[1]!).filter(
      (body) => !context.staging.bodies[body]!.fixed,
    ),
  ];
  const distance: number = context.staging.staging.tolerance.distance;
  const sides: readonly (readonly [readonly number[], readonly number[], 1 | -1])[] = [
    [bBodies, aBodies, 1],
    [aBodies, bBodies, -1],
  ];
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IMeasureRange | IMeasureOpen => {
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
      if (!found.loads)
        return {
          type: "open",
          missing: `contacts that can bear what relation ${nameStatement(address)} holds`,
          halve: false,
        };
      force = AutoMovieGeometryVector3.scale(
        found.loads[contactIndex]!.force,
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
    const placed = player.place(normal, second, side);
    if ("type" in placed) return placed;
    const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse(placed[0]!.at.rotation),
      force,
    );
    return instantRange(part === "normal" ? y : Math.sqrt(x * x + z * z));
  };
  const active: IAutoMovieMotionInterval = {
    start: Math.max(relation.interval.start, interval.start),
    end: Math.min(relation.interval.end, interval.end),
  };
  const fixed: IMeasureRange | IMeasureOpen | null = hasStandingLoads(
    context,
    active,
  )
    ? read(active.start, "right")
    : null;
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
    ...sampleSeen(fixed === null ? read : (second, side) =>
      holdsAt(active, second, side) ? { ...fixed } : read(second, side),
    ),
  };
}
