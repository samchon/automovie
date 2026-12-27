import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import type { IMovement } from "../leg-solving/IMovement";
import type { IOpenedLeg } from "../leg-solving/IOpenedLeg";
import type { IRest } from "../leg-solving/IRest";
import type { ITimed } from "../leg-solving/ITimed";
import { addressKey } from "../staging-reading/addressKey";
import { holdRest } from "./holdRest";

/**
 * Let every contact that stood before a leg rest where it has rested, and keep the turn that its sites
 * have taken.
 *
 * One that sets in later is chosen anew when one of its bodies begins in the leg, because that body
 * may come there another way.
 */
export function keepRests(
  timed: ITimed,
  { bodies, finished }: Pick<IOpenedLeg, "bodies"> & { readonly finished: Pick<IMovement, "rests"> | null },
): ITimed {
  const rests: IMovement["rests"] = finished?.rests;
  if (rests === undefined || rests.size === 0) return timed;
  const { staging, schedule } = timed;
  const second: number = schedule.seconds[timed.begin]!;
  return {
    ...timed,
    staging: {
      ...staging,
      statements: staging.statements.map((one) => {
        const rest: IRest | undefined = rests.get(addressKey(one.address));
        if (rest === undefined) return one;
        const stands: boolean = schedule.seconds[one.from]! < second || !one.frames.slice(0, 2).flatMap(bodiesOfFrame).some((
          body,
        ) => bodies.has(body));
        if (!stands) return one;
        const turned: IAutoMovieResolvedStatement = keepTurns(one, rest);
        return rest.values === null ? turned : holdRest(turned, rest.values);
      }),
    },
  };
}

function keepTurns(
  resolved: IAutoMovieResolvedStatement,
  { turned }: IRest,
): IAutoMovieResolvedStatement {
  if (turned[0] === null && turned[1] === null) return resolved;
  return {
    ...resolved,
    frames: resolved.frames.map((frame, side) => {
      const transform = turned[side] ?? null;
      return transform === null || frame.type === "derived"
        ? frame
        : { ...frame, transform };
    }),
  };
}
