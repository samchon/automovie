import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IJoiningClosure } from "./IJoiningClosure";
import type { IJoiningCore } from "./IJoiningCore";
import type { IJoiningDigit } from "./IJoiningDigit";
import type { IJoiningHand } from "./IJoiningHand";
import type { IJoiningObstacle } from "./IJoiningObstacle";
import type { IJoiningRoom } from "./IJoiningRoom";
import { closeDigit } from "./closeDigit";
import { coreObstacle } from "./coreObstacle";
import { fingerHook } from "./fingerHook";
import { fingerWrap } from "./fingerWrap";
import { linkPose } from "./linkPose";
import { thumbWrap } from "./thumbWrap";

/**
 * Close a hand whose fingers join those of another.
 *
 * Fingers with a place between those of the other hand wrap round that hand, spread
 * to their places. Hooked fingers bend round the finger that hangs in them, and the
 * others fold into the palm. The thumb closes last, on all that already lies there,
 * so that it runs into nothing. Where all four fingers are hooked it stays out.
 *
 * @param palm The other hand without its digits.
 * @param lying Its digits, once they lie still.
 * @param thumbed Whether the thumb closes too.
 */
export function closeJoinedHand(
  hand: IJoiningHand,
  room: IJoiningRoom,
  palm: IJoiningObstacle,
  lying: IJoiningObstacle | undefined,
  thumbed: boolean,
): IJoiningClosure {
  const { digits, knuckle } = hand;
  const { aside, hooks } = room;
  // Fingers in one row already stand clear of each other. Hooked ones meet.
  const theirs: readonly IJoiningObstacle[] = hooks && lying
    ? [palm, lying]
    : [palm];
  const closed: IAutoMovieJointPose[] = [];
  const open: IAutoMovieJointPose[] = [];
  const cores: IJoiningCore[] = [];
  let gap: number = Infinity;
  function close(
    digit: IJoiningDigit,
    way: Way,
    opened: readonly IAutoMovieJointPose[],
    obstacles: readonly IJoiningObstacle[],
  ): void {
    const joints: readonly IAutoMovieJointPose[] = closeDigit(
      digit,
      way,
      obstacles,
    );
    closed.push(...joints);
    open.push(...opened);
    for (const [i, ends] of digit.place(joints).entries()) {
      const { radius } = digit.links[i]!;
      cores.push({ ends, radius });
      for (const { distance } of theirs)
        gap =
        Math.min(gap, distance(...ends) - radius);
    }
  }
  for (const [name, digit] of digits) {
    if (name === "Thumb") continue;
    const other: number | undefined = hooks?.get(name);
    if (other !== undefined) {
      const { way, hung } = fingerHook(digit, other);
      close(digit, way, way[0]!, [...theirs, hand.palm, coreObstacle([hung])]);
      continue;
    }
    const spread: number = aside?.get(name) ?? 0;
    close(
      digit,
      fingerWrap(digit, spread),
      digit.links.map((link, i) => linkPose(link, 0, i === 0 ? spread : 0)),
      [...theirs, hand.palm],
    );
  }
  const thumb: IJoiningDigit = digits.get("Thumb")!;
  if (thumbed && !(hooks && hooks.size === digits.size - 1)) {
    const way: Way = thumbWrap(thumb, knuckle);
    close(thumb, way, way[1]!, [
      palm,
      ...lying ? [lying] : [],
      hand.palm,
      coreObstacle([...cores]),
    ]);
  }
  return { closed, open, gap, cores };
}

type Way = readonly (readonly IAutoMovieJointPose[])[];
