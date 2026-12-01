import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineBoneNames,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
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
        contacts(record, subject),
        (window: IAutoMovieMotionHumanContactWindow): boolean =>
          bones(window, body).some((bone: string): boolean =>
            owned.bones.includes(bone),
          ),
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
     * The segments it owns at some instant of the span.
     */
    bones: readonly string[];

    /*
     * Whether it owns the root segment, the body's whole support.
     */
    root: boolean;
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
    const bones: string[] = taken.map(
      (event: IAutoMoviePhysicalOwnershipEvent): string => event.bone,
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
      bones,
      root: bones.includes(root),
    };
  }

  /*
   * The parts of a film span where no solved window owns a foot segment of a
   * person (`FEET`): the span less each window's owned span that takes one of
   * them, in order.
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
        !FEET.some((bone: string): boolean => taken.bones.includes(bone))
      )
        continue;
      pieces = subtractHumanAuditInterval(pieces, taken);
    }
    return pieces;
  }

  /*
   * The canonical foot segments, whose unloaded range a solved window
   * supersedes.
   */
  export const FEET: readonly string[] = [
    "leftFoot",
    "rightFoot",
    "leftToes",
    "rightToes",
  ];
}

/*
 * The person's solver contact episodes with the floor and the props: what bears
 * the body; a grip on another person is a grip, not a bearing.
 */
function contacts(
  record: IAutoMovieMotionHumanSimulation,
  subject: string,
): prepareSplitSolvedHumanAuditSpan.IContact[] {
  const out: prepareSplitSolvedHumanAuditSpan.IContact[] = [];
  for (const receipt of record.simulation.cache.contacts)
    for (const [own, other] of [
      [receipt.a, receipt.b],
      [receipt.b, receipt.a],
    ] as const) {
      if (own.body !== subject) continue;
      const part: IAutoMovieMotionHumanContactWindow["part"] | undefined =
        PARTS[AutoMovieEngineBoneIndex[own.bone as AutoMovieHumanoidBone]];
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
 * The segments a contact window's part names: its region's bone, else the bones
 * the part spans.
 */
function bones(
  window: IAutoMovieMotionHumanContactWindow,
  body: IAutoMovieMotionHumanBody,
): readonly string[] {
  if (window.region !== undefined)
    return [body.surfaces.regions[window.region].bone];
  return AutoMovieEngineBoneNames.filter(
    (_: AutoMovieHumanoidBone, index: number): boolean =>
      PARTS[index] === window.part,
  );
}

/*
 * The id prefix of a prop's kinematic body in a solved window
 * (`placeHumanSimulationColliders`).
 */
const PROP: string = "prop:";

/*
 * The contact part each canonical segment bears with, by its bone's index.
 */
const PARTS: readonly (
  | IAutoMovieMotionHumanContactWindow["part"]
  | undefined
)[] = [
  "seat", // hips
  "back", // spine
  "chest", // chest
  undefined, // upperChest
  "head", // neck
  "head", // head
  undefined, // leftEye
  undefined, // rightEye
  undefined, // jaw
  undefined, // leftShoulder
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
  undefined, // rightShoulder
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
  "leftUpperLeg",
  "leftLowerLeg",
  "leftFoot",
  "leftFoot", // leftToes
  "rightUpperLeg",
  "rightLowerLeg",
  "rightFoot",
  "rightFoot", // rightToes
];
