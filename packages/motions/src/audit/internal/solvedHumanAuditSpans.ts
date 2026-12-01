import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanSimulation,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import { prepareSplitSolvedHumanAuditSpan } from "./splitSolvedHumanAuditSpan";
import { subtractHumanAuditInterval } from "./subtractHumanAuditInterval";

/*
 * A person's placed actions as the audit reads them where windows of the
 * performance were solved (`AutoMovieMotionHumanPerformance.simulate`): inside a window, the
 * parts the solver owns are judged by the solver's contacts, not by the plants
 * their action declared.
 *
 * A declared plant says where a kinematic law holds a part; once the solver
 * owns the part, the law no longer moves it, so the plant describes nothing the
 * film shows. Each action overlapping the span where the solver owns some of
 * the person's segments is read in three pieces: before and after the span as
 * declared, and inside it with the owned parts' declared windows removed and
 * the solver's contact episodes of the person (`IAutoMovieContactReceipt`) with
 * the floor and the props added as bearing windows (`bear`). A bearing window
 * holds a foot at its loaded range and lets the floor be read under it, but
 * asserts no plant: the solver's Coulomb friction decides whether a contact
 * slides. Where the solver owns the root, the inside piece takes no balance
 * judgement (`physical: false`): the solver's dynamics are the body's balance.
 * Every check that reads only the displayed bones (floor, tangle, range,
 * continuity, partner) reads the pieces as before.
 * Parameter spans: The person's placed actions, film seconds.
 * Parameter subject: The person.
 * Parameter body: The person's body, for its regions.
 * Parameter simulations: The performance's solved windows.
 * Returns: The actions as the audit reads them.
 */
export function solvedHumanAuditSpans(
  spans: readonly IAutoMovieMotionHumanAuditMotion.ISpan[],
  subject: string,
  body: IAutoMovieMotionHumanBody,
  simulations: readonly IAutoMovieMotionHumanSimulation[],
): IAutoMovieMotionHumanAuditMotion.ISpan[] {
  let read: IAutoMovieMotionHumanAuditMotion.ISpan[] = [...spans];
  for (const record of simulations) {
    const owned: solvedHumanAuditSpans.IOwned | null =
      solvedHumanAuditSpans.owned(record, subject);
    if (owned === null) continue;
    const split: (
      span: IAutoMovieMotionHumanAuditMotion.ISpan,
    ) => IAutoMovieMotionHumanAuditMotion.ISpan[] =
      prepareSplitSolvedHumanAuditSpan(
        owned,
        contacts(record, subject, owned.segments),
        (window: IAutoMovieMotionHumanContactWindow): boolean =>
          owns(owned.segments, window, body),
      );
    read = read.flatMap(split);
  }
  return read;
}

/*
 * Companion types and readers of solvedHumanAuditSpans.
 */
export namespace solvedHumanAuditSpans {
  /*
   * Where and what of a person a solved window owns.
   */
  export interface IOwned {
    /*
     * First film second the solver owns a segment of the person.
     */
    start: number;

    /*
     * Where it ends, the window's end when it never hands back.
     */
    end: number;

    /*
     * The person's declared segments.
     */
    segments: readonly ISegment[];

    /*
     * Whether it owns the root segment, the body's whole support.
     */
    root: boolean;
  }

  /*
   * A segment a person's solved body declares.
   */
  export interface ISegment {
    /*
     * Its bone.
     */
    bone: string;

    /*
     * The contact part it bears with; none for a segment that bears with none.
     */
    part: IAutoMovieMotionHumanContactWindow["part"] | undefined;

    /*
     * Whether the window owns it at some instant of the span.
     */
    taken: boolean;
  }

