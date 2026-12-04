import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieAffordanceKind,
  IAutoMovieAffordance,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanOperateDrive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropDrive,
  IAutoMovieMotionTarget,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { HumanPerformanceObject } from "../../perform/internal/HumanPerformanceObject";

/*
 * The part an operation moves on a prop that articulates, and the drive the
 * operation publishes for it: the hand and the part follow one function of the
 * stroke's progress, the prop posed at the articulation's travel there.
 *
 * The operated contact is the prop's articulation itself (a trigger, a button,
 * a knob) or a contact that rides one of the mechanism's kinds, however far up
 * its chain (a door's lever on its latch on its hinge, a drawer's pull on its
 * slider, `IAutoMovieAffordance.rides`). The stroke moves that articulation
 * from where the performance has it at the operation's start by the mechanism's
 * amount, converting a prior writer's coordinate of that degree through the
 * engine's articulation map, in the articulation's own unit and sign: degrees
 * for a hinge's swing or a knob's turn, metres for a slider's or a button's
 * travel. The hand's goal at a progress is the contact of the prop posed at
 * that travel, so the hand cannot drift from the part; the drive writes the
 * same travel at the same progress.
 */
export namespace operateDrive {
  /* The rigid contact frame used by both a moving drive and a fixed garment. */
  export function place(
    frame: IAutoMovieRigidTransform,
    affordance: IAutoMovieAffordance,
  ): IAutoMovieMotionHumanOperateDrive.IPlace {
    return surface(contactFrame(frame, affordance));
  }

  /** The operated surface and its full contact frame on the same stroke. */
  export interface IPart extends IAutoMovieMotionHumanOperateDrive.IPart {
    frame(ratio: number, t?: number): IAutoMovieRigidTransform;
  }

  /*
   * The placement and starting state of the operated prop.
   */
  export type IContext = Pick<
    IAutoMovieMotionHumanActionContext,
    "prop" | "offset"
  >;

  /*
   * The stroke instants and progress that the published drive reads.
   */
  export type IClock = Pick<
    IAutoMovieMotionClock,
    "time" | "end" | "ratio"
  >;

  /** A contact's full world transform, including the frame's tangent turn. */
  function contactFrame(
    frame: IAutoMovieRigidTransform,
    affordance: IAutoMovieAffordance,
  ): IAutoMovieRigidTransform {
    return {
      position: AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(
          frame.rotation,
          affordance.frame.translation,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        frame.rotation,
        affordance.frame.rotation,
      ),
    };
  }

  /** The reduced surface read used by the operate laws. */
  function surface(
    frame: IAutoMovieRigidTransform,
  ): IAutoMovieMotionHumanOperateDrive.IPlace {
    return {
      point: frame.position,
      normal: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
    };
  }

  /*
   * The articulation kinds each mechanism moves: a hinge's leaf, a knob's turn
   * (a crank and a wheel turn alike), a slider's travel, a button's press (a
   * trigger's pull and a pedal's press alike).
   */
  export const KINDS: Readonly<
    Record<
      Exclude<IAutoMovieMotionHumanOperate.IMechanism["kind"], "insert">,
      readonly AutoMovieAffordanceKind[]
    >
  > = {
    hinge: ["hinge"],
    knob: ["knob", "crank", "wheel"],
    slider: ["slider"],
    button: ["button", "trigger", "pedal"],
  };

  /*
   * A mechanism's signed amount in its articulation's unit: a button's press
   * and a slider's travel in metres (a button's 0.005 when absent, as `operate`
   * presses it), a knob's turn and a hinge's swing in degrees.
   * Parameter mechanism: The mechanism, not an insertion.
   * Returns: The amount.
   */
  export function amount(
    mechanism: IAutoMovieMotionHumanOperateDrive.IAmountMechanism,
  ): number {
    switch (mechanism.kind) {
      case "button":
        return mechanism.travel ?? 0.005;
      case "knob":
        return mechanism.turn;
      case "slider":
        return mechanism.travel;
      case "hinge":
        return mechanism.swing;
    }
  }

