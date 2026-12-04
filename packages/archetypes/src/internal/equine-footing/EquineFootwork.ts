import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { AutoMovieArchetypeEquineBank } from "../../animals/AutoMovieArchetypeEquineBank";
import { AutoMovieArchetypeEquineScramble } from "../../animals/AutoMovieArchetypeEquineScramble";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import type { QuadrupedRidePose } from "../quadruped-placement/QuadrupedRidePose";
import { EquineEdge } from "../equine-body-placement/EquineEdge";
import { EquineJump } from "../equine-flight/EquineJump";
import { EquineLateral } from "../equine-body-placement/EquineLateral";

/*
 * Admission and sample goals for individually authored equine footwork.
 */
export namespace EquineFootwork {
  /** Named equine film-animation technique on one trajectory leg. */
  export type Technique =
    | IReinBack
    | ISlideStop
    | EquineLateral.Technique
    | EquineJump.Technique
    | AutoMovieArchetypeEquineBank.ISlide
    | AutoMovieArchetypeEquineScramble.IScramble;

  /*
   * A named film-second cue a technique adds to the ride.
   */
  export interface IInstant {
    /*
     * Film second.
     */
    time: number;
    /*
     * The cue's name.
     */
    label: string;
  }

  /** Backing on alternating diagonals from rest to rest. */
  export interface IReinBack {
    /** Selects this technique: a rein-back. */
    kind: "rein-back";
  }

  /** A terminal arena slide on both hind feet. */
  export interface ISlideStop {
    /** Selects this technique: a sliding stop. */
    kind: "slide-stop";
    /** Seconds from the first slide cue through the terminal stop. */
    duration: number;
    /** Seconds allotted to blend from the stride to the two-hindfoot slide. */
    entry: number;
    /** Authored model-space advance of the hind footprints, metres. */
    advance: number;
  }

  /*
   * Admit a reusable individual film-footwork plan and its authored timed cues.
   */
  export interface IPlan {
    /*
     * Original trajectory leg numbers, zero-based, explicitly authored for
     * rein-back.
     */
    readonly backing: ReadonlySet<number>;
    /*
     * Additional named film-second cues owned by the authored technique.
     */
    readonly instants: readonly IInstant[];
    /*
     * Authored interval if the route ends with an arena slide.
     */
    readonly slide?: ISlide;
    /*
     * Admitted lateral figures, in leg order.
     */
    readonly lateral: readonly EquineLateral.IWindow[];
    /*
     * The admitted jump, when a leg names one.
     */
    readonly jump?: EquineJump.IRequest;
    /*
     * Admitted slides down steep banks, in leg order.
     */
    readonly bank: readonly AutoMovieArchetypeEquineBank.IWindow[];
    /*
     * Admitted scrambles up steep banks, in leg order.
     */
    readonly scramble: readonly AutoMovieArchetypeEquineScramble.IWindow[];
    /*
     * The bank faces' edges, whose crossing pitches the trunk along its
     * support.
     */
    readonly edges: readonly EquineEdge.IEdge[];
    /*
     * The root's trajectory distance at a film second.
     */
    readonly distance: (t: number) => number;
  }

