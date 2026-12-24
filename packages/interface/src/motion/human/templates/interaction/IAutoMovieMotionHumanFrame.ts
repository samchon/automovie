import type { IAutoMovieMotionError } from "../../../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../../../errors/IAutoMovieResult";
import type { IAutoMovieQuaternion } from "../../../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieRigidTransform } from "../../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { AutoMovieHumanoidBone } from "../../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionFrameSample } from "../../../frame/IAutoMovieMotionFrameSample";
import type { IAutoMovieMotionFrameTarget } from "../../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionFrameTargetSurfacePatch } from "../../../frame/IAutoMovieMotionFrameTargetSurfacePatch";
import type { IAutoMovieMotionTarget } from "../../../target/IAutoMovieMotionTarget";
import type { IAutoMovieMotionHumanHand } from "../../hand/IAutoMovieMotionHumanHand";
import type { IAutoMovieMotionHumanEffectorGoal } from "./IAutoMovieMotionHumanEffectorGoal";
import type { IAutoMovieMotionHumanFrameBinding } from "./IAutoMovieMotionHumanFrameBinding";
import type { IAutoMovieMotionHumanFrameDoorway } from "./IAutoMovieMotionHumanFrameDoorway";

/**
 * A performer's horizontal frame: an origin in world metres and a yaw in
 * degrees about +Y. Zero faces +Z; local x is the performer's left, y is up and
 * z is forward.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFrame {
  /** Origin, world metres. */
  origin: IAutoMovieVector3;

  /** Heading about +Y, degrees. */
  yaw: number;
}

/** The props of `AutoMovieMotionHumanFrame`'s readers. */
export namespace IAutoMovieMotionHumanFrame {
  /** Ordered inputs held fixed while a frame plan is in use. */
  export interface IInputs {
    /** Target and facing to resolve on entry. */
    target: [props: IOf];
    /** Signed fraction of an entered body length. */
    distance: [measure: "stature" | "hand" | "arm", share: number];
    /** Arm-relative coordinates and optional outward clearance in metres. */
    armOffset: [side: AutoMovieHumanSide, share: IAutoMovieVector3, radius?: number | undefined];
    /** Prop conditions at the declared action second. */
    affords: [props: IAffordsProps];
    /** Frame whose up axis is tested at each read. */
    level: [props: Pick<ILevelProps, "target">];
    /** Material face sampled at each read. */
    face: [props: Pick<IFaceProps, "prop" | "site">];
    /** Moving target and its reference frame. */
    relative: [props: Pick<IRelative, "target" | "in">];
    /** Target whose world frame is read at each second, and the reaction delay. */
    at: [props: Pick<IAt, "target" | "delay">];
    /** Target whose world frame and its rates are read at each second, and the reaction delay. */
    sample: [props: Pick<IAt, "target" | "delay">];
    /** The two targets whose origins are measured apart at each second. */
    separation: [props: Pick<IDistanceProps, "from" | "to">];
    /** Cast constraints fixed across changing rays. */
    hit: [props: Pick<IHit, "entity" | "distance" | "links" | "delay">];
    /** Passage selection. */
    doorway: [props: IDoorwayProps];
    /** Supporting site. */
    onTop: [props: IOnTopProps];
    /** Board and instant for one sample. */
    binding: [props: IBindingProps];
    /** Board for repeated samples. */
    bindings: [props: Pick<IBindingProps, "board">];
    /** Board and tested edge. */
    boardEdge: [props: IBoardEdgeProps];
    /** Bar contact request. */
    bar: [props: IBarProps];
    /** Wall contact request. */
    wall: [props: IWallProps];
    /** Obstacle and landing constraints. */
    beyond: [props: IBeyondProps];
  }

  /** One inspectable frame request independent of the action context. */
  export type IQuery<K extends keyof IInputs = keyof IInputs> = {
    [P in K]: { readonly type: P; readonly args: IInputs[P] };
  }[K];

