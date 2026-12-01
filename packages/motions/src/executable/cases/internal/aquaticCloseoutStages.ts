import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineValidation,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieComposition,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionHumanAquatic,
  IAutoMovieMotionHumanBikeTransfer,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanRide } from "../../../next/AutoMovieMotionHumanRide";
import { AutoMovieMotionHumanSwim } from "../../../next/AutoMovieMotionHumanSwim";
import { AutoMovieMotionHumanObject } from "../../../perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanPerformance } from "../../../perform/AutoMovieMotionHumanPerformance";
import { HumanRide } from "../../../lexicon/internal/HumanRide";

/*
 * The integrated aquatic closeout stagings of #3803, each one take through
 * the public chain and performance, shared by the capture cases and the
 * closeout test so both read the same take. The craft, fin, bicycle, helmet
 * and rack models and the bicycle's trajectory come in a kit (`IKit`): no product
 * package depends on `archetypes`, so a host that may, such as the test,
 * supplies the stock archetypes:
 *
 * - `crew`: two rowers at the bow and stroke stations of one double scull
 *   gliding along +Z, the bow a tenth of a stroke ahead on the same film clock.
 * - `craft`: a kneeling canoeist and a seated kayaker on separate moving hulls.
 * - `sail`: a helm and a crew tacking one dinghy.
 * - `dive`: a duck dive from the surface and its ascent.
 * - `triathlon`: one athlete swims, stands out of the shallows, walks to a
 *   racked bicycle, wheels it, mounts past the mount line, rides a trajectory,
 *   dismounts short of the dismount line and runs off.
 */
export namespace aquaticCloseoutStages {
  /** The water plane of the open-water stagings, world metres. */
  export const WATER: number = 0.5;

  /** The scull's glide speed, metres per second. */
  export const GLIDE: number = 4;

  /** The bow rower's phase lead, a share of one stroke. */
  export const BOW_PHASE: number = 0.1;

  /** A rack's top height, where the helmet rests, metres. */
  export const RACK: number = 0.9;

  /** The models and the bicycle trajectory reader the stagings place. */
  export interface IKit {
    /** A double scull with bow and stroke stations. */
    scull: IAutoMovieMotionHumanObject.IModel;

    /** A canoe with a `floor`. */
    canoe: IAutoMovieMotionHumanObject.IModel;

    /** A kayak with a `seat`. */
    kayak: IAutoMovieMotionHumanObject.IModel;

    /** A dinghy with helm and crew decks, boom, rudder and sheet. */
    dinghy: IAutoMovieMotionHumanObject.IModel;

    /**
     * A full-foot swim fin: its local origin at the pocket's heel, `+Y` up and
     * `+Z` toward the blade, its `wear` socket at the ankle and its `blade`
     * with width and depth.
     */
    fin: IAutoMovieMotionHumanObject.IModel;

    /** A bicycle with a saddle, grips and pedals. */
    bicycle: IAutoMovieMotionHumanObject.IModel;

    /** A cycling helmet with its `hold` and `wear` sites. */
    helmet: IAutoMovieMotionHumanObject.IModel;

    /** A rack whose top holds the helmet at `RACK` metres. */
    rack: IAutoMovieMotionHumanObject.IModel;

    /**
     * The bicycle ridden or wheeled along a trajectory.
     *
     * @param trajectory The trajectory from its start.
     * @returns Its reader on the trajectory's own clock.
     */
    ride(trajectory: ITrajectory): IRide;
  }

  /** The authored trajectory supplied to the vehicle planner. */
  export type ITrajectory = IAutoMovieMotionTrajectory.ITrajectory;

  /** A trajectory's reader on its own clock, held at its ends outside it. */
  export interface IRide {
    /** The trajectory's length, seconds. */
    duration: number;

    /**
     * The bicycle at a trajectory second.
     *
     * @param seconds Seconds from the trajectory's start.
     * @returns Its placement, articulation state and contact frames.
     */
    at(seconds: number): ISample;
  }