  /*
   * Freeze authored equine technique choices after validating their route
   * context.
   * Parameter archetype: Exact source archetype identity.
   * Parameter trajectory: Caller-owned trajectory before sampling.
   * Parameter plan: Its admitted geometry and speed profile.
   * Parameter gait: Optional fixed gait in the public ride request.
   * Parameter hooves: The neutral hoof endpoints in model metres, which fix the
   * pirouette heading.
   * Parameter centred: The moving stance centres, under each attachment, which fix
   * the shoulder-in heading.
   * Parameter reach: The fore limb's length, attachment to hoof, metres, which
   * bounds a scramble's climb per bound.
   * Parameter tail: The rigid tail, which bounds a bank slide's sit.
   * Returns: Independent registration for the gait selector, event reader, goal
   * sampler, lateral headings and the jump request.
   * For an unsupported animal, travel
   * context, inconsistent authored timing, an inadmissible lateral figure,
   * jump or baulk, or a second jump.
   */
  export function prepare(
    archetype: string,
    trajectory: AutoMovieArchetypeQuadruped.IRideTrajectory,
    plan: AutoMovieArchetypeTrajectory.IPlan,
    gait: AutoMovieArchetypeQuadrupedGait.Gait | undefined,
    hooves: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, IAutoMovieVector3>
    >,
    centred: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, IAutoMovieVector3>
    >,
    reach: number,
    tail: AutoMovieArchetypeEquineBank.ITail,
  ): IPlan {
    const backing: Set<number> = new Set();
    const lateral: EquineLateral.IWindow[] = [];
    const bank: AutoMovieArchetypeEquineBank.IWindow[] = [];
    const scramble: AutoMovieArchetypeEquineScramble.IWindow[] = [];
    const edges: EquineEdge.IEdge[] = [];
    const cues: IInstant[] = [];
    let jump: EquineJump.IRequest | undefined;
    let slide: ISlide | undefined;
    for (let index: number = 0; index < trajectory.legs.length; ++index) {
      const leg: AutoMovieArchetypeQuadruped.IRideLeg = trajectory.legs[index]!;
      const technique: Technique | undefined = leg.equineFootwork;
      if (technique === undefined) continue;
      if (technique === null)
        refuse(index, "Equine footwork requires an authored technique record");
      if (archetype !== "horse" && archetype !== "pony")
        refuse(index, "Equine footwork requires a horse or pony source");
      const span: AutoMovieArchetypeTrajectory.ILegSpan = plan.legSpans[index]!;
      const first: number = plan.when(span.from);
      const end: number = plan.when(span.from + span.span);
      if (
        technique.kind === "shoulder-in" ||
        technique.kind === "leg-yield" ||
        technique.kind === "half-pass" ||
        technique.kind === "pirouette"
      ) {
        const window: EquineLateral.IWindow = EquineLateral.admit(
          archetype,
          index,
          leg,
          technique,
          plan,
          hooves,
          centred,
        );
        lateral.push(window);
        cues.push(
          { time: window.from, label: `${window.kind}Start` },
          { time: window.to, label: `${window.kind}End` },
        );
        continue;
      }
      if (technique.kind === "jump" || technique.kind === "baulk") {
        const request: EquineJump.IRequest | undefined = EquineJump.admit(
          archetype,
          index,
          leg,
          technique,
          plan,
          trajectory.footing,
        );
        if (request === undefined)
          cues.push(
            { time: end, label: "baulkStop" },
            { time: end + leg.pause!, label: "baulkSettle" },
          );
        else if (jump !== undefined) refuse(index, "One ride plans one jump");
        else jump = request;
        continue;
      }
      if (technique.kind === "bank-slide") {
        const window: AutoMovieArchetypeEquineBank.IWindow =
          AutoMovieArchetypeEquineBank.admit(
            archetype,
            index,
            leg,
            technique,
            trajectory.legs.length,
            plan,
            trajectory.footing,
            hooves.leftHind.z,
            tail,
          );
        bank.push(window);
        edges.push(...EquineEdge.of(trajectory.legs, index, plan, hooves));
        cues.push(
          { time: window.from, label: "bankSlideStart" },
          { time: window.from + window.entry, label: "bankSlideSat" },
          { time: window.to - window.exit, label: "bankSlideRise" },
          { time: window.to, label: "bankSlideEnd" },
        );
        continue;
      }
      if (technique.kind === "bank-scramble") {
        const window: AutoMovieArchetypeEquineScramble.IWindow =
          AutoMovieArchetypeEquineScramble.admit(
            archetype,
            index,
            leg,
            technique,
            trajectory.legs.length,
            plan,
            trajectory.footing,
            reach,
          );
        scramble.push(window);
        edges.push(...EquineEdge.of(trajectory.legs, index, plan, hooves));
        cues.push(
          { time: window.from, label: "bankScrambleStart" },
          ...window.bounds
            .slice(1, -1)
            .map(
              (time: number): IInstant => ({ time, label: "bankBound" }),
            ),
          { time: window.to, label: "bankScrambleEnd" },
        );
        continue;
      }
      if (leg.kind !== "straight" || (leg.rise ?? 0) !== 0)
        refuse(index, "Equine footwork requires a level straight trajectory leg");
      switch (technique.kind) {
        case "rein-back": {
          if (
            !leg.reverse ||
            (leg.gait ?? gait ?? "walk") !== "walk" ||
            plan.at(first).speed !== 0 ||
            plan.at(end).speed !== 0
          )
            refuse(
              index,
              "Rein-back requires a backward walk from rest to rest",
            );
          backing.add(index);
          break;
        }
        case "slide-stop": {
          const { duration, entry, advance } = technique;
          const from: number = end - duration;
          const contact: number = from + entry;
          if (
            leg.reverse ||
            index !== trajectory.legs.length - 1 ||
            advance <= 0 ||
            from < first ||
            contact <= from ||
            end <= contact ||
            plan.at(end).speed !== 0 ||
            plan.at(from).speed <= plan.at(contact).speed ||
            plan.at(contact).speed <= 0
          )
            refuse(
              index,
              "A slide needs an entry and positive stance advance inside a terminal deceleration to rest",
            );
          slide = { from, contact, advance };
          break;
        }
        default:
          refuse(index, "Unknown equine footwork");
      }
    }
    return {
      backing,
      instants: [
        ...cues,
        ...(slide === undefined
          ? []
          : [
              { time: slide.from, label: "slideStopEntry" },
              { time: slide.contact, label: "slideStopContact" },
              { time: slide.contact, label: "leftHindOn" },
              { time: slide.contact, label: "rightHindOn" },
              { time: plan.end, label: "slideStopEnd" },
            ]),
      ],
      slide,
      lateral,
      bank,
      scramble,
      edges,
      distance: (t: number): number => plan.at(t).distance,
      ...(jump === undefined ? {} : { jump }),
    };

    /*
     * Report the authored leg that cannot supply the requested footwork.
     */
    function refuse(index: number, reason: string): never {
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype,
        axis: `legs[${index}].equineFootwork`,
        value: null,
        feasible: null,
        reason,
        fix: "Choose a matching route and film-animation parameters.",
      });
    }
  }

  /*
   * Return the two alternating diagonal phases of a rein-back stride.
   * Parameter limb: The named hoof.
   * Returns: Stride fraction, zero for the left fore and right hind, one half
   * for the opposite diagonal.
   */
  export function reinBackPhase(
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
  ): number {
    return limb === "leftFore" || limb === "rightHind" ? 0 : 0.5;
  }

  /*
   * Blend a hind hoof into an explicitly moving floor contact and retain it
   * through the stop.
   * Parameter slide: Admitted sliding window, if supplied.
   * Parameter neutral: The neutral terminal point in model metres.
   * Returns: Reader of the film second for the current pose and the current
   * gait's candidate foot goal: the foot goal, with the two stance channels
   * blended only inside the authored slide.
   */
  export function prepareSlideGoal(
    slide: ISlide | undefined,
    neutral: IAutoMovieVector3,
  ): (t: number, goal: QuadrupedRidePose.IGoal) => QuadrupedRidePose.IGoal {
    const { profile }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (
      t: number,
      goal: QuadrupedRidePose.IGoal,
    ): QuadrupedRidePose.IGoal => {
      if (slide === undefined || t <= slide.from) return goal;
      const amount: number =
        t >= slide.contact
          ? 1
          : profile((t - slide.from) / (slide.contact - slide.from)).s;
      return {
        ...goal,
        ...(goal.x === undefined
          ? {}
          : { x: goal.x + (neutral.x - goal.x) * amount }),
        ...(goal.orientation === undefined
          ? {}
          : {
              orientation: AutoMovieEngineQuaternion.prepareSlerp(
                goal.orientation,
                { x: 0, y: 0, z: 0, w: 1 },
              )(amount),
            }),
        z: goal.z + (neutral.z + slide.advance - goal.z) * amount,
        lift: (1 - amount) * goal.lift,
        fold: (1 - amount) * goal.fold,
      };
    };
  }

  /*
   * The trunk's pitch a technique adds at a film second, degrees, positive
   * nose-down: a bank slide sits the horse back on its haunches by
   * `AutoMovieArchetypeEquineBank.SIT`, and a bank face's edges pitch the trunk
   * along its support as it crosses them (`EquineEdge`).
   * Parameter plan: The admitted technique plan.
   * Returns: Reader of the film second: the pitch, zero outside a slide.
   */
  export function prepareSit(plan: IPlan): (t: number) => number {
    const pitch: (t: number) => number = AutoMovieArchetypeEquineBank.preparePitch(
      plan.bank,
    );
    const edged: ((distance: number) => number) | undefined =
      plan.edges.length === 0 ? undefined : EquineEdge.preparePitch(plan.edges);
    return (t: number): number =>
      pitch(t) + (edged === undefined ? 0 : edged(plan.distance(t)));
  }

  /*
   * A hoof's goal under the admitted techniques: a scramble's bounds for either
   * pair, then, for a hind, an arena slide's moving contact and a bank slide's
   * sliding seat.
   * Parameter plan: The admitted technique plan.
   * Parameter fore: Whether the hoof is a fore.
   * Parameter neutral: The hoof's neutral point, model metres.
   * Parameter attachment: The limb's attachment, model metres.
   * Parameter footing: The trajectory's prepared footing.
   * Returns: Reader of the film second, the gait's goal and the body's world
   * placement: the goal.
   */
  export function prepareLimbGoal(
    plan: IPlan,
    fore: boolean,
    neutral: IAutoMovieVector3,
    attachment: IAutoMovieVector3,
    footing: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined,
    fixedFooting: boolean = false,
  ): LimbGoal {
    const scramble: LimbGoal = AutoMovieArchetypeEquineScramble.prepareGoal(
      plan.scramble,
      fore,
      neutral,
      attachment,
      footing,
      fixedFooting,
    );
    if (fore) {
      const step: (t: number, goal: QuadrupedRidePose.IGoal) => QuadrupedRidePose.IGoal =
         AutoMovieArchetypeEquineBank.prepareStep(plan.bank);
      return (
        t: number,
        goal: QuadrupedRidePose.IGoal,
        placement: IAutoMovieTransform,
      ): QuadrupedRidePose.IGoal => step(t, scramble(t, goal, placement));
    }
    const slide: (t: number, goal: QuadrupedRidePose.IGoal) => QuadrupedRidePose.IGoal =
       prepareSlideGoal(plan.slide, neutral);
    const bank: LimbGoal = AutoMovieArchetypeEquineBank.prepareGoal(
      plan.bank,
      neutral,
      attachment,
      footing,
    );
    return (
      t: number,
      goal: QuadrupedRidePose.IGoal,
      placement: IAutoMovieTransform,
    ): QuadrupedRidePose.IGoal =>
      bank(t, slide(t, scramble(t, goal, placement)), placement);
  }

  /*
   * A hoof's goal at a film second, from its gait's goal in the body's world
   * placement.
   */
  export type LimbGoal = (
    t: number,
    goal: QuadrupedRidePose.IGoal,
    placement: IAutoMovieTransform,
  ) => QuadrupedRidePose.IGoal;

  /*
   * An admitted slide interval with its terminal stop already fixed by the
   * route.
   */
  interface ISlide {
    /*
     * Slide entry begins at this film second, on the original route.
     */
    from: number;
    /*
     * Both hind feet reach their authored slide targets at this film second.
     */
    contact: number;
    /*
     * Model-space offset of the two hind footprints, metres.
     */
    advance: number;
  }
}
