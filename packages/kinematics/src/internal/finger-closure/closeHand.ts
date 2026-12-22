import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type {
  AutoMovieGripKind,
  IAutoMovieJointPose,
} from "@automovie/interface";

import { closeDigit } from "./closeDigit";
import { fingerHook } from "./fingerHook";
import { fingerWrap } from "./fingerWrap";
import type { IClosingDigit } from "./IClosingDigit";
import type { IClosingHand } from "./IClosingHand";
import type { IClosingObstacle } from "./IClosingObstacle";
import type { IFingerJoining } from "./IFingerJoining";
import type { IHandClosure } from "./IHandClosure";
import { linkPose } from "./linkPose";
import { preparePinch } from "./preparePinch";
import { thumbWrap } from "./thumbWrap";

type Way = readonly (readonly IAutoMovieJointPose[])[];

/**
 * Close a hand on what lies in it, from how the grip opposes its digits.
 *
 * A power grip wraps the four fingers, then the thumb over them. A hook leaves
 * the thumb alone. A lateral grip half bends the fingers and presses the thumb
 * to their side. A precision grip brings the thumb, the index and the middle
 * finger towards the place where their pads meet and leaves the others alone.
 *
 * The thumb closes last, on the thing and on the fingers that already lie there,
 * so no digit ever runs into another.
 *
 * @param thing What the hand holds, null for something with no solid of its own.
 * @param joining How the fingers meet those of another hand. Around hooked fingers the others fold into
 *   the palm with the thumb, which stays out of it where all four are hooked.
 */
export function closeHand(
  hand: IClosingHand,
  grip: AutoMovieGripKind,
  thing: IClosingObstacle | null,
  joining?: IFingerJoining,
): IHandClosure {
  const { digits, palm, knuckle } = hand;
  const thumb: IClosingDigit = digits.get("Thumb")!;
  const lying: IClosingObstacle[] = thing ? [thing, palm] : [palm];
  // The fingers bend side by side, each in its own plane.
  const beneath: readonly IClosingObstacle[] = [...lying];
  const closed: IAutoMovieJointPose[] = [];
  const open: IAutoMovieJointPose[] = [];
  let gap: number = Infinity;
  function close(digit: IClosingDigit, way: Way, opened: readonly IAutoMovieJointPose[], hung?: IClosingObstacle): void {
    const joints: readonly IAutoMovieJointPose[] = closeDigit(digit, way,
      digit === thumb ? lying : hung ? [...beneath, hung] : beneath);
    const cores = digit.place(joints);
    closed.push(...joints);
    open.push(...opened);
    if (thing) for (const [i, core] of cores.entries()) gap = Math.min(gap, thing.distance(...core) - digit.links[i]!.radius);
    lying.push({
      flesh: true,
      meets: () => true,
      distance: (a, b) => cores.reduce((least, [c, d], i) =>
        Math.min(least, Math3.segmentSegmentDistance(a, b, c, d) - digit.links[i]!.radius), Infinity),
    });
  }
  const wrap: Way = thumbWrap(thumb, knuckle);
  if (grip === "precision") {
    const pinch = preparePinch(hand);
    for (const name of ["Index", "Middle"] as const) {
      const digit: IClosingDigit = digits.get(name)!;
      // The middle finger lies beside the index finger, bent like it.
      const met: readonly IAutoMovieJointPose[] = name === "Index" ? pinch.index
        : digit.links.map((link, i) => linkPose(link, pinch.index[i]!.flexion ?? 0));
      const [base, ...rest] = met;
      const back = (flexion: number): readonly IAutoMovieJointPose[] => [{ ...base!, flexion }, ...rest];
      close(digit, [back(digit.links[0]!.flexion.min), met], back(0));
    }
    const opened: readonly IAutoMovieJointPose[] = wrap[1]!;
    close(thumb, [opened, pinch.thumb], opened);
  } else {
    const share: number = grip === "lateral" ? 0.5 : 1;
    const hooks = joining?.hooks;
    for (const [name, digit] of digits) if (name !== "Thumb") {
      const other: number | undefined = hooks?.get(name);
      if (other !== undefined) {
        const { way, hung } = fingerHook(digit, other);
        close(digit, way, way[0]!, hung);
        continue;
      }
      const aside: number = joining?.aside?.get(name) ?? 0;
      const way: Way = fingerWrap(digit, share, aside);
      close(digit, way, grip === "lateral" ? way[1]!
        : digit.links.map((link, i) => linkPose(link, 0, i === 0 ? aside : 0)));
    }
    if (hooks ? hooks.size < digits.size - 1 : grip !== "hook") close(thumb, wrap, wrap[1]!);
  }
  return { closed, open, gap: thing ? gap : null };
}
