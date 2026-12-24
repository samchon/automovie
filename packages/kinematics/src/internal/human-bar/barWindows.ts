import type {
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";

export function barWindows(
  { row }: IHumanAction,
  { props }: Extract<IHumanAction.Part, { type: "support" }>,
): Result<IWindows, Finding, null> {
  const { interval: { start, end: cut }, action } = row;
  const times = new Map(row.instants.map((i) => [i.name, i.filmSecond]));
  const end = times.get("end");
  const fail = (kind: string, reason: string) => motionFailure(
    "motion.bar",
    kind,
    action,
    "paired grips between the declared floor contacts",
    reason,
    ["props", "contacts"],
  );
  if (
    end === undefined ||
    !(start <= cut &&
    cut <= end &&
    start < end &&
    end - start <= Number.MAX_VALUE)
  )
    return fail("timing", "The action needs a positive duration and a valid played interval.");
  if (props.stances || props.flights?.length || props.selfContacts?.length || props.balance !== "free" ||
      row.overlay !== null || props.contacts.some((c) => (c.load && c.effector.type !== "hand") || c.friction !== undefined ||
        c.strideFor !== undefined || c.lift !== undefined))
    return fail("service", "A separate support, transfer, load or balance constraint needs a coupled fit.");
  const hands = props.contacts.filter((c) => c.effector.type === "hand");
  if (hands.length !== 2 || hands.some((c) => c.kind !== "grip" || c.effector.type !== "hand" ||
      (c.effector.surface !== undefined && c.effector.surface !== "grip")))
    return fail("support", "Both hands must grip through their measured sockets.");
  const begins = (c: Base.ISupportContact<string>) => c.start === undefined
    ? start
    : times.get(c.start);
  const ends = (c: Base.ISupportContact<string>) => c.end === undefined
    ? end
    : times.get(c.end);
  const grip = begins(hands[0]!);
  const release = ends(hands[0]!);
  if (grip === undefined || release === undefined || !(start <= grip &&
    grip < release &&
    release <= end) ||
      begins(hands[1]!) !== grip || ends(hands[1]!) !== release)
    return fail("timing", "The grip windows must coincide on the action clock.");
  const weighted = hands.filter((c) => c.load);
  if (weighted.length) {
    if (weighted.length !== hands.length || weighted.some(({ load }) =>
      (load!.start !== undefined && times.get(load!.start) !== grip) ||
      (load!.end !== undefined && times.get(load!.end) !== release)))
      return fail("service", "A changing or partially specified load needs a transfer law.");
    if (weighted.some(({ load }) => !(load!.share > 0 && load!.share < 1)))
      return fail("range", "Each grip needs a finite, positive fraction below one.");
  }
  const feet = new Set<string>();
  for (const c of props.contacts) {
    if (c.effector.type === "hand") continue;
    if (c.effector.type !== "foot" || c.target || (c.kind &&
      c.kind !== "bear") ||
        (c.effector.point && c.effector.point !== "sole"))
      return fail("service", "Only level sole plants can change support with the grips.");
    const a = begins(c), b = ends(c);
    const role = a === start && b === grip && start < grip
      ? "mount"
      : a === release && b === end && release < end
        ? "landing"
        : undefined;
    const id = role + c.effector.side;
    if (!role || feet.has(id))
      return fail("timing", "Each sole must meet the grip boundary once.");
    feet.add(id);
  }
  if (feet.size !== (start < grip ? 2 : 0) + (release < end ? 2 : 0))
    return fail("support", "Both sole plants are required on each standing span.");
  if (row.entryBase !== (grip === start ? "hanging" : "standing") ||
      (props.ends && props.ends !== (release === end ? "hanging" : "standing")))
    return fail("base", "The entering or declared terminal base disagrees with the supports.");
  return { success: true, value: { start, end, grip, release, hands, times } };
}

interface IWindows {
  readonly hands: readonly Base.ISupportContact<string>[];
  readonly start: number;
  readonly end: number;
  readonly grip: number;
  readonly release: number;
  readonly times: ReadonlyMap<string, number>;
}