  /** Binding results or live readers in action-local seconds. */
  export interface IOutputs {
    /** Resolved goal or refusal. */
    target: IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null>;
    /** Signed metres. */
    distance: number;
    /** Side-oriented offset in metres. */
    armOffset: IAutoMovieVector3;
    /** Whether all prop conditions hold. */
    affords: boolean;
    /** World up agreement. */
    level: (
      t: number
    ) => IAutoMovieResult<boolean, IAutoMovieMotionError, null>;
    /** Opening if the contact exposes one. */
    face: (
      t: number
    ) => IAutoMovieResult<IFace | null, IAutoMovieMotionError, null>;
    /** Target transform in the reference frame. */
    relative: (t: number) => IPlaceResult;
    /** World frame of the target. */
    at: (t: number) => IPlaceResult;
    /** World frame of the target with its velocity, angular velocity and acceleration. */
    sample: (
      t: number
    ) => IAutoMovieResult<IAutoMovieMotionFrameSample, IAutoMovieMotionError, null>;
    /** Metres between the two origins. */
    separation: (
      t: number
    ) => IAutoMovieResult<number, IAutoMovieMotionError, null>;
    /** Contact frame from the supplied ray. */
    hit: (ray: Pick<IHit, "from" | "direction" | "time">) => IPlaceResult;
    /** Positioned passage. */
    doorway: IDoorwayResult;
    /** Containment on the support. */
    onTop: (
      query: IOnTopQuery
    ) => IAutoMovieResult<boolean, IAutoMovieMotionError, boolean | null>;
    /** Paired bindings at one time. */
    binding: IBindingResult;
    /** Paired bindings retaining their entry assignment. */
    bindings: (t: number) => IBindingResult;
    /** Whether the chosen edge bites at the stated snow level. */
    boardEdge: (
      query: IBoardEdgeQuery
    ) => IAutoMovieResult<boolean, IAutoMovieMotionError, null>;
    /** Bar contact in world space. */
    bar: IPlaceResult;
    /** Wall contact in world space. */
    wall: IPlaceResult;
    /** Place across the obstacle in world space. */
    beyond: IPlaceResult;
  }

  /**
   * A displayed hand contact to verify after placement.
   */
  export interface IHandContact {
    /** The hand that makes the contact. */
    side: AutoMovieHumanSide;

    /** The hand's moving surface. */
    surface: IAutoMovieMotionHumanHand.Surface;

    /** The frame and offset the surface should meet. */
    goal: IAutoMovieMotionHumanEffectorGoal;

    /** The contact cue, in action seconds. */
    time: number;

    /** The contact cue's authored name. */
    instant: string;

    /** Maximum displayed distance in metres. */
    tolerance: number;

    /** The name of the verification track. */
    name: string;

    /** The action a refusal names as its source. */
    act: string;

    /** The axis a refusal names. */
    axis: string;

    /** The change a refusal proposes. */
    fix: string;
  }

  /** A surface patch to target, with an optional seeded placement. */
  export interface ISurfacePatch {
    /** The patch's centre and normal. */
    of: IAutoMovieMotionFrameTargetSurfacePatch.IHumanCentre;

    /** The placement in the patch. */
    placement:
      | IAutoMovieMotionFrameTargetSurfacePatch.IOffset
      | IAutoMovieMotionFrameTargetSurfacePatch.INearest
      | ISurfacePatchDraw;

    /** The parameter axis for a radius refusal. */
    axis?: string;
  }

  /** A place drawn uniformly from a disc at preparation. */
  export interface ISurfacePatchDraw {
    /** The variant. */
    type: "draw";

    /**
     * The disc's nonnegative radius, metres.
     *
     * @minimum 0
     */
    radius: number;

    /** The variation series whose first two components give the draw. */
    series: string;
  }

  /** A frame target read at one second. */
  export interface IAt {
    /** The target. */
    target: IAutoMovieMotionFrameTarget;

    /** Seconds since the action's start. */
    time: number;

    /**
     * Seconds earlier another performer's pose is read: a reaction delay. None
     * when absent; never applied to the acting performer or to a prop.
     */
    delay?: number;
  }

  /** A frame target expressed in another target's frame at one second. */
  export interface IRelative {
    /** The target. */
    target: IAutoMovieMotionFrameTarget;

    /** The target whose frame it is expressed in. */
    in: IAutoMovieMotionFrameTarget;

    /** Seconds since the action's start. */
    time: number;
  }

  /**
   * A ray cast onto a body's colliders at one second: where a hand laid on
   * the trunk, a cheek on a shoulder or a palm on a partner's back meets the
   * skin.
   */
  export interface IHit {
    /** The performer whose body is hit; the acting performer when absent. */
    entity?: string;

    /** The ray's start, world metres; outside the body. */
    from: IAutoMovieVector3;

