import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { AutoMovieMotionHumanAuditMotion } from "./AutoMovieMotionHumanAuditMotion";
import { prepareReadHumanFoot } from "../../posture/internal/prepareReadHumanFoot";
import { prepareHumanSupportPatchPoint } from "../../posture/internal/prepareHumanSupportPatchPoint";

/*
 * Whether a body standing on both feet alone keeps its balance: the margin of
 * stability of Hof, Gazendam and Sinke (2005) at every instant where both feet
 * are declared planted on the ground and nothing else bears the body.
 *
 * The extrapolated centre of mass is the engine's whole-body centre plus its
 * velocity over the eigenfrequency of an inverted pendulum 1.34 hip heights
 * long (Hof et al.'s length). The velocity is a central difference: over the
 * grid's two neighbouring instants when a whole motion is measured, so the
 * reading resolves no pose the audit's other checks have not, and over `2 *
 * STEP` when one instant is asked for alone. The margin is its distance inside
 * the base of support, the convex hull of the outlines of both feet where they
 * bear on the floor (`readHumanFoot`, Winter's definition). A person whose
 * extrapolated centre leaves that hull must step or fall, so a motion that
 * keeps both feet planted while it lies outside shows a body no one could hold.
 * While a part other than a foot bears on the ground (a `bear` window, a knee
 * or a shin, or the `plant` of a palm laid on the floor), the base is the
 * planted feet's outlines and those parts' contact points
 * (`humanSupportPatchPoint`), and the instant is read when
 * every open window bears on the ground through the hold. An instant where a
 * hand grips, a seat or a back bears, or a foot is not planted is not read: the
 * feet are not the only support there. Nor is an instant within the pendulum's
 * own time constant (the square root of its length over gravity, about a third
 * of a second) of a foot leaving the ground or of another support taking the
 * body (the seat a person lowers onto): that body is taking the step Hof et
 * al.'s condition demands, and in steady walking the extrapolated centre does
 * lie ahead of the leading foot through the double support (Hof 2008, Hum Mov
 * Sci 27:112). An instant is read only inside an action whose balance is its
 * content (`HumanPhysics.judged`: a staged physical outcome, or physics its
 * caller asked for); a posed action on planted feet computes no balance and is
 * not judged by it.
 */
export namespace AutoMovieMotionHumanAuditBalance {
  /*
   * Half the span of the velocity's central difference when one instant is read
   * alone, seconds.
   */
  export const STEP: number = 1 / 240;

