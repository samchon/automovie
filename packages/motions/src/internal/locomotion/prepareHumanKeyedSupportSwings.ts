import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";
import type { IPrepareHumanKeyedSupportSwing as ISwing } from "./IPrepareHumanKeyedSupportSwing";

/**
 * The passages of the parts that leave one support and land on another.
 *
 * A foot rides one path from the fitted posture it leaves to the one it lands
 * in, so only its seconds are read here. Another part passes through one
 * cleared place between its two contacts.
 *
 * A gap that holds a stated posture key swings through that key instead: the
 * key states the free part's pose, and a cleared key beside it would drive
 * the part back toward the floor between the two.
 *
 * @param contacts The support's contacts.
 * @param keys The stated posture keys' seconds, increasing.
 * @returns The swings.
 */
export function prepareHumanKeyedSupportSwings(
  contacts: readonly IHumanKeyedSupportContact[],
  keys: readonly number[],
): IAutoMovieResult<ISwing[], IAutoMovieMotionError, null> {
  const warnings: IAutoMovieMotionError[] = [];
  const ordered: readonly IHumanKeyedSupportContact[] = [...contacts].sort(
    (a, b): number => a.start - b.start,
  );
  const previous: Partial<Record<IHumanKeyedSupportContact["window"]["part"], IHumanKeyedSupportContact>> = {};
  const swings: ISwing[] = [];
  for (const contact of ordered) {
    const part: IHumanKeyedSupportContact["window"]["part"] = contact.window.part;
    const before: IHumanKeyedSupportContact | undefined = previous[part];
    if (before === undefined || before.end < contact.end)
      previous[part] = contact;
    if (
      before === undefined ||
      before.end >= contact.start ||
      keys.some((time: number): boolean => before.end < time && time < contact.start)
    )
      continue;
    const side: AutoMovieHumanSide | undefined =
      part === "leftFoot" ? "left" : part === "rightFoot" ? "right" : undefined;
    const start: number = before.end;
    const time: number = start + (contact.start - start) / 2;
    if (side !== undefined) {
      swings.push({ contact, start, time, side });
      continue;
    }
    if (before.frame !== contact.frame) continue;
    const departure: ReturnType<typeof before.at> = before.at(before.end);
    if (!departure.success) return withContactWarnings(departure, { warnings });
    warnings.push(...(departure.warnings ?? []));
    const arrival: ReturnType<typeof contact.at> = contact.at(contact.start);
    if (!arrival.success) return withContactWarnings(arrival, { warnings });
    warnings.push(...(arrival.warnings ?? []));
    const from: IAutoMovieRigidTransform = departure.value;
    const to: IAutoMovieRigidTransform = arrival.value;
    const middle: IAutoMovieVector3 = AutoMovieCoreVector3.prepareLerp(from.position, to.position)(
      0.5,
    );
    swings.push({
      contact,
      start,
      time,
      frame: {
        position: {
          ...middle,
          y: Math.max(from.position.y, to.position.y) + contact.lift,
        },
        rotation: from.rotation,
      },
    });
  }
  return withContactWarnings({ success: true, value: swings }, { warnings });
}