    /** The ray's direction, world; any non-zero vector. */
    direction: IAutoMovieVector3;

    /**
     * The ray's length, metres, positive; 1 when absent.
     *
     * @exclusiveMinimum 0
     */
    distance?: number;

    /**
     * The links whose colliders the ray may meet (`AutoMovieHumanoidBone`s);
     * every collider of the body when absent.
     */
    links?: readonly AutoMovieHumanoidBone[];

    /** Seconds since the action's start. */
    time: number;

    /** A reaction delay for another performer, as {@link IAt.delay}. */
    delay?: number;
  }

  /** A legacy target parameter to convert to a frame target. */
  export interface IOf {
    /** The legacy target. */
    target: IAutoMovieMotionTarget;

    /**
     * For a point, use the entry heading, an inward palm heading, or the
     * world's axes when absent.
     */
    facing?: "entry" | IInward;
  }

  /** A level palm halfway between reaching straight out and pointing across the body. */
  export interface IInward {
    /** Bisect the shoulder-to-point heading and the direction toward the other shoulder. */
    type: "inward";
    /** The working hand. */
    side: AutoMovieHumanSide;
  }
  /** `formation`'s inputs. */
  export interface IFormation {
    /** The layout's shape. */
    shape: "line" | "column" | "circle" | "arc" | "grid";

    /** How many places. */
    count: number;

    /** The formation's centre on the floor, world metres. */
    center: IAutoMovieVector3;

    /**
     * Metres between neighbouring places, positive.
     *
     * @exclusiveMinimum 0
     */
    spacing: number;

    /** The formation's front, degrees about +Y; 0 when absent. */
    heading?: number;

    /** A circle's or arc's radius, metres; from the spacing when absent. */
    radius?: number;

    /** The degrees an arc covers; 180 when absent. */
    span?: number;

    /** A grid's places per row; the square root of the count when absent. */
    columns?: number;

    /** Where each place faces; by shape when absent. */
    facing?: "heading" | "center" | "outward";
  }

  /** `distance`'s inputs. */
  export interface IDistanceProps {
    /** The first target. */
    from: IAutoMovieMotionFrameTarget;

    /** The second target. */
    to: IAutoMovieMotionFrameTarget;

    /** Seconds since the action's start. */
    time: number;
  }

  /** `level`'s inputs. */
  export interface ILevelProps {
    /** The target. */
    target: IAutoMovieMotionFrameTarget;

    /** Seconds since the action's start. */
    time: number;
  }

  /**
   * `affords`'s inputs: whether a prop has what an act needs at a second.
   *
   * Use it for an act's checks on a prop instead of testing its geometry: a
   * ball to dribble, the sites a coat must declare, a valve already open.
   * Every condition given must hold; with none, it answers whether the prop
   * exists. No refusal: an unmet condition answers false.
   *
   * Modeled on three.js `Object3D.getObjectByName`, which finds a named part
   * of an object (mrdoob/three.js, commit 60a398e3975a,
   * `src/core/Object3D.js`).
   *
   */
  export interface IAffordsProps {
    /** The prop's subject id. */
    prop: string;

    /**
     * Whether the prop is a ball: held in a hand, free to carry and spherical.
     * Unchecked when absent.
     */
    ball?: boolean;

    /** Affordance ids the prop must declare; none when absent. */
    sites?: readonly string[];

    /**
     * Articulations whose travel must lie in a range at `seconds`; none when
     * absent.
     */
    articulations?: readonly IAutoMovieMotionHumanFrame.IArticulationRange[];

    /** Seconds since the action's start. */
    time: number;
  }

  /** A range an articulation's travel must lie in. */
  export interface IArticulationRange {
    /** The articulation's id on the prop. */
    id: string;

    /** The least travel, in the articulation's own unit. */
    minimum: number;

    /** The greatest travel, in the articulation's own unit. */
    maximum: number;
  }

  /**
   * Which surface `face` reads, and when.
   */
  export interface IFaceProps {
    /** The prop's subject. */
    prop: string;

    /** The surface's affordance id on the prop. */
    site: string;

    /** Seconds since the action's start. */
    time: number;
  }

  /**
   * A prop's surface (`face`): its frame and its finite outline.
   */
  export interface IFace {
    /** The surface's world frame, its +Y out of the material, metres. */
    frame: IAutoMovieRigidTransform;