  /** The bicycle at one trajectory second. */
  export interface ISample {
    /** Its world placement. */
    placement: IAutoMovieTransform;

    /** Its articulations' travels. */
    state: Readonly<Partial<Record<string, number>>>;

    /**
     * A contact's world frame.
     *
     * @param id The affordance id.
     * @returns Its frame.
     */
    contact(id: string): IAutoMovieTransform;
  }

  /*
   * Two rowers on one double scull gliding at `GLIDE`: the shell's trajectory is
   * one rigid track both stations read.
   */
  export function crew(
    body: IAutoMovieMotionHumanBody,
    seed: string,
    kit: IKit,
  ): AutoMovieMotionHumanPerformance {
    const scull: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "scull",
      kit.scull,
      { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
      (seconds: number): IAutoMovieRigidTransform => glide(seconds, GLIDE),
    );
    return new AutoMovieMotionHumanPerformance({
      seed,
      laws: [AutoMovieMotionHumanSwim.aquatic],
      performers: STATIONS.map(
        (station: Station): IAutoMovieMotionHumanPerformer => ({
          subject: station,
          body,
          at: site(kit.scull, `${station}Seat`),
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        }),
      ),
      props: [scull],
      composition: {
        type: "parallel",
        parts: STATIONS.map(
          (station: Station): IAutoMovieComposition =>
            AutoMovieMotionHumanChain.subject(station).registered(
              "aquatic",
              {
                kind: "doubleScull",
                station,
                support: "scull",
                water: 0,
                phase: station === "bow" ? BOW_PHASE : 0,
              },
              `${station}/row`,
            ).node,
        ),
      },
    });
  }