  /*
   * The operated part, when the target is a contact of a prop that articulates
   * and rides or is an articulation.
   * Parameter context: The operation's context.
   * Parameter at: The operated contact.
   * Parameter amount: The mechanism's signed amount in the articulation's unit.
   * Parameter kind: The mechanism's kind, whose articulation kinds (`KINDS`) are
   * looked for up the chain the contact rides.
   * Returns: The part, or undefined for a rigid prop or a target that is not,
   * and rides no, articulation of the mechanism's kinds.
   */
  export function preparePart(
    context: IContext,
    at: IAutoMovieMotionTarget,
    amount: number,
    kind: Exclude<IAutoMovieMotionHumanOperate.IMechanism["kind"], "insert">,
  ): IPart | undefined {
    if (at.kind !== "prop") return undefined;
    const subject: string = at.subject;
    const held: IAutoMovieMotionHumanPropReader = context.prop(subject);
    if (held.prop.articulate === undefined) return undefined;
    const articulate: NonNullable<
      IAutoMovieMotionHumanPropReader["prop"]["articulate"]
    > = held.prop.articulate;
    const sites: readonly IAutoMovieAffordance[] = held.prop.affordances ?? [];
    const contactSite: ReturnType<
      typeof HumanPerformanceObject.prepareAffordance
    > = HumanPerformanceObject.prepareAffordance(held.prop, at.point);
    const contact: IAutoMovieAffordance | undefined = contactSite.rest;
    if (contact === undefined) return undefined;
    const contactId: string = contact.id;
    // The articulation the mechanism moves: the contact itself or the first
    // one of the mechanism's kinds up the chain it rides, so a door's lever
    // on its latch on its hinge swings the hinge and turns the latch.
    const kinds: readonly AutoMovieAffordanceKind[] = KINDS[kind];
    function named(id: string): IAutoMovieAffordance | undefined {
      return [...sites].reverse().find(
        (a: IAutoMovieAffordance): boolean => a.id === id,
      );
    }
    let link: IAutoMovieAffordance | undefined = contact;
    let operated: IAutoMovieAffordance | undefined;
    const seen: string[] = [];
    const dependencies: string[] = [];
    while (link !== undefined && !seen.includes(link.id)) {
      if (!seen.includes(link.id)) seen.push(link.id);
      const leader: string | null =
        AutoMovieEngineAffordanceArticulation.leader(sites, link.id);
      if (leader !== null && !dependencies.includes(leader))
        dependencies.push(leader);
      if (operated === undefined && kinds.includes(link.kind)) operated = link;
      link = link.rides === undefined ? undefined : named(link.rides);
    }
    if (operated === undefined) return undefined;
    const articulation: string = operated.id;
    const before: Readonly<Record<string, number>> =
      held.state?.(context.offset) ?? {};
    const initial: number | null = AutoMovieEngineAffordanceArticulation.travel(
      sites,
      before,
      articulation,
    );
    if (initial === null)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "kind",
        value: articulation,
        reason: `the current state of "${at.subject}" does not determine a valid travel of "${articulation}"`,
        fix: "give one valid input per coupled degree of freedom in the prop's current state",
      });
    const base: number = initial;
    const degree: string =
      AutoMovieEngineAffordanceArticulation.leader(sites, articulation) ??
      articulation;
    const moving: readonly string[] = dependencies.filter(
      (id: string): boolean => id !== degree,
    );

    // A prior writer may name a reversible follower. Resolve its ownership
    // once, retain unrelated opening inputs for legacy full-posing props, and
    // borrow only the current inputs capable of moving this contact.
    function leading(id: string): string {
      return AutoMovieEngineAffordanceArticulation.leader(sites, id) ?? id;
    }
    const narrow: typeof held.prop.articulateSite =
      AutoMovieMotionHumanObject.articulateSite(held.prop);
    const unrelated: Record<string, number> = {};
    for (const [id, travel] of Object.entries(before)) {
      const leader: string = leading(id);
      if (leader !== degree && !moving.includes(leader)) unrelated[id] = travel;
    }
    // The ids of a state that follow a degree this stroke moves: the declared
    // contacts and the moving degrees themselves, judged once.
    const followers: string[] = [];
    for (const id of [...sites.map((a: IAutoMovieAffordance): string => a.id), ...moving])
      if (moving.includes(leading(id))) followers.push(id);
    function prepareSite(
      id: string,
      site: ReturnType<typeof HumanPerformanceObject.prepareAffordance>,
    ): (state: Readonly<Record<string, number>>) => IAutoMovieAffordance {
      return (state: Readonly<Record<string, number>>): IAutoMovieAffordance => {
        const found: IAutoMovieAffordance | undefined =
          narrow?.(id, state) ??
          site.posed(articulate({ ...unrelated, ...state }).affordances);
        if (found === undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "affordance",
            axis: "at",
            value: id,
            reason: `the posed ${subject} does not expose its declared contact`,
            fix: "keep this contact in the prop's articulation reader",
          });
        return found;
      };
    }
    const contactAt: ReturnType<typeof prepareSite> = prepareSite(
      contactId,
      contactSite,
    );
    const frame: IAutoMovieRigidTransform = held.frame(context.offset);

    // A hinge's own line, read off the prop posed where the stroke starts.
    const line: IAutoMovieMotionHumanOperateDrive.ILine | undefined = (():
      | IAutoMovieMotionHumanOperateDrive.ILine
      | undefined => {
      if (operated.kind !== "hinge") return undefined;
      const hingeAt: ReturnType<typeof prepareSite> =
        articulation === contactId
          ? contactAt
          : prepareSite(
              articulation,
              HumanPerformanceObject.prepareAffordance(held.prop, articulation),
            );
      const pin: IAutoMovieAffordance = hingeAt(before);
      const placed: IAutoMovieMotionHumanOperateDrive.IPlace = place(
        frame,
        pin,
      );
      return { point: placed.point, axis: placed.normal };
    })();

    function read(ratio: number, t?: number): IAutoMovieRigidTransform {
      const shown: IAutoMovieRigidTransform =
        t === undefined ? frame : held.frame(t);
      const state: Record<string, number> = {
        [articulation]: base + amount * ratio,
      };
      if (followers.length !== 0) {
        const source: Readonly<Record<string, number>> =
          t === undefined || t === context.offset
            ? before
            : (held.state?.(t) ?? before);
        for (const id of followers) {
          const travel: number | undefined = source[id];
          if (travel !== undefined) state[id] = travel;
        }
      }
      return contactFrame(shown, contactAt(state));
    }
    return {
      prop: at.subject,
      contact: contactId,
      articulation,
      base,
      amount,
      ...(line === undefined ? {} : { line }),
      frame: read,
      place: (ratio, t) => surface(read(ratio, t)),
    };
  }

  /*
   * A hinged leaf's line: the vertical through the point the mechanism names (a
   * door's), or else the operated prop's own hinge articulation (`IPart.line`),
   * however it lies: a gun cock's cross pin.
   * Parameter context: The operation's context.
   * Parameter mechanism: The hinge mechanism.
   * Parameter part: The operated part, when the prop articulates.
   * Returns: The line.
   * When the mechanism names no point and the handle
   * rides no hinge articulation.
   */
  export function hinge(
    context: IAutoMovieMotionHumanActionContext,
    mechanism: IAutoMovieMotionHumanOperateDrive.IHingeMechanism,
    part: IAutoMovieMotionHumanOperateDrive.IPart | undefined,
  ): IAutoMovieMotionHumanOperateDrive.IHinge {
    if (mechanism.hinge !== undefined)
      return {
        point: context.prepareAim(mechanism.hinge)(context.offset).point,
      };
    if (part?.line !== undefined) return part.line;
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "kind",
      value: "hinge",
      reason:
        "a hinged leaf names no hinge point and its handle rides no hinge articulation of a prop",
      fix: "give the hinge line's point, or operate a handle that rides a prop's hinge",
    });
  }

  /*
   * A point's distance from a hinge line, metres: the handle's radius about it,
   * the horizontal distance for a vertical line given by a point.
   * Parameter line: The line.
   * Parameter point: The point.
   * Returns: The radius.
   */
  export function radius(
    line: IAutoMovieMotionHumanOperateDrive.IHinge,
    point: IAutoMovieVector3,
  ): number {
    return line.axis === undefined
      ? AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(
            { ...point, y: 0 },
            { ...line.point, y: 0 },
          ),
        )
      : AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(point, foot(line, point)),
        );
  }

  /*
   * The foot of a point on a hinge line: the line's point level with it for the
   * vertical line of a line given without an axis (a door's, the point's own
   * height kept exactly), its projection on the line otherwise.
   * Parameter line: The line.
   * Parameter point: The point.
   * Returns: The foot, world metres.
   */
  export function foot(
    line: IAutoMovieMotionHumanOperateDrive.IHinge,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    if (line.axis === undefined) return { ...line.point, y: point.y };
    return AutoMovieEngineVector3.add(
      line.point,
      AutoMovieEngineVector3.scale(
        line.axis,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(point, line.point),
          line.axis,
        ),
      ),
    );
  }

  /*
   * The drive an operation publishes for its part: the travel at the stroke's
   * minimum-jerk progress from `strokeStart` to `strokeEnd`, the progress the
   * hand's path is read at.
   * Parameter part: The part.
   * Parameter clock: The operation's clock.
   * Returns: The drive.
   */
  export function drive(
    part: IAutoMovieMotionHumanOperateDrive.IPart,
    clock: IClock,
  ): IAutoMovieMotionPropDrive {
    const ratio: (t: number) => number = clock.ratio(
      "strokeStart",
      "strokeEnd",
    );
    return {
      prop: part.prop,
      articulation: part.articulation,
      start: clock.time("strokeStart") / clock.end,
      end: clock.time("strokeEnd") / clock.end,
      travel: (t: number): number => part.base + part.amount * ratio(t),
    };
  }
}
