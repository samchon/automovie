import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { AutoMovieArchetypeQuadruped } from "../AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedBody } from "../AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedFooting } from "../AutoMovieArchetypeQuadrupedFooting";
import { AutoMovieArchetypeQuadrupedGait } from "../AutoMovieArchetypeQuadrupedGait";
import { AutoMovieArchetypeQuadrupedLameness } from "../AutoMovieArchetypeQuadrupedLameness";
import { AutoMovieArchetypeQuadrupedLocomotion } from "../AutoMovieArchetypeQuadrupedLocomotion";
import { AutoMovieArchetypeQuadrupedMotion } from "../AutoMovieArchetypeQuadrupedMotion";
import { EquineFlightClock } from "../equine/EquineFlightClock";
import { EquineFootwork } from "../equine/EquineFootwork";
import { EquineJump } from "../equine/EquineJump";
import { EquineLateral } from "../equine/EquineLateral";
import { EquinePitch } from "../equine/EquinePitch";
import { EquineRideTerrain } from "../equine/EquineRideTerrain";
import { EquineTuck } from "../equine/EquineTuck";
import { planEquineFlight } from "../equine/planEquineFlight";
import { trialEquineFlight } from "../equine/trialEquineFlight";
import { QuadrupedChange } from "./QuadrupedChange";
import { QuadrupedHoofTrack } from "./QuadrupedHoofTrack";
import { QuadrupedJoints } from "./QuadrupedJoints";
import { QuadrupedPoleSwing } from "./QuadrupedPoleSwing";
import { QuadrupedRecord } from "./QuadrupedRecord";
import { QuadrupedRideAdmission } from "./QuadrupedRideAdmission";
import { QuadrupedRideClock } from "./QuadrupedRideClock";
import { QuadrupedRidePose } from "./QuadrupedRidePose";
import { QuadrupedStridePlan } from "./QuadrupedStridePlan";
import { QuadrupedSwingChord } from "./QuadrupedSwingChord";
import { QuadrupedSwingGoal } from "./QuadrupedSwingGoal";
import { QuadrupedTail } from "./QuadrupedTail";
import type { QuadrupedTimedCues } from "./QuadrupedTimedCues";
import { QuadrupedTimedRoute } from "./QuadrupedTimedRoute";
import { refuseQuadrupedReach } from "./refuseQuadrupedReach";