  /*
   * A kneeling canoeist and a seated kayaker, each on its own hull moving at
   * the paddling glide.
   */
  export function craft(
    body: IAutoMovieMotionHumanBody,
    seed: string,
    kit: IKit,
  ): AutoMovieMotionHumanPerformance {
    const kayakSeat: IAutoMovieVector3 = site(kit.kayak, "seat");
    return new AutoMovieMotionHumanPerformance({
      seed,
      laws: [AutoMovieMotionHumanSwim.aquatic],
      performers: [
        {
          subject: "canoeist",
          body,
          at: site(kit.canoe, "floor"),
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "kayaker",
          body,
          at: { ...kayakSeat, x: kayakSeat.x + 3 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [
        AutoMovieMotionHumanObject.prop(
          "canoe",
          kit.canoe,
          { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
          (seconds: number): IAutoMovieRigidTransform => glide(seconds, 1.5),
        ),
        AutoMovieMotionHumanObject.prop(
          "kayak",
          kit.kayak,
          { at: { x: 3, y: 0, z: 0 }, yaw: 0 },
          (seconds: number): IAutoMovieRigidTransform =>
            glide(seconds, 2, { x: 3, y: 0, z: 0 }),
        ),
      ],
      composition: {
        type: "parallel",
        parts: [
          AutoMovieMotionHumanChain.subject("canoeist").registered(
            "aquatic",
            { kind: "canoeStroke", support: "canoe", side: "right", water: 0 },
            "canoe/stroke",
          ).node,
          AutoMovieMotionHumanChain.subject("kayaker").registered(
            "aquatic",
            { kind: "kayakStroke", support: "kayak", water: 0 },
            "kayak/stroke",
          ).node,
        ],
      },
    });
  }

  /*
   * A helm on the tiller extension and a crew tack one dinghy; the helm
   * drives the boom and rudder. Nobody holds the main sheet. On a
   * centre-mainsheet dinghy it is the helm's forward hand's control, and the
   * crew's are the jib sheets, which the dinghy does not model. Its tail
   * cannot reach the crew: it leads up from a floor block 0.85 m aft of the
   * crew deck. This forward-facing helm cannot take it together with the
   * extension either, since the extension's grip lies behind the hips.
   */
  export function sail(
    body: IAutoMovieMotionHumanBody,
    seed: string,
    kit: IKit,
  ): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed,
      laws: [AutoMovieMotionHumanSwim.aquatic],
      performers: [
        {
          subject: "helm",
          body,
          at: site(kit.dinghy, "helmDeck"),
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "crew",
          body,
          at: site(kit.dinghy, "crewDeck"),
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [
        AutoMovieMotionHumanObject.prop(
          "dinghy",
          kit.dinghy,
          { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
          (seconds: number): IAutoMovieRigidTransform => glide(seconds, 1.2),
        ),
      ],
      composition: {
        type: "parallel",
        parts: [
          AutoMovieMotionHumanChain.subject("helm").registered(
            "aquatic",
            {
              kind: "sailTack",
              role: "helm",
              support: "dinghy",
              // The extension's own handle; `tillerEnd` is the joint it swings on.
              leftGrip: "tiller",
              boom: "boom",
              rudder: "rudder",
              water: 0,
            },
            "helm/tack",
          ).node,
          AutoMovieMotionHumanChain.subject("crew").registered(
            "aquatic",
            {
              kind: "sailTack",
              role: "crew",
              support: "dinghy",
              water: 0,
            },
            "crew/tack",
          ).node,
        ],
      },
    });
  }

  /*
   * A duck dive from the surface to the authored depth and its ascent, a fin
   * worn on each foot from the film's start: the dive reads the left fin's
   * blade (`IAutoMovieMotionHumanAquatic.IParams.prop`).
   */
  export function dive(
    body: IAutoMovieMotionHumanBody,
    seed: string,
    kit: IKit,
  ): AutoMovieMotionHumanPerformance {
    // The foot bone's frame is the world's at rest with its origin at the
    // ankle, so the fin stands unturned, its toe ahead, with its `wear`
    // socket on the ankle.
    const wear: IAutoMovieVector3 = site(kit.fin, "wear");
    function fin(side: AutoMovieHumanSide): IAutoMovieMotionHumanProp {
      return {
        ...AutoMovieMotionHumanObject.prop(`${side}Fin`, kit.fin, {
          at: { x: 0, y: WATER, z: 0 },
          yaw: 0,
        }),
        worn: {
          subject: "diver",
          bone: `${side}Foot`,
          offset: {
            position: AutoMovieEngineVector3.scale(wear, -1),
            rotation: AutoMovieEngineQuaternion.identity(),
          },
        },
      };
    }
    return new AutoMovieMotionHumanPerformance({
      seed,
      laws: [AutoMovieMotionHumanSwim.aquatic],
      performers: [
        {
          subject: "diver",
          body,
          at: { x: 0, y: WATER, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [fin("left"), fin("right")],
      composition: AutoMovieMotionHumanChain.subject("diver").registered(
        "aquatic",
        { kind: "duckDive", water: WATER, depth: 2, prop: "leftFin" },
        "dive",
      ).node,
    });
  }

  /** The triathlon take and the trajectory seconds it was staged on. */
  export interface ITriathlon {
    /** The take. */
    performance: AutoMovieMotionHumanPerformance;

    /** Film second the athlete starts wheeling the bicycle. */
    guide: number;

    /** Film second the ridden trajectory starts. */
    road: number;

    /** The wheeled trajectory's length, seconds. */
    wheeled: number;

    /** The ridden trajectory's length, seconds. */
    ridden: number;

    /** Film second the athlete starts wheeling the bicycle back to its rack. */
    rerack: number;

    /** The reracking trajectory's length, seconds. */
    reracked: number;

    /** Where the helmet rests on the second rack after the release, metres. */
    racked: IAutoMovieVector3;

    /** The mount line, in the trajectory frame. */
    mount: IAutoMovieMotionHumanBikeTransfer.ILine;

    /** The dismount line, in the trajectory frame. */
    dismount: IAutoMovieMotionHumanBikeTransfer.ILine;
  }

  /*
   * One athlete from the swim to the run with one bicycle and one helmet. The
   * athlete takes the helmet off the first rack and puts it on, unracks the
   * bicycle by wheeling it out, rides, wheels it to the second rack, takes the
   * helmet off and leaves it on that rack, then runs. The racks are coarse
   * fixed tops: no law binds a bicycle to a rack, so unracking and reracking
   * are the wheeled runs from and to a rack's place. With `stop`, the
   * athlete's wheeling halts once midway for a second and then goes on to the
   * same place, a handling variation ending in the same scene state.
   *
   * The bicycle's three trajectories start where the athlete's wheeling, riding
   * and reracking start, so the take is staged four times on the same chain,
   * each pass finding the next start. A pass composes the chain only up to
   * the action whose start it finds: a take plans every action it composes,
   * and the actions after that start would be planned against a trajectory not
   * yet placed (the first pass would mount a bicycle still at its rack).
   * Nothing the athlete does before an action reads the bicycle's later
   * trajectory, so each pass keeps the starts the one before found. Each trajectory
   * continues the articulations the one before left (`continuing`), so the
   * wheels and the crank stay as they stopped through the mount and the
   * dismount at the trajectories' ends.
   */
  export function triathlon(
    body: IAutoMovieMotionHumanBody,
    seed: string,
    kit: IKit,
    stop: boolean = false,
  ): ITriathlon {
    const rack: IAutoMovieVector3 = { x: 0, y: 0, z: 1.5 };
    const wheeling: IRide = kit.ride({
      start: { x: rack.x, z: rack.z, heading: 0 },
      cruise: 1.4,
      acceleration: 0.8,
      deceleration: 0.8,
      legs: stop
        ? [
            { kind: "straight", length: 1.5, pause: 1 },
            { kind: "straight", length: 1.5 },
          ]
        : [{ kind: "straight", length: 3 }],
      ...(stop ? { speeds: [0, 0] } : {}),
    });
    const parked: IAutoMovieTransform = wheeling.at(
      wheeling.duration,
    ).placement;
    const riding: IRide = kit.ride({
      start: {
        x: parked.translation.x,
        z: parked.translation.z,
        heading: heading(parked.rotation),
      },
      cruise: 4,
      acceleration: 1,
      deceleration: 1,
      // A half-second easement at cruise keeps curvature and lean rate
      // continuous at each end of the bend.
      transition: 2,
      easement: "bloss",
      legs: [
        { kind: "straight", length: 10 },
        { kind: "turn", radius: 10, angle: 20 },
        { kind: "straight", length: 6 },
      ],
    });
    const finish: IAutoMovieTransform = riding.at(riding.duration).placement;
    const reracking: IRide = kit.ride({
      start: {
        x: finish.translation.x,
        z: finish.translation.z,
        heading: heading(finish.rotation),
      },
      cruise: 1.4,
      acceleration: 0.8,
      deceleration: 0.8,
      legs: [{ kind: "straight", length: 3 }],
    });
    const home: IAutoMovieTransform = reracking.at(
      reracking.duration,
    ).placement;
    const mount: IAutoMovieMotionHumanBikeTransfer.ILine = line(parked, -0.8);
    const dismount: IAutoMovieMotionHumanBikeTransfer.ILine = line(finish, 1);
    const ahead: IAutoMovieVector3 = along(home, 6, 0.8);

    // The coarse racks stand to the athlete's left of each bicycle place,
    // their tops at the helmet's resting height.
    const first: IAutoMovieVector3 = { x: rack.x + 1.2, y: 0, z: rack.z - 0.2 };
    const second: IAutoMovieVector3 = along(home, -0.2, 1.2);
    const lifted: IAutoMovieVector3 = { ...first, y: RACK };
    // The helmet is left on the second rack's near corner, within reach of a
    // standing arm: the reracking leaves the athlete about 0.26 m to the
    // bicycle's left and 0.18 m ahead of its place, the top's middle lies
    // 0.85 m from her left shoulder, and a put down neither bends nor steps.
    // The top (1.2 by 0.635 m) spans 0.6 to 1.8 m to the bicycle's left and
    // 0.52 m behind to 0.12 m ahead of its place.
    const racked: IAutoMovieVector3 = { ...along(home, -0.05, 0.75), y: RACK };

    const continued: ReturnType<typeof continuing> = continuing(kit.bicycle);
    const wheeled: ISample["state"] = wheeling.at(wheeling.duration).state;
    const ridden: ISample["state"] = riding.at(riding.duration).state;

    function take(
      guide: number,
      road: number,
      back: number,
      until?: "guide" | "road" | "rerack",
    ): AutoMovieMotionHumanPerformance {
      // Each trajectory holds its start before it begins and its end after it,
      // and continues the articulations the trajectories before it left.
      function shown(seconds: number): ISample {
        return seconds < road
          ? wheeling.at(seconds - guide)
          : seconds < back
            ? continued(riding.at(seconds - road), [wheeled])
            : continued(reracking.at(seconds - back), [wheeled, ridden]);
      }
      const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
        "bike",
        kit.bicycle,
        { at: rack, yaw: 0 },
        (seconds: number): IAutoMovieRigidTransform => {
          const placement: IAutoMovieTransform = shown(seconds).placement;
          return {
            position: placement.translation,
            rotation: placement.rotation,
          };
        },
        (id: string, seconds: number): IAutoMovieTransform =>
          shown(seconds).contact(id),
        Object.keys(wheeling.at(0).state).map(
          (articulation: string): IAutoMovieMotionHumanProp.ITrack => ({
            articulation,
            start: 0,
            travel: (seconds: number): number =>
              shown(seconds).state[articulation] ?? 0,
          }),
        ),
      );
      return new AutoMovieMotionHumanPerformance({
        seed,
        laws: [
          AutoMovieMotionHumanSwim.aquatic,
          AutoMovieMotionHumanRide.bikeGuide,
          AutoMovieMotionHumanRide.bikeTransfer,
          HumanRide.ride,
        ],
        performers: [
          {
            subject: "athlete",
            body,
            at: { x: 0.6, y: 0, z: -6 },
            yaw: 0,
            proficiency: { type: "level", level: "trained" },
          },
        ],
        props: [
          prop,
          AutoMovieMotionHumanObject.prop("rackA", kit.rack, {
            at: first,
            yaw: 0,
            fixed: true,
          }),
          AutoMovieMotionHumanObject.prop("rackB", kit.rack, {
            at: second,
            yaw: heading(home.rotation),
            fixed: true,
          }),
          AutoMovieMotionHumanObject.prop("helmet", kit.helmet, {
            at: lifted,
            yaw: 0,
          }),
        ],
        composition: chain(until).node,
      });
    }

    // The athlete's chain, up to the action a pass finds the start of.
    function chain(
      until?: "guide" | "road" | "rerack",
    ): AutoMovieMotionHumanChain {
      let athlete: AutoMovieMotionHumanChain =
        AutoMovieMotionHumanChain.subject("athlete")
          .swim({ kind: "frontCrawl", count: 2, water: WATER }, "swim")
          .registered("aquatic", { kind: "waterExit", water: WATER }, "exit")
          .walk(
            { to: { x: rack.x + 0.6, y: 0, z: rack.z - 0.2 }, face: 0 },
            "approach",
          )
          .pickUp(
            { prop: "helmet", handle: "hold", hand: "left" },
            "helmetTake",
          )
          .dress({ item: "hat", prop: "helmet", hand: "left" }, "helmetOn")
          .registered(
            "bikeGuide",
            { on: "bike", side: "left", duration: wheeling.duration + 0.5 },
            "guide",
          );
      if (until === "guide") return athlete;
      athlete = athlete
        .registered(
          "bikeTransfer",
          { on: "bike", mode: "mount", line: mount },
          "mount",
        )
        .registered(
          "ride",
          {
            on: "bike",
            duration: riding.duration,
            seat: "saddle",
            hands: { left: "leftGrip", right: "rightGrip" },
            feet: { left: "leftPedal", right: "rightPedal" },
          },
          "road",
        );
      if (until === "road") return athlete;
      athlete = athlete
        .registered(
          "bikeTransfer",
          { on: "bike", mode: "dismount", line: dismount },
          "dismount",
        )
        .registered(
          "bikeGuide",
          { on: "bike", side: "left", duration: reracking.duration + 0.5 },
          "rerack",
        );
      if (until === "rerack") return athlete;
      return (
        athlete
          // A later grip ends the helmet's worn span, so the same hand takes
          // it off the head before leaving it on the second rack.
          .pickUp({ prop: "helmet", handle: "hold", hand: "left" }, "helmetOff")
          .putDown(
            { type: "world", prop: "helmet", hand: "left", to: racked },
            "helmetDown",
          )
          .run({ to: ahead }, "run")
      );
    }

    // Parked: find the wheeling start. Wheeled: find the riding start.
    // Ridden: find the reracking start.
    const late: number = 1e6;
    const guide: number = take(late, late, late, "guide").instant({
      of: "guide",
      event: "start",
    });
    const road: number = take(guide, late, late, "road").instant({
      of: "road",
      event: "start",
    });
    const rerack: number = take(guide, road, late, "rerack").instant({
      of: "rerack",
      event: "start",
    });
    return {
      performance: take(guide, road, rerack),
      guide,
      road,
      wheeled: wheeling.duration,
      ridden: riding.duration,
      rerack,
      reracked: reracking.duration,
      racked,
      mount,
      dismount,
    };
  }

  /** Every closeout take, each built once for one body. */
  export interface ITakes {
    /** The same-clock crew on one double scull. */
    crew: AutoMovieMotionHumanPerformance;

    /** The canoeist and the kayaker. */
    craft: AutoMovieMotionHumanPerformance;

    /** The helm and crew tacking one dinghy. */
    sail: AutoMovieMotionHumanPerformance;

    /** The duck dive. */
    dive: AutoMovieMotionHumanPerformance;

    /** The full triathlon. */
    triathlon: ITriathlon;
  }

  /*
   * Build every closeout take once, so a test's assertions and the capture
   * cases' verdicts judge the same take objects.
   * Parameter body: The performers' body.
   * Parameter kit: The stock models and bicycle trajectory reader.
   * Parameter seed: The seed stem; each take adds its own name.
   * Returns: The takes.
   */
  export function takes(
    body: IAutoMovieMotionHumanBody,
    kit: IKit,
    seed: string,
  ): ITakes {
    return {
      crew: crew(body, `${seed}-crew`, kit),
      craft: craft(body, `${seed}-craft`, kit),
      sail: sail(body, `${seed}-sail`, kit),
      dive: dive(body, `${seed}-dive`, kit),
      triathlon: triathlon(body, `${seed}-triathlon`, kit),
    };
  }
}

type Station = IAutoMovieMotionHumanAquatic.Station;
const STATIONS: readonly Station[] = ["bow", "stroke"];

// A hull gliding along +Z from `from`.
function glide(
  seconds: number,
  speed: number,
  from: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
): IAutoMovieRigidTransform {
  return {
    position: {
      x: from.x,
      y: from.y,
      z: from.z + speed * Math.max(0, seconds),
    },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
}

// A trajectory's samples continuing the articulation travels the trajectories before it
// left: each travel added to theirs, a knob of one full turn (a wheel's spin)
// wrapped into its range as the trajectory itself reports it, and each contact read
// from the model at that state and carried by the trajectory's placement.
function continuing(
  model: IAutoMovieMotionHumanObject.IModel,
): (
  sample: aquaticCloseoutStages.ISample,
  before: readonly aquaticCloseoutStages.ISample["state"][],
) => aquaticCloseoutStages.ISample {
  const turns: Map<string, number> = new Map();
  for (const affordance of model.affordances ?? []) {
    const range: ReturnType<
      typeof AutoMovieEngineValidation.affordanceTravelRange
    > = AutoMovieEngineValidation.affordanceTravelRange(affordance);
    if (
      affordance.kind === "knob" &&
      range.minimum !== null &&
      range.maximum !== null &&
      range.maximum - range.minimum === 360
    )
      turns.set(affordance.id, range.minimum);
  }
  const reader: IAutoMovieMotionHumanProp["articulateSite"] =
    model.prepareArticulateSite?.();
  return (
    sample: aquaticCloseoutStages.ISample,
    before: readonly aquaticCloseoutStages.ISample["state"][],
  ): aquaticCloseoutStages.ISample => {
    if (before.length === 0) return sample;
    const state: Record<string, number> = {};
    for (const [id, travel] of Object.entries(sample.state)) {
      const sum: number = before.reduce(
        (total: number, left: aquaticCloseoutStages.ISample["state"]): number =>
          total + (left[id] ?? 0),
        travel ?? 0,
      );
      const least: number | undefined = turns.get(id);
      state[id] =
        least === undefined
          ? sum
          : least + ((((sum - least) % 360) + 360) % 360);
    }
    return {
      placement: sample.placement,
      state,
      contact: (id: string): IAutoMovieTransform => {
        const local: IAutoMovieTransform | undefined = (
          reader?.(id, state) ??
          model
            .articulate?.(state)
            .affordances?.find(
              (a: IAutoMovieAffordance): boolean => a.id === id,
            )
        )?.frame;
        if (local === undefined) return sample.contact(id);
        return {
          translation: AutoMovieEngineVector3.add(
            sample.placement.translation,
            AutoMovieEngineQuaternion.rotateVector(
              sample.placement.rotation,
              local.translation,
            ),
          ),
          rotation: AutoMovieEngineQuaternion.multiply(
            sample.placement.rotation,
            local.rotation,
          ),
          scale: local.scale,
        };
      },
    };
  };
}

// A model's named site in its own space: the stand point on a hull placed at
// the origin.
function site(
  model: IAutoMovieMotionHumanObject.IModel,
  id: string,
): IAutoMovieVector3 {
  return (model.affordances ?? []).find(
    (affordance: IAutoMovieAffordance): boolean => affordance.id === id,
  )!.frame.translation;
}

// A rotation's heading about +Y, degrees: where it turns +Z.
function heading(rotation: IAutoMovieTransform["rotation"]): number {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    { x: 0, y: 0, z: 1 },
  );
  return (Math.atan2(forward.x, forward.z) * 180) / Math.PI;
}

// A point `forward` metres ahead of a placement and `side` metres to its left.
function along(
  placement: IAutoMovieTransform,
  forward: number,
  side: number,
): IAutoMovieVector3 {
  const yaw: number = (heading(placement.rotation) * Math.PI) / 180;
  return {
    x: placement.translation.x + Math.sin(yaw) * forward + Math.cos(yaw) * side,
    y: 0,
    z: placement.translation.z + Math.cos(yaw) * forward - Math.sin(yaw) * side,
  };
}

// A race line across the trajectory `forward` metres ahead of a placement.
function line(
  placement: IAutoMovieTransform,
  forward: number,
): IAutoMovieMotionHumanBikeTransfer.ILine {
  const at: IAutoMovieVector3 = along(placement, forward, 0);
  return { x: at.x, z: at.z, heading: heading(placement.rotation) };
}
