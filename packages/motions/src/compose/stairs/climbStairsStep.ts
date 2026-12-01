import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClimbStairsFlight,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { HumanSupportCarry } from "../../carrier/internal/HumanSupportCarry";
import { swungArms } from "../../carrier/internal/swungArms";
import { HumanFoot } from "../../posture/internal/HumanFoot";
import { HumanFrame } from "../../posture/internal/HumanFrame";
import { HumanTrunkPose } from "../internal/HumanTrunkPose";
import { hipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { lowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { AutoMovieMotionHumanBase } from "../internal/AutoMovieMotionHumanBase";
import { motionClock } from "../internal/motionClock";
import { stand } from "../locomotion/stand";
import { standUpright } from "../locomotion/standUpright";
import { walk } from "../locomotion/walk";
import { walkRoot } from "../locomotion/walkRoot";
import { climbStairsBounds } from "./climbStairsBounds";
import { climbStairsCarry } from "./climbStairsCarry";
import { climbStairsFeet } from "./climbStairsFeet";
import { climbStairsFlight } from "./climbStairsFlight";
import { climbStairsPelvis } from "./climbStairsPelvis";
import { climbStairsPlants } from "./climbStairsPlants";
import { climbStairsPrints } from "./climbStairsPrints";
import { climbStairsProfile } from "./climbStairsProfile";
import { climbStairsRail } from "./climbStairsRail";
import { climbStairsRocker } from "./climbStairsRocker";
import { climbStairsSwing } from "./climbStairsSwing";
import { climbStairsToes } from "./climbStairsToes";
import { climbStairsWeight } from "./climbStairsWeight";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";

/*
 * The solver behind `AutoMovieMotionHumanStep.climbing` and `climb`: a flight
 * of stairs climbed step over step or step by step from standing before its
 * first nosing, ending with both feet on the last tread.
 *
 * Each foot lands with the middle of its sole on the middle of its tread at
 * its standing lateral place (`climbStairsPrints`); a swinging foot takes the
 * shortest path over the flight that keeps every sole point above the surface
 * under it and `stairs.clearance` above each edge it passes
 * (`climbStairsSwing`); the pelvis moves between the stances on minimum-jerk
 * progress over the middle of the feet, as high as both legs reach
 * (`climbStairsPelvis`, `lowerHumanPosture`); the heel rises about the ball as
 * the toes extend (`climbStairsToes`); the trunk inclines by `stairs.lean`
 * going up and a walk's inclination going down, shared by the lumbopelvic
 * rhythm. The cadence is 90 steps a minute (Mian, Narici, Minetti and
 * Baltzopoulos 2007, Gait Posture 26:463) scaled by the square root of the hip
 * height (Alexander 1984); each swing takes `stairs.swingShare` of a step.
 */
export namespace climbStairsStep {
  /*
   * Steps a minute at the reference hip height (Mian et al. 2007).
   */
  export const CADENCE: number = 90;

  /*
   * The defaults a climb reads, as the owner read them.
   */
  export interface IValues {
    /*
     * How far above an edge a swinging sole passes it, metres.
     */
    clearance: number;

    /*
     * The least distance a planted sole keeps from an edge, metres.
     */
    edge: number;

    /*
     * The share of a step the foot swings.
     */
    swing: number;

    /*
     * The trunk's forward inclination ascending, degrees.
     */
    lean: number;

    /*
     * The first nosing's distance ahead of the toes when none is given,
     * metres.
     */
    start: number;

    /*
     * Each step's relative duration, in step order, positive: the steps share
     * the time to the arrival in these proportions.
     */
    durations: readonly number[];
  }

  /*
   * The steps a flight takes and their period at the body's stair cadence.
   * Parameter body: The body.
   * Parameter props: The tread count and the pattern.
   * Returns: The step count and the step period, seconds.
   */
  export function timing(
    body: Pick<IAutoMovieMotionHumanBody, "measure">,
    props: IAutoMovieMotionHumanStep.IClimbing,
  ): { steps: number; period: number } {
    const steps: number = climbStairsPrints.schedule(
      props.pattern ?? "stepOverStep",
      props.count,
      "right",
    ).length;
    return {
      steps,
      period:
        (60 / CADENCE) *
        Math.sqrt(body.measure.hipHeight / walkRoot.REFERENCE_HIP),
    };
  }

  /*
   * The climb as a part: one primitive that writes the root, the trunk, the
   * legs and the arms over the whole act, the feet's plant windows, the
   * rail's grip window and the steps' events.
   * Parameter context: The occurrence's context.
   * Parameter props: The flight, the pattern, the lead, the prop and the rail.
   * Parameter values: The defaults read.
   * Returns: The part's fields.
   * When the flight refuses the stairs, or the rail is absent or out of reach.
   */
  export function part<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IClimb<Instant>,
    values: IValues,
  ): Partial<IAutoMovieMotionHumanAuthoring.IPart> {
    const plan: IAutoMovieMotionHumanActionPlan = climb(context, props, values);
    const own: Set<string> = new Set(
      props.phases
        .events()
        .map((event: IAutoMovieMotionEvent): string => event.name),
    );
    const channels: AutoMovieMotionHumanChannel[] = [
      "root",
      "trunk",
      "leftLeg",
      "rightLeg",
      "leftArm",
      "rightArm",
      ...(props.rail === undefined
        ? []
        : [`${props.rail.hand}Hand` as AutoMovieMotionHumanChannel]),
    ];
    const primitive: IAutoMovieMotionHumanPrimitive = {
      channels,
      from: 0,
      to: plan.duration,
      write: (
        _posture: IAutoMovieMotionHumanPosture,
        seconds: number,
        _before?: IAutoMovieMotionHumanPrimitive.Reader,
        resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
        projection?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3],
        evaluation?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[4],
      ): IAutoMovieMotionHumanPosture =>
        plan.posture(seconds, undefined, resolution, projection, evaluation),
      ...(plan.prepare === undefined
        ? {}
        : { ready: (): void => plan.prepare!() }),
    };
    return {
      primitives: [primitive],
      contacts: plan.contacts,
      events: plan.events.filter(
        (event: IAutoMovieMotionEvent): boolean => !own.has(event.name),
      ),
    };
  }

  /*
   * The climb's plan over the act's duration.
   */
  function climb<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    p: IAutoMovieMotionHumanStep.IClimb<Instant>,
    values: IValues,
  ): IAutoMovieMotionHumanActionPlan {
    const body: IAutoMovieMotionHumanBody = context.body;
    const lead: AutoMovieHumanSide = p.lead ?? "right";
    // The feet leave the floor from the entry; the treads repeat the settled
    // stance's flat feet (`stand.footprints`).
    const stood: stand.IFootprints = stand.footprints(context);
    const standing: IAutoMovieMotionHumanPosture = stood.standing;
    const entered: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> =
      stood.entered;
    const flats: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> =
      stood.settled;
    const yaw: number = standing.yaw;
    const stairs: IAutoMovieMotionHumanClimbStairsFlight.IFlight =
      climbStairsFlight.flight(body, standing, p, values.start);
    const framed: HumanFrame.IPrepared = HumanFrame.prepare(stairs.frame);
    const sign: number = stairs.direction === "up" ? 1 : -1;

    // Footprints: the settled flat sole on its tread at the standing lateral
    // place.
    const footing: climbStairsPrints.IPrints = climbStairsPrints.prepare(
      body,
      entered,
      flats,
      stairs,
      framed,
      sign,
      values.edge,
    );
    const goals: climbStairsPrints.IPrints["goals"] = footing.goals;
    const print: climbStairsPrints.IPrints["print"] = footing.print;

    // The height asked of a swinging ankle along the flight: every sole point
    // on or above the surface under it, and the clearance above an edge it is
    // passing.
    const profile: (z: number) => number = climbStairsProfile(
      stairs,
      values.edge - climbStairsBounds.EDGE_MARGIN,
      values.clearance,
    );
    function required(side: AutoMovieHumanSide): (z: number) => number {
      return footing.required(side, profile);
    }

    // The step schedule: which foot goes to which tread, in order.
    const steps: climbStairsPrints.IStep[] = climbStairsPrints.schedule(
      p.pattern ?? "stepOverStep",
      stairs.count,
      lead,
    );

    // The clock: the steps share the time to the arrival in their relative
    // durations, the swing at the end of each, and the feet hold on the last
    // tread to the end.
    const duration: number = p.phases.duration;
    const weights: readonly number[] = steps.map(
      (_: unknown, j: number): number => values.durations[j] ?? 1,
    );
    const total: number = weights.reduce((a: number, b: number): number => a + b, 0);
    const instants: IAutoMovieMotionClockInstant[] = [];
    let landed: number = 0;
    weights.forEach((weight: number, j: number): void => {
      const period: number = (p.phases.at(p.to) * weight) / total;
      landed += period;
      instants.push(
        { name: `toeOff${j + 1}`, seconds: landed - values.swing * period },
        { name: `treadContact${j + 1}`, seconds: landed },
      );
    });
    const clock: IAutoMovieMotionClock = motionClock(duration, instants);
    const rightLoad: (seconds: number) => number = climbStairsWeight(
      steps.map((step: climbStairsPrints.IStep): AutoMovieHumanSide => step.side),
      clock,
    );

    // The stances: both feet after each step, and the root over their middle
    // as high as both legs reach from it.
    function reached(
      posture: IAutoMovieMotionHumanPosture,
      feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
      resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
    ): IAutoMovieVector3 {
      return lowerHumanPosture(
        body,
        {
          ...posture,
          limbs: {
            ...posture.limbs,
            leftLeg: goals.left(posture, feet.left, true),
            rightLeg: goals.right(posture, feet.right, true),
          },
        },
        undefined,
        resolution,
      ).root;
    }
    const stance: IAutoMovieVector3[] = [standing.root];
    const now: Record<AutoMovieHumanSide, climbStairsPrints.IPrint> = {
      left: print("left", 0),
      right: print("right", 0),
    };
    const prints: Record<AutoMovieHumanSide, IPrintEntry[]> = {
      left: [{ print: now.left, step: 0 }],
      right: [{ print: now.right, step: 0 }],
    };
    {
      const resolution: ReturnType<typeof prepareHumanPoseResolution> =
        prepareHumanPoseResolution();
      for (const [index, { side, level }] of steps.entries()) {
        const footprint: climbStairsPrints.IPrint = print(side, level);
        now[side] = footprint;
        prints[side].push({ print: footprint, step: index + 1 });
        const root: IAutoMovieVector3 = stand.root(
          body,
          { left: now.left.placement.ankle, right: now.right.placement.ankle },
          yaw,
        );
        stance.push(
          reached(
            {
              ...standing,
              root: {
                ...root,
                y:
                  root.y +
                  Math.abs(
                    now.left.placement.ankle.y - now.right.placement.ankle.y,
                  ) /
                    2,
              },
            },
            { left: now.left.placement, right: now.right.placement },
            resolution,
          ),
        );
      }
    }

    // A swinging foot's path over the flight, lifted before it travels.
    const swing: ReturnType<typeof climbStairsSwing> = climbStairsSwing(
      framed,
      required,
    );
    const footAt: ReturnType<typeof climbStairsFeet> = climbStairsFeet(
      prints,
      clock,
      swing,
    );
    const rock: ReturnType<typeof climbStairsRocker> = climbStairsRocker(
      body,
      prints,
    );
    const rootAt: (seconds: number) => IAutoMovieVector3 = climbStairsPelvis(
      stance,
      clock,
      steps.length,
      duration,
    );

    // The trunk inclines forward over the climb, more ascending than on the
    // level, shared by the pelvis and the spine.
    const inclined: ReturnType<typeof HumanTrunkPose.incline> =
      HumanTrunkPose.incline(
        standUpright.of(body).joints,
        p.direction === "down" ? walk.LEAN : values.lean,
      );
    const contact: Record<AutoMovieHumanSide, IAutoMovieVector3> = {
      left: humanFootOffset(body, "left", "mtp"),
      right: humanFootOffset(body, "right", "mtp"),
    };
    // The pelvis and both feet at a second, the root as high as both legs
    // reach (`lowerHumanPosture`, closed form) and the hips under it.
    const frameAt: climbStairsToes.IScope["frameAt"] = (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
      read: ReturnType<typeof prepareHumanPoseResolution>,
    ): climbStairsToes.IFrame => {
      const placed: IAutoMovieMotionHumanPosture = HumanTrunkPose.pivot(
        body,
        {
          ...posture,
          root: rootAt(seconds),
          yaw,
          joints: { ...posture.joints, ...inclined.joints },
        },
        { pitch: inclined.pitch, roll: 0 },
      );
      // The root stays where the swinging leg reaches its foot too, so the
      // foot keeps its clearing path.
      const feet: Record<AutoMovieHumanSide, ReturnType<typeof footAt>> = {
        left: footAt("left", seconds),
        right: footAt("right", seconds),
      };
      const root: IAutoMovieVector3 = reached(
        placed,
        { left: feet.left.placement, right: feet.right.placement },
        read,
      );
      const hips: ReturnType<typeof hipJoints> = hipJoints(
        body,
        root,
        humanPostureHeading(placed),
        placed.joints.hips,
        read(),
      );
      return { placed, feet, root, hips };
    };
    const flexions: Record<AutoMovieHumanSide, (seconds: number) => number[]> =
      climbStairsToes({
        duration,
        clock,
        steps,
        frameAt,
        rightLoad,
        rock,
        standing,
      });
    const legs: IAutoMovieMotionHumanPrimitive = {
      channels: ["root", "trunk", "leftLeg", "rightLeg"],
      reads: ["root", "trunk", "leftLeg", "rightLeg"],
      from: 0,
      to: duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
        _before?: IAutoMovieMotionHumanPrimitive.Reader,
        resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
      ): IAutoMovieMotionHumanPosture => {
        const { placed, feet, root }: climbStairsToes.IFrame = frameAt(
          posture,
          seconds,
          prepareHumanPoseResolution(resolution),
        );
        const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
        const joints: IAutoMovieMotionHumanPosture["joints"] = {
          ...placed.joints,
        };
        for (const side of ["left", "right"] as const) {
          // The heel risen about the ball by the toes' prepared extension.
          const flexion: number = Math.max(0, flexions[side](seconds)[0]!);
          const placement: IAutoMovieMotionHumanFoot.IPlacement =
            climbStairsToes.place(body, side, feet[side].placement, flexion);
          if (flexion !== 0) joints[`${side}Toes`] = [flexion, 0, 0];
          limbs[`${side}Leg`] = {
            ...goals[side]({ root, yaw }, placement, feet[side].planted),
            contact: contact[side],
          };
        }
        return { ...placed, root, joints, limbs };
      },
    };

    // Plant windows between each foot's swings, on the floor or on the flight.
    const contacts: IAutoMovieMotionHumanContactWindow[] = climbStairsPlants(
      prints,
      clock,
      duration,
      {
        floor: stairs.frame.origin.y,
        riser: stairs.riser,
        sign,
        ...(p.on === undefined ? {} : { on: p.on }),
      },
    );

    // The steps over the standing entry: the plants are the part's own, so
    // the legs' claim leaves them whole, and the steps' instants are its
    // events.
    const planned: IAutoMovieMotionHumanActionPlan =
      AutoMovieMotionHumanAuthoring.act(context, {
        phases: p.phases,
        base: AutoMovieMotionHumanBase.still(duration, standing),
        parts: [
          AutoMovieMotionHumanAuthoring.part({
            primitives: [legs],
            contacts,
            events: clock.events(),
          }),
        ],
      });
    const railed: IAutoMovieMotionHumanActionPlan =
      p.rail === undefined
        ? planned
        : climbStairsRail(context, planned, p.rail, p.on);

    // A flight on a moving prop is planned where it stood at the start and
    // carried by the prop. A rider already on it (an escalator's inclined
    // steps) is carried whole from the start, as a walk on a moving support
    // is; one boarding it from the floor (a turning disc's raised deck) is
    // carried footprint by footprint, a floor print staying in the world and a
    // tread print riding from its touchdown (`climbStairsCarry`).
    const moved: IAutoMovieMotionHumanActionPlan =
      p.on === undefined || context.prop(p.on).prop.motion === undefined
        ? railed
        : climbStairsCarry.boarded(context)
          ? HumanSupportCarry.on(context, railed, p.on)
          : climbStairsCarry(context, railed, p.on);
    // The arms the climb leaves hanging are let out of the thighs the steps
    // raise and spread under them (`swungArms`); a hand on the rail is the
    // rail's.
    return swungArms(
      moved,
      body,
      (["left", "right"] as const).filter(
        (side: AutoMovieHumanSide): boolean => p.rail?.hand !== side,
      ),
    );
  }

  /*
   * A footprint and the step that set it, 0 for the entry.
   */
  type IPrintEntry = { print: climbStairsPrints.IPrint; step: number };
}