/*
 * A quadruped going along a trajectory: its root on the path, its trunk rising and
 * falling and its head nodding with the stride, its four limbs stepping in the
 * gait's order, and its gait and lead changing with the speed or as the
 * trajectory's legs name them. Every kind is ridden by this one function, from its
 * species' data (`createQuadruped.species`).
 *
 * The stride's timing is the selected declared table's
 * (`AutoMovieArchetypeQuadrupedGait.timing`) at the trajectory's speed and the
 * animal's withers height, shifted by its normalized `tempo`. The source owner
 * distinguishes observed, derived and authored clocks; absolute clocks stay
 * unscaled, otherwise the table's dynamic-similarity assumption is provisional
 * as `AutoMovieArchetypeQuadrupedGait.scale` states. Each foot lands at its
 * phase of the stride, stays planted for the duty factor's share of it while
 * the body passes over, then swings forward, lifted clear of the ground and of
 * any authored pole its hoof crosses, with its carpus or hock folded; a gait
 * that states its swing height by landmark
 * (`IAutoMovieGaitTable.IGait.elevation`) lifts the toe to that point of
 * the cannon. A planted foot stays at its recorded world footprint on level
 * straight and curved legs, including signed backing and gait changes. A route
 * pause holds the hoof clock and emits no new touchdown inside its stationary
 * interval. The ride adds an instant for every landing, `leftForeOn`,
 * `rightHindOn` and so on, which a rider's rising trot or a walker's step
 * beside the animal locks to. The tack rides the trunk, so `frame("seat",
 * seconds)` is the moving support a rider sits on and `frame("hitch", seconds)`
 * the one a cart is drawn from; the species' nodding parts turn with the head.
 * A trajectory's `tailFollow` swings the tail behind the hindquarters' displayed
 * motion, the travel with the trunk's bob and the pelvis's turn
 * (`QuadrupedTail.follow`).
 *
 * The gait of each stride is the one a trajectory leg names, else the one `gait`
 * names, else the one the speed calls for at the species' change points
 * (`QuadrupedChange`), going up above a change point by the species' hysteresis
 * and coming down below it by as much, so a speed hovering at the boundary does
 * not flip the gait every stride. A change is decided at the left fore's
 * landing, the stride's start, and takes the next stride: each foot's landing
 * moves from the old gait's phase to the new one's, so a planted foot stays
 * planted, and the ride names `gait:<from>-<to>` there. A leg may name a `lead`
 * for a leaded gait, whose right lead mirrors the left; a change of lead is a
 * flying change, taken the same way and named `lead:<from>-<to>`.
 *
 * A leg's `equineFootwork` names a horse's technique
 * (`EquineFootwork.Technique`). A lateral figure turns the body off the travel
 * heading (`EquineLateral`), each planted hoof then centred between its neutral
 * points at landing and release; a jump moves the takeoff stride's landings,
 * holds the hoof clock through a ballistic flight and lifts the body over the
 * authored obstacles (`EquineJump`), naming `jumpApproach`, `jumpTakeoff`
 * (final hind liftoff), `jumpLanding` (first fore landing) and `jumpRecovery`;
 * a baulk names `baulkStop` and `baulkSettle` at its halt.
 *
 * Requested gaits and speeds are admitted before timing is read
 * (`QuadrupedRideAdmission`). Virtual landing clocks use the trajectory boundary's
 * state while their spatial samples remain held by the original plan. An
 * explicit standing departure starts with all four neutral hoof anchors, each
 * releasing for the first gait swing without a virtual pre-roll touchdown. An
 * optional authoring table is admitted and copied before planning; it supplies
 * only this ride's clocks and pose ranges.
 *
 * Limb roots remain fixed in their parent's local frame. Four unchanged foot
 * goals and cylinder/capsule soles constrain one body-root height; the gait's
 * bob is its soft preference, while the horizontal trajectory is kept. The shared
 * generic FK must reproduce every solved origin and endpoint.
 * Parameter animal: The animal, as `createQuadruped` or its kind's producer builds
 * it.
 * Parameter route: The trajectory its root follows, or a planned trajectory such as a timed
 * one (`AutoMovieArchetypeTrajectory.timed`), ridden as one leg whose strides
 * take the gait its speed calls for, or a planned trajectory with named-gait cues
 * (`AutoMovieArchetypeQuadruped.IRideCued`) whose cued intervals take the named gait; a leg may
 * name the `gait`, the `lead` and an equine technique.
 * Parameter gait: The gait of every stride whose leg names none; absent, the speed
 * chooses it.
 * Parameter table: Optional admitted authoring table, replacing only this ride's
 * gait data.
 * Returns: The ride.
 * When the animal is no quadruped's, a
 * supplied table fails AutoMovieArchetypeQuadrupedLocomotion.admit, a gait is
 * not in the selected table, a requested speed is outside its domain, the
 * trajectory is malformed, a technique is inadmissible, or its phase advance
 * exceeds representability/capacity before stride enumeration.
 * For unsupported geometry/carriage or foot goals whose
 * four fixed chains and body-floor constraint have no common root height.
 */
export function rideQuadruped<Affordance extends string, D extends string>(
  animal: AutoMovieArchetype<
    Affordance,
    D | AutoMovieArchetypeQuadrupedBody.Dimension
  >,
  route:
    | AutoMovieArchetypeQuadruped.IRideTrajectory
    | AutoMovieArchetypeTrajectory.IPlan
    | QuadrupedTimedCues.ICued,
  gait?: AutoMovieArchetypeQuadrupedGait.Gait,
  table?: AutoMovieArchetypeQuadrupedGait.ITable,
): AutoMovieArchetypeRide.IRide<
  Affordance,
  D | AutoMovieArchetypeQuadrupedBody.Dimension
