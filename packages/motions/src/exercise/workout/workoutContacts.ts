import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import type { workoutSpans } from "./workoutSpans";

/*
 * Build the windows.
 * Parameter props: What the windows are built from.
 * Returns: The contact windows.
 */
export function workoutContacts(
  props: workoutContacts.IProps,
): IAutoMovieMotionHumanContactWindow[] {
  const duration: number = props.clock.end;
  function ends(place: number): number {
    return place + 1 < props.starts.length
      ? props.starts[place + 1]!
      : duration;
  }
  const contacts: IAutoMovieMotionHumanContactWindow[] = [];
  for (const support of props.kind.supports) {
    const on: IAutoMovieMotionHumanContactWindow["support"] =
      support.prop === true && props.prop !== undefined
        ? { kind: "prop", subject: props.prop }
        : { kind: "ground" };
    function window(
      part: IAutoMovieMotionHumanContactWindow["part"],
      a: number,
      b: number,
    ): void {
      const open: IAutoMovieMotionHumanContactWindow | undefined =
        contacts.find(
          (c: IAutoMovieMotionHumanContactWindow): boolean =>
            c.part === part &&
            c.kind === support.kind &&
            Math.abs(c.end - a) < 1e-12,
        );
      if (open !== undefined) open.end = b;
      else
        contacts.push({
          part,
          kind: support.kind,
          start: a,
          end: b,
          support: on,
        });
    }
    if (support.at === undefined) {
      window(support.part, props.from, props.to);
      continue;
    }
    for (const s of props.between) {
      if (!(support.at.includes(s.was) && support.at.includes(s.is))) continue;
      const a: number = Math.max(props.from, props.starts[s.place]! / duration);
      const b: number = Math.min(props.to, ends(s.place) / duration);
      if (b > a) window(s.other ? mirror(support.part) : support.part, a, b);
    }
  }
  if (props.recovers)
    for (const part of ["leftFoot", "rightFoot"] as const)
      contacts.push({
        part,
        kind: "plant",
        start: props.clock.time("relax") / duration,
        end: 1,
        support: { kind: "ground" },
      });
  return contacts;
}

/*
 * A workout's support windows: each support its kind bears, over the work or
 * over the spans whose two postures name it, on the other side's part in a
 * repetition done on that side, adjacent spans joined, and both feet planted
 * from the settle of a rise back to a recovered stance (`workout`).
 */
export namespace workoutContacts {
  /*
   * What the windows are built from.
   */
  export interface IProps {
    /*
     * The exercise.
     */
    kind: Pick<IAutoMovieMotionHumanWorkoutKind, "supports">;

    /*
     * The prop subject the kind's prop supports bear on, when one is named.
     */
    prop: string | undefined;

    /*
     * Each span's start, seconds, by its place among the spans.
     */
    starts: readonly number[];

    /*
     * Each repetition span's events and side.
     */
    between: readonly workoutSpans.IBetween[];

    /*
     * The action's clock.
     */
    clock: IAutoMovieMotionClock;

    /*
     * The work's first share.
     */
    from: number;

    /*
     * The work's last share.
     */
    to: number;

    /*
     * Whether the body rises back to a recovered two-foot stance.
     */
    recovers: boolean;
  }
}

/*
 * A contact part's mirror across the body's midline.
 */
function mirror(
  part: IAutoMovieMotionHumanContactWindow["part"],
): IAutoMovieMotionHumanContactWindow["part"] {
  switch (part) {
    case "leftFoot":
      return "rightFoot";
    case "rightFoot":
      return "leftFoot";
    case "leftHand":
      return "rightHand";
    case "rightHand":
      return "leftHand";
    case "leftUpperArm":
      return "rightUpperArm";
    case "rightUpperArm":
      return "leftUpperArm";
    case "leftLowerArm":
      return "rightLowerArm";
    case "rightLowerArm":
      return "leftLowerArm";
    case "leftUpperLeg":
      return "rightUpperLeg";
    case "rightUpperLeg":
      return "leftUpperLeg";
    case "leftLowerLeg":
      return "rightLowerLeg";
    case "rightLowerLeg":
      return "leftLowerLeg";
    case "seat":
    case "back":
    case "head":
    case "chest":
      return part;
  }
}