  /*
   * How far the extrapolated centre of mass leaves the feet's hull over the
   * instants where both feet alone bear the body.
   * Parameter motion: The motion.
   * Parameter subject: The person.
   * Parameter body: Their body.
   * Parameter rate: Grid samples per second.
   * Returns: Metres outside the hull (zero when it never leaves, or when no
   * instant is read), with `both feet` and the second.
   */
  export function measure(
    motion: IAutoMovieMotionHumanAuditMotion,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    rate: number = 24,
  ): IAutoMovieMotionHumanAuditMeasure {
    let worst: IAutoMovieMotionHumanAuditMeasure = {
      value: 0,
      time: 0,
      where: "none",
    };
    // Select the plans that can ask for a balance judgement before reading
    // any support geometry or mass data.
    const spans: readonly IAutoMovieMotionHumanAuditMotion.ISpan[] =
      motion.segments(subject);
    const candidates: ISampledInterval[] = [];
    const times: AutoMovieMotionHumanAuditMotion.IGrid =
      AutoMovieMotionHumanAuditMotion.prepareLattice(0, motion.end, rate);
    const locate: (t: number, strict: boolean) => number =
      prepareLocate(times);
    for (const span of spans)
      for (const interval of HumanPhysics.intervals(span)) {
        // Preserve the exact action-clock comparison at an endpoint even
        // when reversing the offset rounds onto the adjacent grid tick.
        const from: number = Math.max(0, locate(interval.start, false) - 1);
        const to: number = Math.min(
          times.length - 1,
          locate(interval.end, true),
        );
        if (from <= to)
          candidates.push({
            span,
            judged: HumanPhysics.prepareJudged(span),
            from,
            to,
          });
      }
    if (candidates.length === 0) return worst;
    candidates.sort(
      (a: ISampledInterval, b: ISampledInterval): number => a.from - b.from,
    );
    const windows: IAutoMovieMotionHumanAuditMotion.IWindow[] =
      AutoMovieMotionHumanAuditMotion.windows(motion, subject);
    const standing: (t: number, until?: number) => boolean = prepareStanding(
      motion,
      windows,
    );
    const bonesAt: (t: number) => Bones = motion.bones(subject);
    const margin: (
      bones: Bones,
      t: number,
      before: number,
      after: number,
    ) => number = prepareMarginAt(
      bonesAt,
      motion,
      body,
      body.massModel,
      windows,
    );
    const hold: number =
      1 /
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency(
        AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
          body.measure.hipHeight,
        ),
      );
    const active: ISampledInterval[] = [];
    let next: number = 0;
    for (let i: number = candidates[0]!.from; i < times.length; ++i) {
      for (let j: number = active.length - 1; j >= 0; --j)
        if (active[j]!.to < i) active.splice(j, 1);
      if (active.length === 0) {
        if (next === candidates.length) break;
        i = Math.max(i, candidates[next]!.from);
      }
      while (next < candidates.length && candidates[next]!.from <= i)
        active.push(candidates[next++]!);
      const t: number = times.at(i);
      if (
        !active.some(
          ({ span, judged }: ISampledInterval): boolean =>
            span.entryTime <= t &&
            (t < span.end || span.end >= motion.end) &&
            judged.at(t),
        )
      )
        continue;
      // A foot that lifts within the pendulum's own time is a step being
      // taken: the body is walking there, not standing.
      if (!standing(t, Math.min(motion.end, t + hold))) continue;
      const value: number = -margin(
        bonesAt(t),
        t,
        times.at(Math.max(0, i - 1)),
        times.at(Math.min(times.length - 1, i + 1)),
      );
      if (value > worst.value)
        worst = { value, time: t, where: "both feet" };
    }
    return worst;
  }

  /*
   * The margin of stability at one instant, whatever the contacts.
   * Parameter motion: The motion.
   * Parameter subject: The person.
   * Parameter body: Their body.
   * Parameter model: The body's mass model.
   * Returns: The reader at a film second, with the earlier and the later instant
   * of the velocity's difference, `STEP` before and after it, clamped into the
   * motion, by default: metres, positive inside the feet's hull.
   */
  export function prepareMargin(
    motion: IAutoMovieMotionHumanAuditMotion,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    model: IAutoMovieResolveCenterOfMass.IModel,
  ): (t: number, before?: number, after?: number) => number {
    const bonesAt: (t: number) => Bones = motion.bones(subject);
    const margin: (
      bones: Bones,
      t: number,
      before: number,
      after: number,
    ) => number = prepareMarginAt(
      bonesAt,
      motion,
      body,
      model,
      AutoMovieMotionHumanAuditMotion.windows(motion, subject),
    );
    return (
      t: number,
      before: number = Math.max(0, t - STEP),
      after: number = Math.min(motion.end, t + STEP),
    ): number => margin(bonesAt(t), t, before, after);
  }

  /*
   * Whether both feet alone bear the body at an instant: each foot inside a
   * plant window on the ground, and no other contact window open.
   * Parameter motion: The motion.
   * Parameter windows: The person's contact windows, film seconds.
   * Returns: The reader of whether a film second is read, with the second both
   * feet must stay planted to, without a gap; itself when absent.
   */
  export function prepareStanding(
    motion: IAutoMovieMotionHumanAuditMotion,
    windows: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
  ): (t: number, until?: number) => boolean {
    const contacts: readonly IContact[] = prepareContacts(motion, windows);
    const arriving: (t: number, until: number, feet: boolean) => boolean =
      prepareArriving(contacts);
    const planted: readonly IContact[] = contacts.filter(
      (c: IContact): boolean => c.plant,
    );
    const feet: readonly (readonly IContact[])[] = [
      planted.filter((c: IContact): boolean => c.foot === "left"),
      planted.filter((c: IContact): boolean => c.foot === "right"),
    ];
    return (t: number, until: number = t): boolean => {
      // A part bearing on the ground besides the feet (a knee, a palm): the
      // body is read while every open window bears on the ground and one of
      // them is such a part, its base those contacts and the planted feet.
      const open: IContact[] = contacts.filter((c: IContact): boolean =>
        c.holds(t),
      );
      if (open.some((c: IContact): boolean => c.bear))
        return (
          open.every(
            (c: IContact): boolean =>
              c.ground &&
              (c.bear || c.plant) &&
              (until <= t || c.end >= until),
          ) && !arriving(t, until, false)
        );
      if (until > t) {
        if (arriving(t, until, true)) return false;
        for (const plants of feet) {
          // How long this foot stays planted from the instant on, through
          // plant windows that follow one another without a gap.
          let kept: number = t;
          for (let grown: boolean = true; grown && kept < until; ) {
            grown = false;
            for (const plant of plants)
              if (plant.start <= kept && kept < plant.end) {
                kept = plant.end;
                grown = true;
              }
          }
          if (kept < until) return false;
        }
      }
      let left: boolean = false;
      let right: boolean = false;
      for (const c of open) {
        if (c.foot === undefined || !c.plant || !c.ground) return false;
        if (c.foot === "left") left = true;
        else right = true;
      }
      return left && right;
    };
  }

  /*
   * Locate the first sample at (or strictly after) a second on the film grid.
   */
  function prepareLocate(
    times: AutoMovieMotionHumanAuditMotion.IGrid,
  ): (t: number, strict: boolean) => number {
    return (t: number, strict: boolean): number => {
      let from: number = 0;
      let to: number = times.length;
      while (from < to) {
        const middle: number = from + Math.floor((to - from) / 2);
        const time: number = times.at(middle);
        if (time < t || (strict && time === t)) from = middle + 1;
        else to = middle;
      }
      return from;
    };
  }

  /*
   * Read the support and three-point Hof margin on the bone frames of an
   * instant.
   */
  function prepareMarginAt(
    bonesAt: (t: number) => Bones,
    motion: IAutoMovieMotionHumanAuditMotion,
    body: IAutoMovieMotionHumanBody,
    model: IAutoMovieResolveCenterOfMass.IModel,
    windows: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
  ): (bones: Bones, t: number, before: number, after: number) => number {
    // The base of support: the planted feet's outlines and the contact point
    // of every other part bearing on the ground, whether its window is a
    // `bear` (a knee, a shin) or a `plant` (a palm laid on the floor), or
    // both feet when no window says otherwise. The instants `prepareStanding`
    // reads admit both kinds, so the base takes both.
    const grounded: readonly IContact[] = prepareContacts(
      motion,
      windows,
    ).filter((c: IContact): boolean => c.ground);
    const borne: readonly IContact[] = grounded.filter(
      (c: IContact): boolean => c.bear || (c.plant && c.foot === undefined),
    );
    const left: readonly IContact[] = grounded.filter(
      (c: IContact): boolean => c.plant && c.foot === "left",
    );
    const right: readonly IContact[] = grounded.filter(
      (c: IContact): boolean => c.plant && c.foot === "right",
    );
    const bearing: readonly IBorne[] = borne.map(
      (c: IContact): IBorne => ({
        contact: c,
        patch: prepareHumanSupportPatchPoint(body, c.contact),
      }),
    );
    const foot: ReturnType<typeof prepareReadHumanFoot> =
      prepareReadHumanFoot(body);
    const extrapolate: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate
    > = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate(
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
        body.measure.hipHeight,
      ),
    );
    const centre: (bones: Bones) => IAutoMovieVector3 =
      AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(model);
    return (
      bones: Bones,
      t: number,
      before: number,
      after: number,
    ): number => {
      const open: IBorne[] = bearing.filter((b: IBorne): boolean =>
        b.contact.holds(t),
      );
      const feet: AutoMovieHumanSide[] = [];
      if (
        open.length === 0 ||
        left.some((c: IContact): boolean => c.holds(t))
      )
        feet.push("left");
      if (
        open.length === 0 ||
        right.some((c: IContact): boolean => c.holds(t))
      )
        feet.push("right");
      const support: IAutoMovieVector3[] = [
        ...foot(bones).base(feet),
        ...open.map((b: IBorne): IAutoMovieVector3 => b.patch(bones)),
      ];
      const a: IAutoMovieVector3 = centre(
        before === t ? bones : bonesAt(before),
      );
      const b: IAutoMovieVector3 =
        after === before ? a : centre(after === t ? bones : bonesAt(after));
      const span: number = after - before;
      const velocity: IAutoMovieVector3 =
        span > 0
          ? {
              x: (b.x - a.x) / span,
              y: (b.y - a.y) / span,
              z: (b.z - a.z) / span,
            }
          : { x: 0, y: 0, z: 0 };
      return AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(
        support,
      )(
        extrapolate(
          t === before ? a : t === after ? b : centre(bones),
          velocity,
        ),
      );
    };
  }

  /*
   * Whether another support takes the body within the hold: a bearing window of
   * a part not bearing now (a seat the body is lowered onto, a hand put down)
   * opens after the instant and by its end. That is the same case as a step
   * being taken: the parts bearing now will not be alone for the hold, whether
   * they are planted feet or feet and knees bearing together.
   * Parameter contacts: The person's contact windows.
   * Returns: The reader of whether such a support arrives after a film second
   * and by the hold's end, where the feet bear, or the parts a window holds at
   * that second.
   */
  function prepareArriving(
    contacts: readonly IContact[],
  ): (t: number, until: number, feet: boolean) => boolean {
    const taking: readonly ITaking[] = contacts
      .filter((c: IContact): boolean => c.takes)
      .map(
        (c: IContact): ITaking => ({
          start: c.start,
          foot: c.foot !== undefined,
          same: contacts.filter(
            (other: IContact): boolean =>
              other.contact.part === c.contact.part,
          ),
        }),
      );
    return (t: number, until: number, feet: boolean): boolean =>
      until > t &&
      taking.some(
        ({ start, foot, same }: ITaking): boolean =>
          !(feet ? foot : same.some((c: IContact): boolean => c.holds(t))) &&
          start > t &&
          start < until,
      );
  }

  /*
   * The contact windows as the balance reads them, in their order.
   */
  function prepareContacts(
    motion: IAutoMovieMotionHumanAuditMotion,
    windows: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
  ): IContact[] {
    return windows.map(
      (w: IAutoMovieMotionHumanAuditMotion.IWindow): IContact => ({
        contact: w.contact,
        start: w.start,
        end: w.end,
        holds: AutoMovieMotionHumanAuditMotion.prepareHolds(motion, w),
        foot:
          w.contact.part === "leftFoot"
            ? "left"
            : w.contact.part === "rightFoot"
              ? "right"
              : undefined,
        ground: w.contact.support.kind === "ground",
        plant: w.contact.kind === "plant",
        bear: w.contact.kind === "bear",
        takes: w.contact.kind !== "grip" && w.contact.kind !== "strike",
      }),
    );
  }

  /*
   * A contact window as the balance reads it.
   */
  interface IContact {
    /*
     * The declared window.
     */
    contact: IAutoMovieMotionHumanContactWindow;

    /*
     * Its first film second.
     */
    start: number;

    /*
     * Where it ends, film seconds.
     */
    end: number;

    /*
     * Whether it holds a film second.
     */
    holds: (t: number) => boolean;

    /*
     * The foot it is of; none for any other part.
     */
    foot: AutoMovieHumanSide | undefined;

    /*
     * Whether it bears on the ground.
     */
    ground: boolean;

    /*
     * Whether it is a plant.
     */
    plant: boolean;

    /*
     * Whether it is a bearing part.
     */
    bear: boolean;

    /*
     * Whether it takes the body's weight: neither a grip nor a strike.
     */
    takes: boolean;
  }

  /*
   * A bearing contact with the reader of its support point.
   */
  interface IBorne {
    contact: IContact;
    patch: (bones: Bones) => IAutoMovieVector3;
  }

  /*
   * A window that takes the body when it opens.
   */
  interface ITaking {
    /*
     * Its first film second.
     */
    start: number;

    /*
     * Whether it is a foot's.
     */
    foot: boolean;

    /*
     * The windows of the same part.
     */
    same: readonly IContact[];
  }

  /*
   * One action's candidate interval as indices into the original film grid.
   */
  interface ISampledInterval {
    span: IAutoMovieMotionHumanAuditMotion.ISpan;
    judged: ReturnType<typeof HumanPhysics.prepareJudged>;
    from: number;
    to: number;
  }
}

/*
 * The displayed bones as owned by the audit's motion.
 */
type Bones = IAutoMovieResolvedBones;