> {
  /*
   * Keep the source dimensions and the solver's quadruped size.
   */
  type Dimension = D | AutoMovieArchetypeQuadrupedBody.Dimension;
  /*
   * The pose function the ride reads.
   */
  type Posed = (
    state: AutoMovieArchetypeTrajectory.IState,
    seconds: number,
  ) => AutoMovieArchetypeRide.IPose<Affordance, Dimension>;
  /*
   * One assembled stride plan, its clock, instants and pose function.
   */
  interface IAssembly {
    /*
     * The clock, with any hold.
     */
    clock: QuadrupedRideClock.IClock;
    /*
     * The stride plan.
     */
    strides: QuadrupedStridePlan.IPlan;
    /*
     * The pose function.
     */
    posed: Posed;
    /*
     * The instants the ride adds.
     */
    instants: readonly EquineFootwork.IInstant[];
  }
  /*
   * What the body is asked for at one second, before any geometry is solved.
   */
  interface IDemand {
    /*
     * The displayed placement.
     */
    placement: IAutoMovieTransform;
    /*
     * The four footprint goals.
     */
    aims: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, QuadrupedRidePose.IGoal>
    >;
    /*
     * The neck's nod, degrees.
     */
    nod: number;
    /*
     * How far the trunk sinks below its neutral height, metres.
     */
    sink: number;
  }
  /*
   * What carries the body at a second before any limb is read.
   */
  interface ICarriage {
    /*
     * The trajectory state at the second.
     */
    state: AutoMovieArchetypeTrajectory.IState;
    /*
     * The stride clock's phase.
     */
    phase: number;
    /*
     * The displayed placement.
     */
    placement: IAutoMovieTransform;
    /*
     * The trajectory state with the displayed placement.
     */
    current: AutoMovieArchetypeTrajectory.IState;
    /*
     * How far the trunk sinks below its neutral height, metres.
     */
    sink: number;
    /*
     * The neck's nod, degrees.
     */
    nod: number;
  }
  /*
   * One second's reads, kept while it is among the last read: its carriage,
   * and once read, its limbs' demands and its posed model.
   */
  interface IRecent {
    carriage: ICarriage;
    aims?: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, QuadrupedRidePose.IGoal>
    >;
    archetype?: AutoMovieArchetype<Affordance, Dimension>;
  }

  const source: AutoMovieArchetypeQuadruped.ISpecies =
    QuadrupedRecord(animal).species;
  const species: AutoMovieArchetypeQuadruped.ISpecies =
    table === undefined
      ? source
      : {
          ...source,
          table: AutoMovieArchetypeQuadrupedLocomotion.admit(table),
        };
  const dimensions: Readonly<
    Partial<Record<AutoMovieArchetypeQuadrupedBody.Dimension, number>>
  > = animal.dimensions;
  const tempo: number = dimensions.tempo ?? 0;
  const withers: number = dimensions.withersHeight!;
  const rig: ReturnType<typeof QuadrupedJoints.read> =
    QuadrupedJoints.read(animal);
  const { plan, trajectory, holds }: QuadrupedTimedRoute.IRoute =
    QuadrupedTimedRoute.of(species, route, withers, gait);
  const departure: AutoMovieArchetypeTrajectory.IState | undefined =
    QuadrupedHoofTrack.departure(
      plan,
      trajectory.startFromStanding,
      species.archetype,
    );
  QuadrupedRideAdmission.admit(
    species,
    trajectory,
    plan,
    gait,
    tempo,
    withers,
    rig,
    dimensions,
  );
  const terrain: EquineRideTerrain.ITerrain<Affordance, Dimension> =
    EquineRideTerrain.prepare(animal, species, trajectory, plan, gait, rig);
  const footwork: EquineFootwork.IPlan = terrain.footwork;
  const sit: (t: number) => number = EquineFootwork.prepareSit(footwork);
  const tuckWeight: ReturnType<typeof EquineTuck.prepareWeight> =
    EquineTuck.prepareWeight();
  const heading: (t: number) => number = EquineLateral.prepareHeading(
    footwork.lateral,
  );
  const stepOf: QuadrupedHoofTrack.StepReader =
    QuadrupedHoofTrack.prepareStep(departure);
  const ground: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined =
    terrain.ground;

  /*
   * Choose the next stride from the current route state or explicit footwork.
   */
  function decide(
    state: AutoMovieArchetypeTrajectory.IState,
    from: QuadrupedStridePlan.IStride,
  ): QuadrupedStridePlan.IStride {
    const index: number = QuadrupedRideAdmission.legIndex(plan, state.distance);
    const leg: AutoMovieArchetypeQuadruped.IRideLeg = trajectory.legs[index]!;
    if (footwork.backing.has(index))
      return { gait: "walk", lead: "left", reinBack: true };
    return {
      gait:
        leg.gait ??
        gait ??
        QuadrupedChange.called(
          species,
          state.speed,
          from.gait,
          dimensions,
          rig.limbs.leftHind[0]!.y,
        ),
      lead: leg.lead ?? "left",
    };
  }

  const slowest: AutoMovieArchetypeQuadrupedGait.Gait = species.table.order[0]!;
  const fastest: AutoMovieArchetypeQuadrupedGait.Gait =
    species.table.order[species.table.order.length - 1]!;
  const initial: QuadrupedStridePlan.IStride = {
    gait: gait ?? slowest,
    lead: "left",
  };
  const worldAnchors: boolean =
    plan.bends.length > 0 ||
    departure !== undefined ||
    footwork.lateral.length > 0 ||
    footwork.jump !== undefined ||
    trajectory.lean !== undefined ||
    trajectory.lameness !== undefined;
  const limp: AutoMovieArchetypeQuadrupedLameness.Offset | undefined =
    AutoMovieArchetypeQuadrupedLameness.prepare(
      species.archetype,
      trajectory.lameness,
      trajectory.legs,
      gait ?? fastest,
      animal.parts,
      rig.limbs,
    );
  const pose: QuadrupedRidePose.IPrepared<Affordance, Dimension> =
    QuadrupedRidePose.prepare(animal, species, rig);
  const tucks: EquineTuck.IFores = EquineTuck.fores(rig.limbs, withers);

  /*
   * Assemble the stride plan, instants and pose function, with a jump's flight
   * when it is known. A jump's trial assembly, flown without its arc, skips the
   * footing check its displayed ride must pass.
   */
  function assemble(
    moved: readonly QuadrupedStridePlan.IMoved[],
    flight?: EquineJump.IFlight,
    trial: boolean = false,
  ): IAssembly {
    const clock: QuadrupedRideClock.IClock = QuadrupedRideClock.create(
      species,
      trajectory,
      plan,
      tempo,
      withers,
      flight === undefined ? holds : [...holds, ...EquineJump.holds(flight)],
    );
    const strides: QuadrupedStridePlan.IPlan = QuadrupedStridePlan.build(
      species,
      clock,
      decide,
      initial,
      moved,
    );

    // Hoof landings and the gait, lead and technique events.
    const instants: EquineFootwork.IInstant[] = [
      ...footwork.instants,
      ...QuadrupedStridePlan.events(
        strides,
        departure !== undefined,
        footwork.slide?.contact ?? Infinity,
      ),
    ];
    const flown: EquineFlightClock.IClock = EquineFlightClock.of(
      flight,
      strides,
      animal.properties.centerOfMass,
    );
    const { takeoff, landing, pitch }: EquineFlightClock.IClock = flown;
    instants.push(...flown.instants);
    const tiltAt: ((t: number) => EquinePitch.ITilt) | undefined =
      pitch === undefined ? undefined : EquinePitch.prepareAt(pitch);
    const placeBody: ReturnType<typeof EquinePitch.preparePlace> =
      EquinePitch.preparePlace();
    const leaned: ReturnType<typeof EquinePitch.prepareLean> =
      EquinePitch.prepareLean();

    /*
     * The body's world placement: the trajectory's, turned by a lateral figure and
     * pitched and lifted through a jump.
     */
    function body(
      state: AutoMovieArchetypeTrajectory.IState,
      seconds: number,
    ): IAutoMovieTransform {
      return placeBody(
        state.placement,
        heading(seconds),
        tiltAt === undefined ? undefined : tiltAt(seconds),
      );
    }
    /*
     * Where a stance plants: the trajectory placement turned by a lateral figure
     * and moved by the jump's fore-aft shift of the limb's shoulder or hip, so
     * a hoof lands within that joint's reach.
     */
    function anchor(
      state: AutoMovieArchetypeTrajectory.IState,
      seconds: number,
      fore: boolean,
    ): IAutoMovieTransform {
      return placeBody(
        state.placement,
        heading(seconds),
        tiltAt === undefined
          ? undefined
          : {
              y: 0,
              z: EquinePitch.shift(
                tiltAt(seconds),
                rig.limbs[fore ? "leftFore" : "leftHind"][0]!,
              ),
              pitch: 0,
            },
      );
    }
    const stance: ReturnType<typeof QuadrupedHoofTrack.stances> =
      QuadrupedHoofTrack.stances(
        plan,
        clock,
        strides.secondsAt,
        plan.bends.length > 0 ||
          footwork.lateral.length > 0 ||
          pitch !== undefined
          ? anchor
          : undefined,
        EquineLateral.crossing(footwork.lateral, rig.limbs, animal.parts),
      );

    /*
     * The displayed placement: the body's, tilted by a lameness, pitched by a
     * lean and banked into a bend when asked. As a horse on a circle leans by
     * the gravitational and centripetal prediction (Pfau et al. 2012), the
     * lean-in rolls the body about its long axis on the floor by the
     * steady-turn balance of its speed and curvature; the hooves keep their
     * world footprints (a bend anchors them).
     */
    function place(
      state: AutoMovieArchetypeTrajectory.IState,
      seconds: number,
      tilt?: EquinePitch.ITilt,
    ): IAutoMovieTransform {
      const pitched: IAutoMovieTransform = leaned(
        placeBody(body(state, seconds), 0, tilt),
        (trajectory.lean?.(seconds) ?? 0) + sit(seconds),
      );
      const inward: number =
        trajectory.leanIn === true ? AutoMovieArchetypeTrajectory.lean(state) : 0;
      return inward === 0
        ? pitched
        : AutoMovieArchetypeTrajectory.banked(
            { ...state, placement: pitched },
            inward,
          );
    }
    /*
     * The trajectory state at a second with the displayed placement.
     */
    function shown(seconds: number): AutoMovieArchetypeTrajectory.IState {
      const state: AutoMovieArchetypeTrajectory.IState = plan.at(seconds);
      return { ...state, placement: place(state, seconds) };
    }

    // A swing lifts over the poles its hoof crosses, read once per swing where the footing has poles (`QuadrupedPoleSwing`).
    const crossings: QuadrupedPoleSwing.Crossings | undefined = trial
      ? undefined
      : QuadrupedPoleSwing.crossings(ground, animal.parts, shown);

    /*
     * The hindquarters' displayed world frame at a second: the displayed
     * placement moved by the hindquarters' motion from the neutral model, read
     * without solving a limb (`QuadrupedRidePose.IPrepared.quarters`), so the
     * trunk's bob and the pelvis's turn carry it as they carry the tail.
     */
    function quarters(seconds: number): IAutoMovieTransform {
      const asked: IDemand = demand(plan.at(seconds), seconds);
      let motion: AutoMovieArchetypeFrame.IMotion;
      try {
        motion = pose.quarters(asked.aims, asked.nod, -asked.sink);
      } catch (error) {
        throw refuseQuadrupedReach(species.archetype, seconds, error);
      }
      return AutoMovieArchetypeFrame.compose(asked.placement, {
        translation: motion.translation,
        rotation: motion.rotation,
        scale: { ...AutoMovieArchetypeFrame.UNIT },
      });
    }
    // The tail follows through behind the hindquarters' displayed frame when the trajectory asks (`QuadrupedTail.follow`), prepared once at its first read, since its knots read the hindquarters through the whole ride; the preparation is a function of the ride alone, so reads in any order see the same tail. A jump's trial reads no tail.
    let following:
      | { tail: QuadrupedTail.Follow<Affordance, Dimension> | undefined }
      | undefined;
    function tail(): QuadrupedTail.Follow<Affordance, Dimension> | undefined {
      if (trajectory.tailFollow !== true || trial) return undefined;
      following ??= {
        tail: QuadrupedTail.follow(animal, species, quarters, plan.duration),
      };
      return following.tail;
    }

    /*
     * Read the trajectory and derive the four current footprint demands before any
     * geometry sharing.
     */
    function demand(
      state: AutoMovieArchetypeTrajectory.IState,
      seconds: number,
    ): IDemand {
      const carried: ICarriage = carriage(state, seconds);
      return {
        placement: carried.placement,
        aims: aims(carried, seconds),
        nod: carried.nod,
        sink: carried.sink,
      };
    }

    /*
     * What carries the body at a second before any limb is read, all closed
     * forms of the trajectory and the stride clock: the stride's phase, the
     * displayed placement, the trunk's sink and the neck's nod.
     */
    function carriage(
      state: AutoMovieArchetypeTrajectory.IState,
      seconds: number,
    ): ICarriage {
      const phase: number = strides.phaseAt(seconds);
      const now: AutoMovieArchetypeQuadrupedGait.Gait = strides.strideOf(
        Math.floor(phase),
      ).gait;
      const timing: AutoMovieArchetypeQuadrupedGait.ITiming = clock.timing(
        now,
        seconds,
      );
      const lame: AutoMovieArchetypeQuadrupedLameness.IOffset | undefined =
        limp?.(strides, phase, timing);
      const placement: IAutoMovieTransform = place(state, seconds, lame?.tilt);
      const current: AutoMovieArchetypeTrajectory.IState = { ...state, placement };
      const going: number = Math.min(
        1,
        state.speed /
          AutoMovieArchetypeQuadrupedGait.range(species, now, withers).minimum,
      );

      // The trunk sinks as many times a stride as the gait has beats.
      const sink: number =
        ((going *
          AutoMovieArchetypeQuadrupedGait.of(species, now).bob *
          withers) /
          2) *
        (1 -
          Math.cos(
            2 * Math.PI * AutoMovieArchetypeQuadrupedGait.BEATS[now] * phase,
          ));
      // The neck and the head, with the tack the species names as riding them, pitch about the neck's root, timed to the footfalls as declared.
      const nod: number =
        going *
          AutoMovieArchetypeQuadrupedMotion.prepareNod(
            species,
            strides.strideOf(Math.floor(phase)),
            timing.duty,
          )(phase) +
        (lame?.nod ?? 0);
      return { state, phase, placement, current, sink, nod };
    }

    /*
     * The four footprint demands at a second, from its carriage.
     */
    function aims(
      carrying: ICarriage,
      seconds: number,
    ): Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, QuadrupedRidePose.IGoal>
    > {
      const { state, phase, placement, current }: ICarriage = carrying;
      const goals: Map<
        AutoMovieArchetypeQuadrupedBody.Limb,
        QuadrupedRidePose.IGoal
      > = new Map();
      for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
        const fore: boolean = limb.endsWith("Fore");
        const rest: readonly IAutoMovieVector3[] = rig.limbs[limb];

        // The stance this foot is in or has just left, and the next one it swings to.
        const m: number = strides.latest(limb, phase);
        const landed: number = strides.landing(limb, m);
        const coming: number = strides.landing(limb, m + 1);
        const which: AutoMovieArchetypeQuadrupedGait.IGait =
          AutoMovieArchetypeQuadrupedGait.of(species, strides.strideOf(m).gait);
        // A swing's lift and fold are its own stride's, the share of them called for by the speed against that stride's gait: read against the gait the body changes to, the share would jump where the body's stride changes mid-swing, folding the swinging limb at once and dropping the trunk the root's reach holds.
        const swinging: number = Math.min(
          1,
          state.speed /
            AutoMovieArchetypeQuadrupedGait.range(
              species,
              strides.strideOf(m).gait,
              withers,
            ).minimum,
        );
        const step: QuadrupedSwingGoal.Step = stepOf(
          phase,
          landed,
          coming,
          stance(landed, strides.strideOf(m), fore),
        );
        const following: QuadrupedHoofTrack.IStance | undefined = step.planted
          ? undefined
          : stance(coming, strides.strideOf(m + 1), fore);

        // A swing in the jump's flight is carried by the flying body from its own liftoff; a jump admits no lameness, so `place` needs no tilt there.
        const carried: boolean =
          !step.planted &&
          EquineFlightClock.carries(flight, landed + step.from.duty, coming);
        const off: number = strides.secondsAt(landed + step.from.duty);
        const on: number = strides.secondsAt(coming);
        // How far the hoof's leg caps the body's height (`QuadrupedRidePose.IGoal.load`): wholly while planted, since a hoof on the ground cannot leave it before lift-off whatever its ground reaction, and over the swing as far as the hoof still rests on the ground (`QuadrupedSwingChord.weight`, nil at both ends), so the swing leg adapts to the body the planted legs carry and the cap eases continuously at lift-off and touchdown.
        const load: number = step.planted
          ? 1
          : 1 - swinging * QuadrupedSwingChord.weight(step.along);
        const goal: QuadrupedRidePose.IGoal = QuadrupedSwingGoal.of({
          limb,
          index: m,
          gait: which,
          withers,
          rest,
          step,
          following,
          worldAnchors,
          ground,
          trial,
          clear: terrain.clear[limb],
          carried,
          shown,
          current,
          off,
          on,
          going: swinging,
          load,
          crossings,
        });
        goals.set(
          limb,
          carried
            ? tucks[limb](
                goal,
                tuckWeight(seconds, off, takeoff, landing, on, fore),
              )
            : terrain.goal[limb](seconds, goal, placement),
        );
      }
      return {
        leftFore: goals.get("leftFore")!,
        rightFore: goals.get("rightFore")!,
        leftHind: goals.get("leftHind")!,
        rightHind: goals.get("rightHind")!,
      };
    }

    /*
     * The seconds read last, each with its carriage and, once read, its four
     * limbs' demands and its posed model. A consumer reads one sample's
     * placement, contact frames and model in turn, as a rider reads the seat,
     * the reins and the stirrups at each of its own samples; each of those
     * reads then solves the sample once. An entry is a pure function of its
     * second (every caller passes the plan's state at it), so reads in any
     * order see the same values.
     */
    const recent: Map<number, IRecent> = new Map();
    function read(
      state: AutoMovieArchetypeTrajectory.IState,
      seconds: number,
    ): IRecent {
      const known: IRecent | undefined =
        recent.get(seconds);
      if (known !== undefined) return known;
      const entry: IRecent = {
        carriage: carriage(state, seconds),
      };
      recent.set(seconds, entry);
      if (recent.size > RECENT) recent.delete(recent.keys().next().value!);
      return entry;
    }

    /*
     * The pose at a second, its limbs solved only when a contact or the model
     * is read, and its model posed only when read.
     */
    const posed: Posed = (
      state: AutoMovieArchetypeTrajectory.IState,
      seconds: number,
    ): AutoMovieArchetypeRide.IPose<Affordance, Dimension> => {
      const entry: IRecent = read(state, seconds);
      const { placement, nod, sink }: ICarriage = entry.carriage;
      function goals(): Readonly<
        Record<AutoMovieArchetypeQuadrupedBody.Limb, QuadrupedRidePose.IGoal>
      > {
        entry.aims ??= aims(entry.carriage, seconds);
        return entry.aims;
      }
      return {
        // The whole model is posed only when it is read: a contact's frame
        // reads its carrier's chain alone (`QuadrupedRidePose.IPrepared.frame`).
        get archetype(): AutoMovieArchetype<Affordance, Dimension> {
          if (entry.archetype !== undefined) return entry.archetype;
          let archetype: AutoMovieArchetype<Affordance, Dimension>;
          try {
            archetype = pose.sample(goals(), nod, -sink);
          } catch (error) {
            throw refuseQuadrupedReach(species.archetype, seconds, error);
          }
          const follow:
            | QuadrupedTail.Follow<Affordance, Dimension>
            | undefined = tail();
          if (follow !== undefined)
            archetype = follow(archetype, placement, seconds);
          archetype = terrain.tail(archetype, placement);
          if (!trial) ground?.verify(archetype, placement);
          entry.archetype = archetype;
          return archetype;
        },
        placement: AutoMovieArchetypeFrame.copy(placement),
        frame: (id: Affordance): IAutoMovieTransform | undefined => {
          try {
            return pose.frame(goals(), nod, -sink, id);
          } catch (error) {
            throw refuseQuadrupedReach(species.archetype, seconds, error);
          }
        },
      };
    };
    return { clock, strides, posed, instants };
  }

  let assembly: IAssembly = assemble([]);
  if (footwork.jump !== undefined) {
    const flight: EquineJump.IFlight = planEquineFlight(
      species.archetype,
      footwork.jump,
      plan,
      (
        moved: readonly QuadrupedStridePlan.IMoved[],
        trying: EquineJump.IFlight | undefined,
      ): EquineJump.ITrial => {
        const trial: IAssembly = assemble(moved, trying, true);
        return trialEquineFlight(
          trial.strides,
          trial.clock,
          trial.posed,
          plan,
          animal.properties.centerOfMass,
        );
      },
    );
    assembly = assemble(flight.moved, flight);
  }
  return AutoMovieArchetypeRide.along(
    animal,
    plan,
    assembly.posed,
    assembly.instants,
  );
}

/*
 * How many of the seconds read last a ride keeps solved: a sample's own reads
 * (placement, each contact frame, the model) and a few neighbours a consumer
 * reads around it, such as a rate's two ends; a bounded list, so a whole take
 * read in order keeps no more than this.
 */
const RECENT: number = 8;