    /**
     * The surface's boundary in its frame's XZ plane, metres, in order round
     * the surface.
     */
    outline: readonly IAutoMovieVector3[];
  }

  /**
   * A horizontal floor frame's readers (`floor`): `x` left, `y` up and `z`
   * forward, metres.
   */
  export interface IFloor {
    /** The origin, world metres. */
    readonly origin: IAutoMovieVector3;

    /** The heading, degrees about world +Y. */
    readonly yaw: number;

    /** The unit vector the frame faces along the floor, world. */
    readonly forward: IAutoMovieVector3;

    /** The frame's rotation, the heading's turn about world +Y. */
    readonly turn: IAutoMovieQuaternion;

    /**
     * A local point in the world.
     *
     * @param local The point, `x` left, `y` up, `z` forward, metres.
     * @param origin Another origin to lay it from under the same heading,
     *   world metres; the frame's own when absent.
     * @returns The world point, metres, a fresh vector.
     */
    point(
      local: IAutoMovieVector3,
      origin?: IAutoMovieVector3,
    ): IAutoMovieVector3;

    /**
     * A world point in the frame.
     *
     * @param world The world point, metres.
     * @returns `x` left, `y` up, `z` forward, metres, a fresh vector.
     */
    local(world: IAutoMovieVector3): IAutoMovieVector3;

    /**
     * A local direction in the world, the origin not applied.
     *
     * @param local The direction, `x` left, `y` up, `z` forward.
     * @returns The world direction, a fresh vector.
     */
    direction(local: IAutoMovieVector3): IAutoMovieVector3;
  }

  /** A doorway to read. */
  export interface IDoorwayProps {
    /** The obstacle that holds the opening: its subject. */
    obstacle: string;

    /** The opening's id; the obstacle's only one when absent. */
    aperture?: string;
  }

  /** A prop surface whose top is queried. */
  export interface IOnTopProps {
    /** The prop's subject. */
    prop: string;

    /** The surface affordance id, `surface` when absent. */
    site?: string;
  }

  /** A world point and the action second when it meets a surface. */
  export interface IOnTopQuery {
    /** The point in world metres. */
    point: IAutoMovieVector3;

    /** Seconds since the action's start. */
    time: number;
  }

  /** A board and the edge tested for snow contact. */
  export interface IBoardEdgeProps {
    /** The board's prop subject. */
    board: string;

    /** The edge site that should be lower. */
    edge: "leftEdge" | "rightEdge";
  }

  /** The snow plane and second of an edge-bite query. */
  export interface IBoardEdgeQuery {
    /** The snow plane's elevation in world metres. */
    snow: number;

    /** Seconds since the action's start. */
    time: number;
  }

  /** A board whose bindings are read. */
  export interface IBindingProps {
    /** The board's prop subject. */
    board: string;

    /** The second read, from the action's start. */
    time: number;
  }

  /** A point on a prop's bar. */
  export interface IBarProps {
    /** The bar's site, +Y along it. */
    target: IAutoMovieMotionFrameTarget;

    /** The point's world height, metres; the bar's middle when absent. */
    height?: number;

    /** The second read, from the action's start. */
    time: number;
  }

  /** A point on a wall in front of a foot. */
  export interface IWallProps {
    /** The wall's subject. */
    wall: string;

    /** The foot it is in front of. */
    side: AutoMovieHumanSide;

    /** Height above the floor, metres. */
    height: number;

    /** Metres along the wall, positive forward; 0 when absent. */
    along?: number;

    /** The second read, from the action's start. */
    time: number;
  }

  /** A landing beyond a gap or an obstacle. */
  export interface IBeyondProps {
    /** What is crossed: an obstacle's subject, or the gap between two. */
    obstacle: string;

    /** Metres from its far edge to the landing heel; 0.1 when absent. */
    clearance?: number;

    /** The landing's subject, across a gap; the floor when absent. */
    landing?: string;
  }

  /** `doorway`'s result. */
  export type IDoorwayResult = IAutoMovieResult<IAutoMovieMotionHumanFrameDoorway, IAutoMovieMotionError, null>;

  /** `binding`'s result. */
  export type IBindingResult = IAutoMovieResult<IAutoMovieMotionHumanFrameBinding, IAutoMovieMotionError, null>;

  /** `bar`, `wall` and `beyond`'s result. */
  export type IPlaceResult = IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null>;
}