  /*
   * What of a person one solved window owns, from its ownership record.
   * Parameter record: The solved window.
   * Parameter subject: The person.
   * Returns: The owned span and segments; null when the window owns none of the
   * person.
   */
  export function owned(
    record: IAutoMovieMotionHumanSimulation,
    subject: string,
  ): IOwned | null {
    const input: IAutoMoviePhysicalSimulationInput.IInput =
      record.simulation.input;
    const solved: IAutoMoviePhysicalSimulationInput.IBody | undefined =
      input.bodies.find(
        (candidate: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
          candidate.id === subject,
      );
    if (solved === undefined) return null;
    const events: readonly IAutoMoviePhysicalOwnershipEvent[] =
      record.simulation.cache.ownership.filter(
        (event: IAutoMoviePhysicalOwnershipEvent): boolean =>
          event.body === subject,
      );
    const taken: IAutoMoviePhysicalOwnershipEvent[] = events.filter(
      (event: IAutoMoviePhysicalOwnershipEvent): boolean =>
        event.kind !== "authored",
    );
    if (taken.length === 0) return null;
    const first: number = Math.min(
      ...taken.map(
        (event: IAutoMoviePhysicalOwnershipEvent): number => event.seconds,
      ),
    );
    const last: number = Math.max(
      ...taken.map(
        (event: IAutoMoviePhysicalOwnershipEvent): number => event.seconds,
      ),
    );
    const back: IAutoMoviePhysicalOwnershipEvent[] = events.filter(
      (event: IAutoMoviePhysicalOwnershipEvent): boolean =>
        event.kind === "authored" && event.seconds > last,
    );
    const root: string = solved.profile.segments.find(
      (segment: IAutoMoviePhysicalSegment): boolean =>
        !solved.profile.joints.some(
          (joint: IAutoMoviePhysicalJoint): boolean =>
            joint.child === segment.bone,
        ),
    )!.bone;
    const segments: ISegment[] = solved.profile.segments.map(
      ({ bone }: IAutoMoviePhysicalSegment): ISegment => ({
        bone,
        part: partOf(bone),
        taken: taken.some(
          (event: IAutoMoviePhysicalOwnershipEvent): boolean =>
            event.bone === bone,
        ),
      }),
    );
    return {
      start: record.window.from + first,
      end:
        record.window.from +
        (back.length === 0
          ? input.duration
          : Math.min(
              ...back.map(
                (event: IAutoMoviePhysicalOwnershipEvent): number =>
                  event.seconds,
              ),
            )),
      segments,
      root: segments.some(
        (segment: ISegment): boolean => segment.taken && segment.bone === root,
      ),
    };
  }

  /*
   * The parts of a film span where no solved window owns a foot segment of a
   * person, whose unloaded range the window supersedes: the span less each
   * window's owned span that takes one of them, in order.
   * Parameter simulations: The performance's solved windows.
   * Parameter subject: The person.
   * Parameter start: First film second of the span.
   * Parameter end: Where the span ends, film seconds.
   * Returns: The unsolved parts.
   */
  export function unsolved(
    simulations: readonly IAutoMovieMotionHumanSimulation[],
    subject: string,
    start: number,
    end: number,
  ): subtractHumanAuditInterval.IInterval[] {
    let pieces: subtractHumanAuditInterval.IInterval[] = [{ start, end }];
    for (const record of simulations) {
      const taken: IOwned | null = owned(record, subject);
      if (
        taken === null ||
        !taken.segments.some(
          (segment: ISegment): boolean =>
            segment.taken &&
            (segment.part === "leftFoot" || segment.part === "rightFoot"),
        )
      )
        continue;
      pieces = subtractHumanAuditInterval(pieces, taken);
    }
    return pieces;
  }
}

/*
 * The person's solver contact episodes with the floor and the props: what bears
 * the body; a grip on another person is a grip, not a bearing.
 */
function contacts(
  record: IAutoMovieMotionHumanSimulation,
  subject: string,
  segments: readonly solvedHumanAuditSpans.ISegment[],
): prepareSplitSolvedHumanAuditSpan.IContact[] {
  const out: prepareSplitSolvedHumanAuditSpan.IContact[] = [];
  for (const receipt of record.simulation.cache.contacts)
    for (const [own, other] of [
      [receipt.a, receipt.b],
      [receipt.b, receipt.a],
    ] as const) {
      if (own.body !== subject) continue;
      const part: IAutoMovieMotionHumanContactWindow["part"] | undefined =
        segments.find(
          (segment: solvedHumanAuditSpans.ISegment): boolean =>
            segment.bone === own.bone,
        )?.part;
      const support: IAutoMovieMotionHumanContactWindow.ISupport | null =
        other.body === "floor"
          ? { kind: "ground" }
          : other.body.startsWith(PROP)
            ? { kind: "prop", subject: other.body.slice(PROP.length) }
            : null;
      if (part === undefined || support === null) continue;
      out.push({
        part,
        support,
        start: record.window.from + receipt.seconds,
        end: record.window.from + receipt.endSeconds,
      });
    }
  return out;
}

/*
 * Whether a solved window owns a segment a contact window's part names: its
 * region's bone, else the bones the part spans.
 */
function owns(
  segments: readonly solvedHumanAuditSpans.ISegment[],
  window: IAutoMovieMotionHumanContactWindow,
  body: IAutoMovieMotionHumanBody,
): boolean {
  const bone: string | undefined =
    window.region === undefined
      ? undefined
      : body.surfaces.regions[window.region].bone;
  return segments.some(
    (segment: solvedHumanAuditSpans.ISegment): boolean =>
      segment.taken &&
      (bone === undefined
        ? segment.part === window.part
        : segment.bone === bone),
  );
}

/*
 * The id prefix of a prop's kinematic body in a solved window
 * (`placeHumanSimulationColliders`).
 */
const PROP: string = "prop:";

/*
 * The contact part a canonical segment bears with; none for any other.
 */
function partOf(
  bone: string,
): IAutoMovieMotionHumanContactWindow["part"] | undefined {
  switch (bone) {
    case "hips":
      return "seat";
    case "spine":
      return "back";
    case "neck":
    case "head":
      return "head";
    case "leftToes":
      return "leftFoot";
    case "rightToes":
      return "rightFoot";
    case "chest":
    case "leftUpperArm":
    case "rightUpperArm":
    case "leftLowerArm":
    case "rightLowerArm":
    case "leftHand":
    case "rightHand":
    case "leftUpperLeg":
    case "rightUpperLeg":
    case "leftLowerLeg":
    case "rightLowerLeg":
    case "leftFoot":
    case "rightFoot":
      return bone;
    default:
      return undefined;
  }
}
