import { AutoMovieCompiler } from "@automovie/compiler";
import type { AutoMovieArchetypeArmour } from "@automovie/archetypes";
import type { AutoMovieMotionHumanCarrying } from "@automovie/motions";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanGraspUse,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { performerModel } from "../../playground/package/performerModel";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import type { SceneBuildTypes } from "./SceneBuildTypes";
import { GALLERY_STOCK } from "./GALLERY_STOCK";
import { sceneFrame } from "./sceneFrame";
import { SceneTakes } from "./SceneTakes";

/** A region of another performer, as a motion target. */
type PersonTarget = Extract<IAutoMovieMotionTarget, IPersonCue>;

/**
 * Shorthands the scene records are written with, so each record reads as who
 * stands where and what they do.
 */
export namespace SceneBuild {
  /** The fall that ends a swing and the way its performer faces. */
  export interface ISwing {
    /** Vertical fall after the release, metres. */
    drop: number;

    /** Seconds after the landing. */
    settle: number;

    /** Height of the landing root over the floor point, metres. */
    floorOffset: number;

    /**
     * Heading of the swing in degrees, 0 facing +Z. Needed only where the hips
     * hang straight below the pivot; elsewhere the pivot gives it.
     */
    yaw?: number;
  }

  /**
   * A harmonic swing that begins at rest and is let go at its lowest point.
   *
   * It swings in the upright plane through the hips and the pivot, and the
   * performer lands facing the way it went. The performer starts at the origin
   * and faces +Z.
   *
   * @param hips The hips at the start, world metres.
   * @param pivot What the performer hangs on, world metres, above the hips.
   * @param swing The fall and, for hips straight below the pivot, the heading.
   * @param compiler The session to compute in; one of its own when absent.
   * @returns The landing root, its heading in degrees, the second of the
   *   release and the seconds of the whole.
   * @throws {Error} When the pivot gives no heading and none is stated, or the
   *   compiler refuses the swing.
   */
  export function swing(
    hips: IAutoMovieVector3,
    pivot: IAutoMovieVector3,
    { drop, settle, floorOffset, yaw }: ISwing,
    compiler?: AutoMovieCompiler,
  ) {
    const reach: number = Math.hypot(pivot.x - hips.x, pivot.z - hips.z);
    if (reach === 0 && yaw === undefined)
      throw new Error("The hips hang straight below the pivot, so the swing needs its yaw.");
    const stated: number = ((yaw ?? 0) * Math.PI) / 180;
    const ahead: IFloorPoint =
      reach === 0
        ? { x: Math.sin(stated), z: Math.cos(stated) }
        : { x: (pivot.x - hips.x) / reach, z: (pivot.z - hips.z) / reach };
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      // The swing is one of its own upright plane: metres ahead of the hips.
      const result = session.motion.physics.harmonicRelease({
        hips: { x: 0, y: hips.y, z: 0 },
        pivot: { x: reach, y: pivot.y, z: 0 },
        drop,
        floorOffset,
        landingRotation: { x: 0, y: 0, z: 0, w: 1 },
        settle,
      });
      if (!result.success)
        throw new Error(result.errors.map((error) => error.reason).join("\n"));
      const { landing, release, seconds } = result.value;
      return {
        // The hips land ahead of where they hung; the root stands where the
        // turned performer has it below them.
        landing: {
          x: hips.x + ahead.x * landing.x - (hips.x * ahead.z + hips.z * ahead.x),
          y: landing.y,
          z: hips.z + ahead.z * landing.x - (hips.z * ahead.z - hips.x * ahead.x),
        },
        yaw: reach === 0 ? yaw! : (Math.atan2(ahead.x, ahead.z) * 180) / Math.PI,
        release,
        seconds,
      };
    } finally {
      if (owned) session.close();
    }
  }

  /** An action: a name, its parameters, and the optional members. */
  export type Action = SceneBuildTypes.AuthoredAction;

  /** A performer: a body at a place, with its actions. */
  export type Performer = SceneBuildTypes.IAuthoredPerformer;

  /** A plain composition with law-checked action inputs. */
  export type Composition = SceneBuildTypes.IAuthoredComposition;

  /** A point targeted by a law, with its declared coordinate frame. */
  export type PointTarget = Extract<IAutoMovieMotionTarget, IPointCue>;

  /** A named point of a placed prop, as a motion target. */
  export type PropTarget = Extract<IAutoMovieMotionTarget, IPropCue>;

  /**
   * A floor point, world metres.
   *
   * @param x To the left of a person facing +Z.
   * @param z Forward.
   * @returns The point.
   */
  export function to(x: number, z: number): IAutoMovieVector3 {
    return { x, y: 0, z };
  }

  /**
   * A region of a performer as a motion target, followed as they move.
   *
   * @param entity The performer.
   * @param region The region.
   * @returns The target.
   */
  export function site(entity: string, region: AutoMovieHumanoidRegion): IAutoMovieMotionFrameTargetSite {
    return { type: "site", entity, site: region };
  }

  /**
   * A place in the world without a turn, as a motion target.
   *
   * @param x To the left of a person facing +Z.
   * @param y Up.
   * @param z Forward.
   * @returns The target.
   */
  export function world(x: number, y: number, z: number): IAutoMovieMotionFrameTargetWorld {
    return { type: "world", transform: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
  }

  /**
   * The floor point at a distance from another one.
   *
   * @param from The floor point the distance is measured from.
   * @param toward Any other floor point on the same side.
   * @param distance Metres.
   * @returns The point.
   */
  export function apart(
    from: IFloorPoint,
    toward: IFloorPoint,
    distance: number,
  ): IFloorPoint {
    const x: number = toward.x - from.x;
    const z: number = toward.z - from.z;
    const share: number = distance / Math.hypot(x, z);
    return { x: from.x + x * share, z: from.z + z * share };
  }

  /** A body's arm from the shoulder to the wrist, metres. */
  export function arm({ upperArm, forearm }: IAutoMovieBodyMeasure): number {
    return upperArm + forearm;
  }

  /**
   * How far the irons hang below the seat for one rider, metres: most of the
   * leg, so the knee stays bent. The share is the scenes' choice.
   *
   * @param rider The rider's measures.
   * @returns The drop.
   */
  export function stirrupDrop({ thigh, shank }: IAutoMovieBodyMeasure): number {
    return 0.83 * (thigh + shank);
  }

  /**
   * A load that hangs from a nearly straight arm, let out a little to the side
   * so that a case or a bell clears the leg, on a body of any size. The stretch
   * and the angle are the scenes' choice.
   *
   * @param prop The load.
   * @param side The hand that holds it.
   * @returns The load as `carryHang` takes it.
   */
  export function hung(prop: string, side: AutoMovieHumanSide): AutoMovieMotionHumanCarrying.IHungLoad {
    return { prop, side, stretch: 0.98, aside: 12 };
  }

  /** A point on the floor, world metres. */
  export interface IFloorPoint {
    /** To the left of a person facing +Z. */
    x: number;

    /** Forward. */
    z: number;
  }

  /**
   * A region of a person, as a motion target.
   *
   * @param subject The person.
   * @param region The region.
   * @returns The target.
   */
  export function at(
    subject: string,
    region: PersonTarget["region"],
  ): PersonTarget {
    return { kind: "person", subject, region };
  }

  /**
   * An action.
   *
   * @param name Its name in the vocabulary or the lexicon.
   * @param params Its parameters.
   * @param more Its anchor, cut, timing or overlays.
   * @returns The action.
   */
  export function act(
    name: SceneBuildTypes.OptionalActionName,
    params?: undefined,
    more?: SceneBuildTypes.IActionOptions,
  ): Action;
  export function act<N extends SceneBuildTypes.ActionName>(
    name: N,
    params: SceneBuildTypes.ActionParams<NoInfer<N>>,
    more?: SceneBuildTypes.IActionOptions,
  ): Action;
  export function act(
    name: string,
    params: Record<string, unknown> = {},
    more: SceneBuildTypes.IActionOptions = {},
  ): IPlaygroundComposition.IAction {
    return { name, params, ...more };
  }

  /**
   * A performer.
   *
   * @param subject Its id.
   * @param body Its body: a person of the stock by name, or a declared model.
   * @param x Starting floor point, metres.
   * @param z Starting floor point, metres.
   * @param yaw Starting heading, degrees; 0 faces +Z.
   * @param actions What it does, in order.
   * @param proficiency Its skill.
   * @returns The performer.
   */
  export function person(
    subject: string,
    body: IPlaygroundComposition.Body,
    x: number,
    z: number,
    yaw: number,
    actions: Action[],
    proficiency: IPlaygroundComposition.Proficiency = "trained",
  ): Performer {
    return { subject, body, x, z, yaw, proficiency, actions };
  }

  /**
   * A placed archetype.
   *
   * @param subject Its id, by which actions name it.
   * @param producer The producer's export name.
   * @param kind Its kind, when the producer has kinds.
   * @param x Floor point, metres.
   * @param z Floor point, metres.
   * @param yaw Heading, degrees.
   * @param y Height above the floor, metres, for an object resting on another.
   * @param params Dimensions stated outright by the producer's own names, each
   *   within its band, for an object an action must match exactly; drawn when
   *   absent.
   * @returns The object.
   */
  export function object(
    subject: string,
    producer: string,
    kind: string | undefined,
    x: number,
    z: number,
    yaw: number = 0,
    y: number = 0,
    params?: IPlaygroundComposition.IObjectParameters,
  ): IPlaygroundComposition.IObject {
    return {
      subject,
      producer,
      ...(kind === undefined ? {} : { kind }),
      x,
      z,
      ...(y === 0 ? {} : { y }),
      yaw,
      ...(params === undefined ? {} : { params }),
    };
  }

  /**
   * Place a car or an animal of the gallery's stock.
   *
   * @param subject Its id.
   * @param design Its name in the stock.
   * @param x Floor point, metres.
   * @param z Floor point, metres.
   * @param yaw Heading, degrees.
   * @param params Parameters of its producer that differ from the stock's.
   * @returns The object.
   */
  export function stock(
    subject: string,
    design: keyof typeof GALLERY_STOCK,
    x: number,
    z: number,
    yaw: number = 0,
    params?: IPlaygroundComposition.IObjectParameters,
  ): IPlaygroundComposition.IObject {
    const { producer, kind, params: own }: { producer: string; kind?: string; params: object } = GALLERY_STOCK[design];
    return object(subject, producer, kind, x, z, yaw, 0, { ...own, ...params });
  }

  /** Keep the mug upright and admit the grip with its lip at the mouth. */
  export const DRINK_USE: IAutoMovieMotionHumanGraspUse.IUse = {
    tip: "lip",
    at: "mouth",
    line: "square",
  };

  /**
   * How a blade is taken up for its use, as the package's own blade tests take
   * it: its point the working tip, its line rising across the palm as a cutting
   * grip holds it.
   */
  export const BLADE_USE: IAutoMovieMotionHumanGraspUse.IUse = {
    tip: "point",
    line: "oblique",
  };

  /** Someone who stands at a counter. */
  export interface IStanding extends IFloorPoint {
    /** Heading, degrees; 0 faces +Z. */
    yaw: number;

    /** The measures of their body. */
    measure: IAutoMovieBodyMeasure;
  }

  /** A thing that waits on a counter for a hand. */
  export interface IWaiting {
    /** The thing's id. */
    subject: string;

    /** Its producer. */
    producer: string;

    /** Its kind, when the producer has kinds. */
    kind?: string;

    /** The hand that takes it; the right one when absent. */
    side?: AutoMovieHumanSide;

    /** Its stated dimensions. */
    params?: IPlaygroundComposition.IObjectParameters;
  }

  /** From the toes of a person to the front edge of the counter they stand at, metres. */
  const COUNTER_GAP: number = 0.03;

  /** The same for one who works a step back from it, so that a forearm swings clear of the belly, metres. */
  export const STEP_BACK: number = 0.1;

  /** Where a table stands before a person. */
  export interface ITableStand {
    /** From their toes to its front edge, metres; just off the toes when absent. */
    gap?: number;

    /** From their floor point to its front edge, metres, in place of a gap from the toes. */
    distance?: number;

    /** How far its middle lies to their left, metres; 0 when absent. */
    left?: number;
  }

  /** How far a standing person's toes lie ahead of their floor point, metres. */
  export function toes({ footLength, heel }: IAutoMovieBodyMeasure): number {
    return footLength - heel;
  }

  /**
   * Turn a table or counter to a person and stand it before them by their own measures.
   *
   * @param table The table. Its place and heading are replaced.
   * @param person Who stands or sits at it.
   * @param stand How far off and to which side.
   * @param compiler The session to read the table's model in; one of its own when absent.
   * @returns The table in its place.
   */
  export function before<Table extends IPlaygroundComposition.IObject>(
    table: Table,
    person: IStanding,
    { gap = COUNTER_GAP, distance = toes(person.measure) + gap, left = 0 }: ITableStand,
    compiler?: AutoMovieCompiler,
  ): Table {
    const front: number =
      SceneArchetype.model(table, undefined, compiler).affordance("front").frame.translation.z;
    return { ...table, ...beside(person, distance + front, left), yaw: person.yaw + 180 };
  }

  /** A floor point told from a person: metres ahead of them and metres to their left. */
  function beside(person: IStanding, forward: number, left: number): IFloorPoint {
    const angle: number = (person.yaw * Math.PI) / 180;
    return {
      x: person.x + forward * Math.sin(angle) + left * Math.cos(angle),
      z: person.z + forward * Math.cos(angle) - left * Math.sin(angle),
    };
  }

  /** From the front edge of a counter back to the middle of a thing that waits there, metres. */
  const COUNTER_INSET: number = 0.07;

  /**
   * A counter in front of a person and the things that wait on it.
   *
   * The person stands with their toes just off the counter. Each thing lies near
   * the front edge, straight ahead of the shoulder of the hand that takes it, on
   * the height of the counter's own top. How the person gets down to it, and
   * what they cannot reach, is told by the action that takes it.
   *
   * @param stand The counter's id.
   * @param person Who stands at it.
   * @param things What lies on it.
   * @param compiler The session to read the counter's model in; one of its own when absent.
   * @returns The counter and the things in their order.
   */
  export function counter(
    stand: string,
    person: IStanding,
    things: readonly IWaiting[],
    compiler?: AutoMovieCompiler,
  ): IPlaygroundComposition.IObject[] {
    const { measure } = person;
    const table = object(stand, "createTable", "counter", 0, 0, 0, 0, { length: 1.8, mass: 65 });
    const height: number =
      SceneArchetype.model(table, undefined, compiler).affordance("front").frame.translation.y;
    const ahead: number = toes(measure) + COUNTER_GAP + COUNTER_INSET;
    return [
      before(table, person, {}, compiler),
      ...things.map(({ subject, producer, kind, side = "right", params }): IPlaygroundComposition.IObject => {
        const { x, z } = beside(person, ahead, (side === "left" ? 1 : -1) * measure.shoulderHalfWidth);
        return object(subject, producer, kind, x, z, person.yaw, height, params);
      }),
    ];
  }

  /**
   * Set a thing down: its lowest point comes to the height that it states.
   *
   * The lowest point is that of the box around the model at rest, so it is the
   * thing's own where the thing stands or lies on a side of that box.
   *
   * @param thing The thing, its height that of what bears it.
   * @param compiler The session to read its model in.
   * @returns The thing on what bears it.
   */
  export function rested<Thing extends IPlaygroundComposition.IObject>(thing: Thing, compiler: AutoMovieCompiler): Thing {
    const { declaration } = SceneArchetype.model(thing, undefined, compiler);
    const { min, max } = ArchetypeRegistry.drawable(compiler.model.product(declaration, { type: "restExtent" }));
    // A heading alone leaves the thing's own +Y up.
    const { x, y, z, w } = thing.rotation ?? { x: 0, y: 0, z: 0, w: 1 };
    const up: IAutoMovieVector3 = sceneFrame.rotateVector({ x: -x, y: -y, z: -z, w }, { x: 0, y: 1, z: 0 });
    const lowest: number = (["x", "y", "z"] as const).reduce(
      (sum: number, axis): number => sum + Math.min(up[axis] * min[axis], up[axis] * max[axis]), 0);
    return { ...thing, y: (thing.y ?? 0) - lowest };
  }

  /** A thing that hangs at a belt until a hand takes it. */
  export interface IBelted {
    /** The thing's id. */
    subject: string;

    /** Its producer. */
    producer: string;

    /** Its kind, when the producer has kinds. */
    kind?: string;

    /** Its stated dimensions. */
    params?: IPlaygroundComposition.IObjectParameters;

    /** The affordance that it hangs by, such as the handle that the hand takes. */
    by: string;

    /** Its turn on the hips; upright and facing as the wearer does when absent. */
    turn?: IPlaygroundComposition.IQuaternion;
  }

  /** From the outside of the thigh to the point that a belted thing hangs by, metres: the scenes' choice. */
  const BELT_ROOM: number = 0.03;

  /**
   * Hang a thing at the hip of a person, at the belt line and beside the thigh
   * by their own measures. It goes where they go, until a hand takes it.
   *
   * It is placed on the bone and not by `IWornPlaced.hip`, because what hangs
   * by that is a carrier, which no hand takes away.
   *
   * @param thing The thing and what it hangs by.
   * @param wearer The person's id.
   * @param measure The measures of their body.
   * @param side The hip it hangs at.
   * @param compiler The session to read its model in; one of its own when absent.
   * @returns The thing at the hip.
   */
  export function belted(
    { by, turn = { x: 0, y: 0, z: 0, w: 1 }, ...thing }: IBelted,
    wearer: string,
    measure: Pick<IAutoMovieBodyMeasure, "hipHalfWidth" | "thighRadius">,
    side: AutoMovieHumanSide,
    compiler?: AutoMovieCompiler,
  ): IPlaygroundComposition.IObject {
    const placed: IPlaygroundComposition.IObject = { ...thing, x: 0, z: 0, yaw: 0 };
    const held: IAutoMovieVector3 = SceneArchetype.model(placed, undefined, compiler).affordance(by).frame.translation;
    const out: number = measure.hipHalfWidth + measure.thighRadius + BELT_ROOM;
    return {
      ...placed,
      worn: {
        subject: wearer,
        bone: "hips",
        offset: {
          position: sceneFrame.subtract(
            { x: side === "left" ? out : -out, y: 0.05, z: 0.08 },
            sceneFrame.rotateVector(turn, held),
          ),
          rotation: turn,
        },
      },
    };
  }

  /**
   * A blade worn sheathed at a hip from the start, until a hand takes it up by
   * its grip: a sword or a knife is modelled standing along +Y from its guard,
   * so it is turned half about +X to hang point down, the hilt up at the side
   * of the hips (`left` for a cross draw by the right hand).
   *
   * @param blade The blade's id.
   * @param kind The blade's kind (`createSword`).
   * @param wearer The person who wears it.
   * @param side The hip it hangs at.
   * @returns The blade.
   */
  export function sheathed(
    blade: string,
    kind: string,
    wearer: string,
    side: "left" | "right",
  ): IPlaygroundComposition.IObject {
    return {
      subject: blade,
      producer: "createSword",
      kind,
      x: 0,
      z: 0,
      yaw: 0,
      worn: {
        subject: wearer,
        bone: "hips",
        offset: {
          position: { x: side === "left" ? 0.17 : -0.17, y: 0.05, z: 0.08 },
          rotation: { x: 1, y: 0, z: 0, w: 0 },
        },
      },
    };
  }

  /**
   * Draw a {@link sheathed} blade from the hip and bring it up before the breast.
   *
   * @param blade The blade's id.
   * @param hand The hand that takes the grip.
   * @returns The draw.
   */
  export function unsheathe(blade: string, hand: AutoMovieHumanSide = "right"): Action {
    return act("pickUp", {
      prop: blade,
      handle: "grip",
      hand,
      lift: 0.15,
      reach: 0.45,
      gripClosed: 0.12,
      liftOff: 0.2,
      lifted: 0.35,
      carry: carryTarget(hand),
      use: BLADE_USE,
    });
  }

  /**
   * How far a drawn blade's point clears its carrier's mouth, metres: an
   * authored margin.
   */
  export const SHEATH_CLEARANCE: number = 0.03;

  /**
   * A scabbard or a sheath (`createHolster`) made to one blade and worn at a
   * hip from the start: its mouth just above the hip joint, to the side and
   * ahead of it in the hips' frame, standing `room` metres off the wearer's own
   * pelvis in the direction 0.2 m to the side and 0.12 m ahead
   * (`IPlaygroundComposition.IWornPlaced.hip`), tilted forward about the hip's
   * lateral axis by `cant` degrees, the scene's authored hang.
   *
   * @param subject The carrier's id.
   * @param kind A scabbard or a sheath.
   * @param wearer The person who wears it.
   * @param side The hip it hangs at.
   * @param cant The forward tilt of its mouth from plumb, degrees.
   * @param room Stand-off from the wearer's pelvis along the hang direction, metres.
   * @param params Authored `createHolster` parameters (including `blade`).
   * @returns The carrier.
   */
  export function carrier(
    subject: string,
    kind: "scabbard" | "sheath",
    wearer: string,
    side: "left" | "right",
    cant: number,
    room: number,
    params: IPlaygroundComposition.IObjectParameters,
    compiler?: AutoMovieCompiler,
  ): IPlaygroundComposition.IObject {
    const mouth: IAutoMovieVector3 =
      ArchetypeRegistry.build("createHolster", { kind, ...params }, undefined, compiler).affordance("mouth").frame.translation;
    const length: number = mouth.y;
    const half: number = (cant * Math.PI) / 360;
    return {
      subject,
      producer: "createHolster",
      kind,
      params,
      x: 0,
      z: 0,
      yaw: 0,
      worn: {
        subject: wearer,
        bone: "hips",
        offset: {
          // The carrier stands on its tip, so its origin lies the length
          // down the tilted axis from the mouth.
          position: {
            x: side === "left" ? 0.2 : -0.2,
            y: 0.05 - length * Math.cos(2 * half),
            z: 0.12 - length * Math.sin(2 * half),
          },
          rotation: { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) },
        },
        // On each body the mouth goes where its own hip sets it, in the
        // direction 0.2 m to the side and 0.12 m ahead of the hip joint.
        hip: {
          side,
          height: 0.05,
          ahead: (Math.atan2(0.12, 0.2) * 180) / Math.PI,
          room,
          mouth: { x: mouth.x, y: mouth.y, z: mouth.z },
        },
      },
    };
  }

  /**
   * A blade (`createSword`) seated in a carrier object from the start, its
   * shoulder on the carrier's mouth (`HumanSheath.of`), drawn by `drawn` and
   * returned by `sheathe`.
   *
   * @param blade The blade's id.
   * @param kind The blade's kind.
   * @param holder The carrier's id.
   * @param model The blade's read model, when the kind has them.
   * @returns The blade.
   */
  export function seated(
    blade: string,
    kind: string,
    holder: string,
    model?: string,
  ): IPlaygroundComposition.IObject {
    return {
      subject: blade,
      producer: "createSword",
      kind,
      ...(model === undefined ? {} : { params: { model } }),
      x: 0,
      z: 0,
      yaw: 0,
      sheath: {
        carrier: holder,
        mouth: "mouth",
        tip: "point",
        handle: "grip",
        clearance: SHEATH_CLEARANCE,
      },
    };
  }

  /**
   * Grip a seated blade and draw it out along its carrier's line: the carrier
   * pickup with no lift, then `drawFromCarrier`.
   *
   * @param blade The blade's id.
   * @param holder The carrier's id.
   * @param handle The blade's handle the hand grips.
   * @returns The two actions.
   */
  export function drawn(
    blade: string,
    holder: string,
    handle: string = "grip",
    hand: AutoMovieHumanSide = "right",
  ): Action[] {
    return [
      act("takeFromCarrier", { prop: blade, handle, hand, lift: 0, reach: 0.4 }),
      act("drawFromCarrier", {
        prop: blade,
        duration: 0.45,
        from: {
          prop: holder,
          aperture: "sheathEntry",
          point: "sheathSeat",
          slider: "sheathSlider",
          slide: "sheathSlide",
        },
      }),
    ];
  }

  /**
   * Authored carry target frame for one hand at waist/chest level ahead of the
   * torso, scaled from the acting performer's body measures.
   *
   * @param side Carrying hand side.
   * @returns Proportional carry frame aligned with the hand's grip socket.
   */
  export function carryTarget(side: AutoMovieHumanSide): IAutoMovieMotionFrameTargetProportional {
    const sign: number = side === "left" ? 1 : -1;
    return {
      type: "proportional",
      of: { type: "link", link: "chest" },
      axes: "heading",
      x: { shares: { shoulderHalfWidth: sign, forearmRadius: sign * 1.5 } },
      y: { shares: { upperArm: -0.25 } },
      z: { shares: { forearm: 1 } },
      facing: {
        y: { x: -sign, y: 0, z: 0 },
        z: { x: 0, y: 0, z: -1 },
      },
    };
  }

  /**
   * Return a held blade to its carrier's seat: `putDownAperture` passes it
   * through the carrier's entry and mounts it on the seat.
   *
   * @param blade The blade's id.
   * @param holder The carrier's id.
   * @param hand The hand holding the blade.
   * @returns The action.
   */
  export function sheathe(
    blade: string,
    holder: string,
    hand: AutoMovieHumanSide = "right",
  ): Action {
    return act("putDownAperture", {
      prop: blade,
      hand,
      onto: { prop: holder, aperture: "sheathEntry", point: "sheathSeat" },
      carry: 0.4,
      releaseSeconds: 0.2,
      release: 0.35,
      retreat: 0.08,
    });
  }

  /**
   * A thing worn on a person's bone from the start, until a hand takes it up by
   * a grip, such as a camera hanging from a strap at the chest.
   *
   * @param thing The thing's id.
   * @param producer Its producer.
   * @param kind Its kind.
   * @param wearer The person who wears it.
   * @param bone The bone it rides.
   * @param position Its place in the bone's frame, metres.
   * @returns The thing.
   */
  export function worn(
    thing: string,
    producer: string,
    kind: string | undefined,
    wearer: string,
    bone: AutoMovieHumanoidBone,
    position: IAutoMovieVector3,
  ): IPlaygroundComposition.IObject {
    return {
      subject: thing,
      producer,
      ...(kind === undefined ? {} : { kind }),
      x: 0,
      z: 0,
      yaw: 0,
      worn: {
        subject: wearer,
        bone,
        offset: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    };
  }

  /**
   * A costume armour piece (`createArmour`) fitted to its wearer from the
   * start (`IPlaygroundComposition.IWornFitted`): each take builds it to that
   * take's body and seats it on the part its kind covers
   * (`AutoMovieArchetypeArmour.bone`), so it neither clips into nor floats off
   * any body.
   *
   * @param piece The piece's id.
   * @param kind Its kind.
   * @param wearer The person who wears it.
   * @param side The limb a limb piece covers; the left one when absent.
   * @param params Optional authored `createArmour` parameters (such as gauge and padding).
   * @returns The piece.
   */
  export function fitted(
    piece: string,
    kind: AutoMovieArchetypeArmour.Kind,
    wearer: string,
    side?: "left" | "right",
    params?: IPlaygroundComposition.IObjectParameters,
  ): IPlaygroundComposition.IObject {
    return {
      subject: piece,
      producer: "createArmour",
      kind,
      ...(params === undefined ? {} : { params }),
      x: 0,
      z: 0,
      yaw: 0,
      worn: { subject: wearer, ...(side === undefined ? {} : { side }) },
    };
  }

  /**
   * A seat, named by the object that carries it, which the adapter resolves.
   *
   * @param subject The object's id.
   * @param id The seat's affordance id, for an object with several seats; its
   *   only seat when absent.
   * @returns The seat reference.
   */
  export function seat(
    subject: string,
    id?: string,
  ): SceneBuildTypes.ISeatReference {
    return id === undefined ? { $seat: subject } : { $seat: subject, id };
  }

  /** Build a shared action from its authored cast and law inputs. */
  export function mutual(
    input: SceneBuildTypes.MutualArguments,
  ): SceneBuildTypes.AuthoredMutual {
    return { ...input, params: input.params ?? {} } as SceneBuildTypes.AuthoredMutual;
  }

  /** What a scene record needs beside its composition. */
  export interface IAbout {
    /** The route segment. */
    id: string;

    /** Its title. */
    title: string;

    /** One sentence. */
    summary: string;

    /** Its setting. */
    setting: IScene.Setting;

    /** Each performer's role, by subject. */
    roles: Record<string, string>;

    /** The issues it waits on while it cannot play. */
    needs: number[];

    /** The camera's view. */
    view?: IScene.ICamera["view"];

    /** Metres from the camera to the framed action. Omit to fit the whole set. */
    distance?: IScene.ICamera["distance"];

    /** The skill of the last take. */
    skill?: IPlaygroundComposition.Proficiency;

    /** Its place in the landing page's hero. */
    featured?: number;

    /** Emitters switched on by the scene's named action events. */
    practicalLights?: IScene.IPracticalLight[];
  }

  /**
   * A scene record with the standard takes.
   *
   * @param about What the record says of the scene.
   * @param seed The seed every draw starts from.
   * @param performers Who does what.
   * @param objects What is placed.
   * @param mutuals What several of them do together, each after every
   *   performer's own actions.
   * @param forces Authored impulses on the performers, at film seconds; none by
   *   default.
   * @param cues Named cue tracks the actions sync to or read, such as a
   *   trumpet's `charge`; none by default. Each ridden animal adds its own
   *   `<subject>:gaits` track.
   * @param garments The garments that are worn; none by default.
   * @returns The record.
   */
  export function scene(
    about: IAbout,
    seed: string,
    performers: Performer[],
    objects: IPlaygroundComposition.IObject[] = [],
    mutuals: SceneBuildTypes.AuthoredMutual[] = [],
    forces: NonNullable<IPlaygroundComposition["forces"]> = [],
    cues: NonNullable<IPlaygroundComposition["cues"]> = {},
    garments: NonNullable<IPlaygroundComposition["garments"]> = [],
  ): IScene {
    const composition: IPlaygroundComposition = {
      version: 3,
      seed,
      performers,
      mutuals,
      ...(objects.length === 0 ? {} : { objects }),
      ...(garments.length === 0 ? {} : { garments }),
      ...(forces.length === 0 ? {} : { forces }),
      ...(Object.keys(cues).length === 0 ? {} : { cues }),
    };
    const takes: IScene.ITake[] = SceneTakes.of(composition, about.skill);
    return {
      id: about.id,
      title: about.title,
      summary: about.summary,
      setting: about.setting,
      cast: performers.map(
        (p: IPlaygroundComposition.IPerformer): IScene.ICast => ({
          subject: p.subject,
          role: about.roles[p.subject] ?? p.subject,
        }),
      ),
      composition,
      takes,
      camera: {
        view: about.view ?? "three-quarter",
        ...(about.distance === undefined ? {} : { distance: about.distance }),
      },
      needs: about.needs,
      ...(about.practicalLights === undefined
        ? {}
        : { practicalLights: about.practicalLights }),
      ...(about.featured === undefined ? {} : { featured: about.featured }),
    };
  }

  /** One performer's body in a take and its measures. */
  export interface IMember {
    /** The body, as a performer takes it. */
    body: IPlaygroundComposition.Body;

    /** Its measures. */
    measure: IAutoMovieBodyMeasure;
  }

  /** What a scene places and plays, as `scene` takes it. */
  export interface IStage {
    /** Who does what. */
    performers: Performer[];

    /** What is placed; nothing when absent. */
    objects?: IPlaygroundComposition.IObject[];

    /** What several of them do together; nothing when absent. */
    mutuals?: SceneBuildTypes.AuthoredMutual[];

    /** The named cue tracks the actions sync to or read; none when absent. */
    cues?: IPlaygroundComposition["cues"];

    /** The garments that are worn; none when absent. */
    garments?: IPlaygroundComposition.IGarment[];
  }

  /**
   * A scene record whose distances and fitted dimensions follow the measures of
   * its cast, such as two fencers a blade apart or a cane as high as a hip.
   *
   * A take with other bodies is staged again from their measures.
   *
   * @param about What the record says of the scene.
   * @param seed The seed every draw starts from.
   * @param bodies Each performer's body, by subject id.
   * @param stage Stages the scene for a cast, with the session that measured it.
   * @returns The record.
   */
  export function staged<Subject extends string>(
    about: IAbout,
    seed: string,
    bodies: Readonly<Record<Subject, IPlaygroundComposition.Body>>,
    stage: (cast: Readonly<Record<Subject, IMember>>, compiler: AutoMovieCompiler) => IStage,
  ): IScene {
    return lazyScene(about, (compiler: AutoMovieCompiler): IScene => {
      function cast(chosen: Readonly<Record<string, IPlaygroundComposition.Body>>): Record<Subject, IMember> {
        return Object.fromEntries(
          Object.entries<IPlaygroundComposition.Body>({ ...bodies, ...chosen }).map(
            ([subject, body]): [string, IMember] => [
              subject,
              {
                body,
                measure: ArchetypeRegistry.drawable(
                  compiler.model.product(performerModel.person(body, subject), { type: "measure" }),
                ),
              },
            ],
          ),
        ) as Record<Subject, IMember>;
      }
      function record(chosen: Readonly<Record<string, IPlaygroundComposition.Body>>): IScene {
        const { performers, objects, mutuals, cues, garments }: IStage = stage(cast(chosen), compiler);
        return scene(about, seed, performers, objects, mutuals, undefined, cues, garments);
      }
      const own: IScene = record({});
      return {
        ...own,
        takes: own.takes.map((take: IScene.ITake): IScene.ITake => {
          const staging = take.bodies === undefined ? null : record(take.bodies).composition;
          return staging === null ? take : { ...take, staging };
        }),
      };
    });
  }

  /**
   * Defer composition and take construction until first read, sharing one
   * compiler session for all queries that build the scene so importing `SCENES`
   * runs zero compilers at module load.
   */
  export function lazy(
    meta: Omit<IScene, "composition" | "takes">,
    build: (compiler: AutoMovieCompiler) => Pick<IScene, "composition" | "takes"> & { cast?: IScene["cast"] },
  ): IScene {
    const record: IScene = { ...meta, composition: null, takes: [] };
    let realized: (Pick<IScene, "composition" | "takes"> & { cast?: IScene["cast"] }) | undefined;
    function resolve(): Pick<IScene, "composition" | "takes"> & { cast?: IScene["cast"] } {
      if (realized === undefined) {
        const compiler = new AutoMovieCompiler();
        try {
          realized = build(compiler);
        } finally {
          compiler.close();
        }
        Object.defineProperties(record, {
          ...(realized.cast === undefined ? {} : {
            cast: { value: realized.cast, enumerable: true, configurable: true, writable: true },
          }),
          composition: { value: realized.composition, enumerable: true, configurable: true, writable: true },
          takes: { value: realized.takes, enumerable: true, configurable: true, writable: true },
        });
      }
      return realized;
    }
    Object.defineProperties(record, {
      composition: { enumerable: true, configurable: true, get: () => resolve().composition },
      takes: { enumerable: true, configurable: true, get: () => resolve().takes },
    });
    return record;
  }

  /**
   * Defer a standard `SceneBuild.scene(...)` record until its composition or
   * takes are first read, building all queried models and trajectories in one
   * shared compiler session. The builder gets the description it was given, so
   * a scene states it once.
   */
  export function lazyScene(
    about: IAbout,
    build: (compiler: AutoMovieCompiler, about: IAbout) => IScene,
    castOrder?: readonly string[],
  ): IScene {
    const subjects: readonly string[] = castOrder ?? Object.keys(about.roles);
    return lazy(
      {
        id: about.id,
        title: about.title,
        summary: about.summary,
        setting: about.setting,
        cast: subjects.map((subject: string): IScene.ICast => ({
          subject,
          role: about.roles[subject] ?? subject,
        })),
        camera: {
          view: about.view ?? "three-quarter",
          ...(about.distance === undefined ? {} : { distance: about.distance }),
        },
        needs: about.needs,
        ...(about.practicalLights === undefined
          ? {}
          : { practicalLights: about.practicalLights }),
        ...(about.featured === undefined ? {} : { featured: about.featured }),
      },
      (compiler) => build(compiler, about),
    );
  }

  /**
   * A planned scene: what it will compose and the issues it waits on.
   *
   * @param about What the record says of the scene.
   * @param planned Its cast and objects, and its pieces, in words.
   * @returns The record.
   */
  export function planned(
    about: Omit<IAbout, "roles">,
    planned: IScene.IPlanned,
  ): IScene {
    return {
      id: about.id,
      title: about.title,
      summary: about.summary,
      setting: about.setting,
      cast: [],
      composition: null,
      takes: [],
      camera: { view: about.view ?? "three-quarter" },
      needs: about.needs,
      planned,
    };
  }

  interface IPointCue {
    kind: "point";
  }

  interface IPropCue {
    kind: "prop";
  }
}

interface IPersonCue {
  kind: "person";
}
