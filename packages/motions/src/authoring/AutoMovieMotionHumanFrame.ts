import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineMotionFrame,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineSweepRotation,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetLink,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetPlace,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionFrameTargetWorn,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionTarget,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../body/internal/readHumanBone";
import { HUMAN_TARGET_DEFAULTS, humanTargetFallback, resolveHumanTarget } from "../compose/internal/AutoMovieMotionHumanTarget";
import { humanTrunkRegion } from "../compose/internal/humanTrunkRegion";
import { handReach } from "../everyday/internal/handReach";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../posture/internal/HumanHand";
import { poseBones } from "../posture/internal/poseBones";
import { resolveHumanPosture } from "../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { humanFrameScope } from "./internal/humanFrameScope";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";
import { standPosture } from "../compose/locomotion/stand";
import { HumanColliderPlacement } from "../posture/internal/HumanColliderPlacement";
import { humanFrameForward } from "../posture/internal/humanFrameForward";
import { humanFrameHeading } from "../posture/internal/humanFrameHeading";
import { humanFramePrepare } from "../posture/internal/HumanFrame";
import type { IHumanFramePrepared } from "../posture/internal/HumanFrame";
import { humanFrameTurn } from "../posture/internal/HumanFrame";
import { humanCollidersCast } from "../posture/internal/humanCollidersCast";
import type { IHumanMaterialContactFace } from "../posture/internal/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../posture/internal/IHumanMaterialContactSite";
import { humanMaterialContactPrepare } from "../posture/internal/humanMaterialContactPrepare";

/**
 * Reads the frames an action is directed at, by what carries them, at a second
 * of the action: the world, an entity's root, a site or a rig link of any
 * entity, an offset from another frame, another frame's reflection in a mirror,
 * a default place in the performer's proportions, the surface under a point, a
 * prop a hand holds, or a point of a prop a body wears.
 *
 * A frame target is a reference, so a frame read at a later second has moved
 * with what it names. The acting performer's own body is read on its posture so
 * far: the reader the caller passes (`before`), else the carrier's for an
 * overlay, else its entry posture held still. Another performer and a prop are
 * read as the placed performance shows them. A place, a surface and a held prop
 * are first resolved to a frame any entity reader can answer
 * (`IAutoMovieMotionFrameTarget.IEntity`), and every read then goes through the
 * engine's one frame evaluator (`AutoMovieEngineMotionFrame`), so a human law
 * and a non-human one read the same frame the same way.
 *
 * Use it to know where something is before a command aims at it: a goal's
 * position for `AutoMovieMotionHumanReach`, a gaze point for
 * `AutoMovieMotionHumanLook`, a landing for `AutoMovieMotionHumanWarp`. The
 * commands themselves take frame targets and read them here, so a law reads a
 * frame directly only to derive a value from it, such as a distance or a
 * height.
 *
 * The example reads where a mug's handle is half a second into the action, and
 * a point 10 cm above it.
 *
 * @example
 *   const handle = AutoMovieMotionHumanFrame.at(context, {
 *     target: { type: "site", entity: "mug", site: "handle" },
 *     seconds: 0.5,
 *   });
 *   const above = AutoMovieMotionHumanFrame.at(context, {
 *     target: {
 *       type: "offset",
 *       of: { type: "site", entity: "mug", site: "handle" },
 *       transform: {
 *         position: { x: 0, y: 0.1, z: 0 },
 *         rotation: { x: 0, y: 0, z: 0, w: 1 },
 *       },
 *       axes: "world",
 *     },
 *     seconds: 0.5,
 *   });
 */
export namespace AutoMovieMotionHumanFrame {
  /**
   * A horizontal frame on the floor: an origin and a heading, with readers that
   * turn points between the frame and the world.
   *
   * Use it where a law lays out its own geometry around a performer or a place
   * on the floor: footholds a stride apart, a rung a reach ahead, a board's
   * deck under the feet. For where a performer, a prop or a site is at a
   * second of the action, read `at` instead.
   *
   * Local coordinates follow the canonical body: `x` toward the frame's left,
   * `y` up and `z` forward, metres. A heading of 0° faces world +Z and 90°
   * faces world +X, a right-handed turn about +Y, so the frame's forward is
   * world `(sin yaw, 0, cos yaw)` and its left `(cos yaw, 0, -sin yaw)`. The
   * origin and heading are copied, so a later change to the caller's vector
   * moves nothing. No refusal; skill and seed change nothing here.
   *
   * Modeled on Drake `RigidTransform` (`multiply`, `inverse`) restricted to a yaw about +Y.
   *
   * @param origin The frame's origin, world metres.
   * @param yaw The heading, degrees about world +Y.
   * @returns The frame's readers.
   */
  export function floor(origin: IAutoMovieVector3, yaw: number): IAutoMovieMotionHumanFrame.IFloor {
    const prepared: IHumanFramePrepared = humanFramePrepare({ origin, yaw });
    return {
      origin: { x: origin.x, y: origin.y, z: origin.z },
      yaw,
      forward: humanFrameForward(yaw),
      turn: humanFrameTurn(yaw),
      point: (
        local: IAutoMovieVector3,
        at?: IAutoMovieVector3,
      ): IAutoMovieVector3 => prepared.point(local, at),
      local: (world: IAutoMovieVector3): IAutoMovieVector3 =>
        prepared.local(world),
      direction: (local: IAutoMovieVector3): IAutoMovieVector3 =>
        prepared.direction(local),
    };
  }

  /**
   * The heading a world rotation faces on the floor: its forward axis (+Z)
   * projected on the floor, as `floor` measures a heading.
   *
   * Use it to read a performer's, a foot's or a prop's heading from its
   * rotation, such as the heading a law lays its next floor frame along. A
   * rotation facing straight up or down has no defined heading and reads 0°.
   * No refusal; skill and seed change nothing here.
   *
   * Modeled on Unity `Quaternion.eulerAngles`'s yaw.
   *
   * @param rotation A world rotation.
   * @returns Degrees about world +Y, in (-180, 180].
   */
  export function heading(rotation: IAutoMovieQuaternion): number {
    return humanFrameHeading(rotation);
  }

  /**
   * Lay out places for a group on the floor: a line, a column, a circle, an
   * arc or a grid of `count` places around a centre, each place's +Z its
   * facing.
   *
   * Use the places as the performers' starting frames or step targets for an
   * ensemble. Inputs: `spacing`, metres between neighbours; `heading`, degrees
   * about +Y of the formation's front; `radius`, metres, for a circle or an
   * arc, from the spacing when absent; `span`, degrees an arc covers, 180 when
   * absent; `columns`, a grid's width; `facing`, where each place faces,
   * `heading` for a line, a column or a grid and `center` for a circle or an
   * arc when absent.
   *
   * A line runs across the front, centred; a column runs front to back, the
   * first place in front; a grid fills rows of `columns` front to back; a
   * circle spaces its places evenly round the centre, the first ahead; an arc
   * spaces them evenly over `span` degrees centred ahead. A circle's radius
   * defaults to the one whose arc between neighbours is `spacing`, as an
   * arc's does. Skill and seed change nothing here.
   *
   * Modeled on evenly spaced slots, as Unity `Grid` lays cells and a circle divides 360 degrees.
   *
   * @param props The shape, count, centre, spacing and facing.
   * @returns The places, world metres, in order.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `count`) for a count
   *   that is not a whole number of at least 1, and (axis `spacing`) for a
   *   spacing that is not positive: give positive values.
   */
  export function formation(props: IAutoMovieMotionHumanFrame.IFormation): IAutoMovieRigidTransform[] {
    const count: number = AutoMovieMotionHumanRefusal.Bound.integer(
      "count",
      props.count,
    );
    const spacing: number = AutoMovieMotionHumanRefusal.Bound.above(
      "spacing",
      props.spacing,
      0,
      "m",
    );
    const heading: number = props.heading ?? 0;
    const round: boolean = props.shape === "circle" || props.shape === "arc";
    const facing: "heading" | "center" | "outward" =
      props.facing ?? (round ? "center" : "heading");
    const frame: IAutoMovieMotionHumanFrame.IFloor = floor(props.center, heading);
    const places: IAutoMovieRigidTransform[] = [];
    // A place at a local offset, facing by its bearing from the centre.
    const put: (local: IAutoMovieVector3, bearing: number) => void = (
      local: IAutoMovieVector3,
      bearing: number,
    ): void => {
      const yaw: number =
        facing === "heading"
          ? heading
          : facing === "outward"
            ? bearing
            : bearing + 180;
      places.push({
        position: frame.point(local),
        rotation: humanFrameTurn(yaw),
      });
    };
    if (round) {
      const span: number = props.shape === "circle" ? 360 : (props.span ?? 180);
      const gaps: number =
        props.shape === "circle" ? count : Math.max(1, count - 1);
      const step: number = span / gaps;
      const radius: number =
        props.radius ?? spacing / ((step * Math.PI) / 180);
      for (let i: number = 0; i < count; ++i) {
        const angle: number =
          props.shape === "circle"
            ? step * i
            : count === 1
              ? 0
              : -span / 2 + step * i;
        // A positive yaw turns toward the frame's left (+x), as a heading does.
        const radians: number = (angle * Math.PI) / 180;
        put(
          {
            x: radius * Math.sin(radians),
            y: 0,
            z: radius * Math.cos(radians),
          },
          heading + angle,
        );
      }
      return places;
    }
    const columns: number =
      props.shape === "line"
        ? count
        : props.shape === "column"
          ? 1
          : (props.columns ?? Math.ceil(Math.sqrt(count)));
    const rows: number = Math.ceil(count / columns);
    for (let i: number = 0; i < count; ++i) {
      const row: number = Math.floor(i / columns);
      const column: number = i % columns;
      put(
        {
          x: ((columns - 1) / 2 - column) * spacing,
          y: 0,
          z: ((rows - 1) / 2 - row) * spacing,
        },
        heading,
      );
    }
    return places;
  }

  /**
   * Read the distance between two targets' origins at a second, metres.
   *
   * Use it to size a law's own geometry, such as how far a mouthpiece is from
   * the mouth or which of two sites lies farther from the hand. Both targets
   * are read as `at` reads them. Skill and seed change nothing here.
   *
   * Modeled on Unity `Vector3.Distance` between two frames' origins.
   *
   * @param context The action's context.
   * @param props The two targets and the second.
   * @returns Metres, not negative.
   * @throws {AutoMovieMotionHumanRefusal} As `at`, for either target.
   */
  export function distance(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IDistanceProps,
  ): number {
    return AutoMovieEngineVector3.distance(
      at(context, { target: props.from, seconds: props.seconds }).position,
      at(context, { target: props.to, seconds: props.seconds }).position,
    );
  }

  /**
   * Read whether a target's +Y points straight up at a second, within the
   * film's angle refinement (`AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE`,
   * 0.5°): a surface level enough to rest a thing on or strike flat.
   *
   * Modeled on Unity `Vector3.Angle` between the frame's up and the world's.
   *
   * Skill and seed change nothing here.
   *
   * @param context The action's context.
   * @param props The target and the second.
   * @returns Whether it is level.
   * @throws {AutoMovieMotionHumanRefusal} As `at`.
   */
  export function level(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.ILevelProps,
  ): boolean {
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      at(context, { target: props.target, seconds: props.seconds }).rotation,
      { x: 0, y: 1, z: 0 },
    );
    return (
      up.y >=
      Math.cos(
        (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
      )
    );
  }

  /**
   * Read which face of a link points lowest at a second: of `front`, `back`,
   * `left` and `right`, the one whose surface normal points most nearly down,
   * such as the underside of a partner's forearm a palm cups.
   *
   * Pass the result as a segment target's `face`. Ties go in that order.
   *
   * Modeled on Godot `SkeletonModifier3D` reading a bone's faces in its pose.
   *
   * Skill and seed change nothing here.
   *
   * @param context The action's context.
   * @param props The link, the share along it and the second.
   * @returns The lowest face.
   * @throws {AutoMovieMotionHumanRefusal} As `at`, for the link's faces.
   */
  export function under(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IUnderProps,
  ): NonNullable<IAutoMovieMotionFrameTargetSegment["face"]> {
    let lowest: NonNullable<IAutoMovieMotionFrameTargetSegment["face"]> =
      "front";
    let least: number = Infinity;
    for (const face of FACES) {
      const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        at(context, {
          target: {
            type: "segment",
            link: props.link,
            share: props.share,
            face,
            ...(props.entity === undefined ? {} : { entity: props.entity }),
          },
          seconds: props.seconds,
        }).rotation,
        { x: 0, y: 1, z: 0 },
      );
      if (normal.y < least) {
        least = normal.y;
        lowest = face;
      }
    }
    return lowest;
  }

  /**
   * Read a prop's surface where a body bears on it: the surface's frame, its
   * +Y out of the material, and its finite outline in that frame, at a second
   * of the action.
   *
   * Use it to lay a law's geometry on a surface's own extent, such as the
   * stride a slope's deck leaves or where a seat's front edge lies; a surface
   * keeps its outline while its frame follows the prop's displayed
   * articulation. For a point a part touches, plant or place it with the
   * commands that own the contact instead. Inputs: `prop`, the prop's subject;
   * `site`, the surface's affordance id; `seconds`, seconds since the
   * action's start. The outline is the affordance's own outline, else the
   * convex hull of its extent, else the rectangle of its width and depth
   * (centred, or running back from a seat's front edge), scaled by the site's
   * frame. Skill and seed change nothing here.
   *
   * Modeled on Godot `CollisionShape3D` reading a shape's outline in its node's frame.
   *
   * @param context The action's context.
   * @param props The prop, its surface and the second.
   * @returns The surface, or null where the prop has no such surface or the
   *   surface states no extent (a point-only site).
   * @throws {Error} When the performance has no prop of that subject.
   */
  export function face(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IFaceProps,
  ): IAutoMovieMotionHumanFrame.IFace | null {
    const site: IHumanMaterialContactSite | undefined =
      humanMaterialContactPrepare(
        context.prop(props.prop),
        props.site,
        context.start + props.seconds,
      );
    if (site === undefined) return null;
    const read: IHumanMaterialContactFace = site.at(
      context.start + props.seconds,
    );
    return {
      frame: {
        position: { ...read.frame.position },
        rotation: { ...read.frame.rotation },
      },
      outline: read.outline.map(
        (point: IAutoMovieVector3): IAutoMovieVector3 => ({ ...point }),
      ),
    };
  }

  /**
   * A frame target's world frame at a second of the action.
   *
   * Use it wherever a command aims at, lands on or holds to something: a goal's
   * target, a warp's landing, a look's point. For the frame's motion as well (a
   * give riding a moving body, a release's velocity), use `sample`; for a goal
   * held in another moving frame, `relative`. The second is seconds since the
   * action's start; `delay` reads another performer that many seconds earlier
   * (a reaction time), the acting performer never. Skill and seed change
   * nothing here. The frames follow the engine's rigid-transform composition
   * (`AutoMovieEngineMotionFrame`); a reflection is the Householder reflection
   * made proper.
   *
   * @param context The action's context.
   * @param props The target, the second, the reader of the posture so far and
   *   the reaction delay.
   * @returns The frame, world metres.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `target.prop`) for
   *   a held prop no hand of the performer holds at its entry, `parameter`
   *   (axis `target.side`) for a place on the body (`carry`, `hang`, `clasp`,
   *   `behindHead`, `chinOnFists`, `aboveKnee`) with no side and (axis
   *   `target.limb`) for a leg at any of them but `hang`, `participant` (axis
   *   `target.prop`) for a worn prop nobody wears at the second, and
   *   `affordance` (axis `target.site`) for a worn prop's site it lacks.
   * @throws {Error} When the target names an entity, a link or a site the
   *   performance does not have.
   */
  export function at(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IAt,
  ): IAutoMovieRigidTransform {
    const target: IAutoMovieMotionFrameTarget = props.target;
    if (target.type === "world") return target.transform;
    return AutoMovieEngineMotionFrame.transform(
      scoped(context, props.before, props.delay),
      entity(context, target, context.start + props.seconds, props.before),
      context.start + props.seconds,
    );
  }

  /**
   * A frame target's world frame at a second of the action, with its velocity,
   * angular velocity and acceleration.
   *
   * The derivatives are the carrier's own closed form for the acting
   * performer's root over a carrier that states one, and central differences of
   * the frame at the engine's plan step otherwise
   * (`AutoMovieEngineMotionFrame.sample`), whose error is second order in that
   * step. Use it for a command that moves with its frame (a give, a warp to a
   * moving target, a ride's lean, a grip released at speed); for the frame
   * alone, `at` is cheaper. Skill and seed change nothing here.
   *
   * @param context The action's context.
   * @param props The target, the second, the reader of the posture so far and
   *   the reaction delay.
   * @returns The sample: world metres, metres per second, radians per second
   *   and metres per second squared.
   * @throws {AutoMovieMotionHumanRefusal} As {@link at}.
   * @throws {Error} As {@link at}.
   */
  export function sample(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IAt,
  ): IAutoMovieMotionFrameSample {
    return AutoMovieEngineMotionFrame.sample(
      scoped(context, props.before, props.delay),
      entity(
        context,
        props.target,
        context.start + props.seconds,
        props.before,
      ),
      context.start + props.seconds,
    );
  }

  /**
   * A frame target expressed in another target's frame at a second: for a law
   * that must hold a path in a moving frame, such as a stroke in the shoulder's
   * frame while the root travels.
   *
   * Use it to state a goal in another frame; for a moving frame's rate, use
   * `sample`, and for a fixed offset from a frame, an `offset` target read by
   * `at`. Both targets are read at the same second on the same posture so far.
   * Skill and seed change nothing here.
   *
   * @param context The action's context.
   * @param props The target, the frame it is expressed in, the second and the
   *   reader of the posture so far.
   * @returns The target's frame relative to `in`, metres.
   * @throws {AutoMovieMotionHumanRefusal} As {@link at}.
   * @throws {Error} As {@link at}.
   */
  export function relative(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IRelative,
  ): IAutoMovieRigidTransform {
    const of: IAutoMovieRigidTransform = at(context, {
      target: props.target,
      seconds: props.seconds,
      ...(props.before === undefined ? {} : { before: props.before }),
    });
    const base: IAutoMovieRigidTransform = at(context, {
      target: props.in,
      seconds: props.seconds,
      ...(props.before === undefined ? {} : { before: props.before }),
    });
    return AutoMovieEngineRigidTransform.relative(base, of);
  }

  /**
   * Where a ray first meets a body's skin at a second of the action, as a
   * frame: its origin the hit point, its +Y the skin's outward normal there,
   * its +Z the ray's direction made square to that normal (the way a hand
   * arriving along the ray would lie), and +X completing a right-handed frame.
   *
   * Use it to lay a hand, a cheek or a held thing on a body's surface where no
   * named region sits: a palm resting on the trunk beside the navel, a hand
   * flat on a partner's back. For a named region, use a `site` target; for a
   * point along a limb, a `segment` target. The ray reads the acting
   * performer's own posture so far, or another performer as `at` reads them (a
   * reaction `delay` earlier; a modifier sees their stages before its own).
   * `links` limits it to those links' colliders, so a hand reaching the trunk
   * does not stop on an arm in the way. The colliders are the body's own
   * profile shapes, met by sphere tracing on their signed distance (Hart
   * 1996), to a hundredth of a millimetre. Skill and seed
   * change nothing here.
   *
   * @param context The action's context.
   * @param props The performer, the ray, its length (`distance`, 1 m when
   *   absent), the links, the second, the posture so far and the delay.
   * @returns The frame, world metres.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `direction`) for a
   *   zero direction or (axis `distance`) a length that is not positive, and
   *   `reach` (axis `direction`) when the ray passes the body within its length
   *   (fix: aim the ray at the body from outside it, or lengthen it).
   * @throws {Error} When the entity is no performer of the action.
   */
  export function hit(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IHit,
  ): IAutoMovieRigidTransform {
    const distance: number = props.distance ?? 1;
    if (AutoMovieEngineVector3.length(props.direction) === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "direction",
        value: props.direction,
        reason: "a ray needs a direction to run in",
        fix: "give a non-zero direction",
      });
    if (!(distance > 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "distance",
        value: distance,
        reason: "a ray runs some distance",
        fix: "give a positive length in metres",
      });
    const found = humanFrameScope.cast(context, { ...props, reach: distance });
    if (found === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "direction",
        value: props.direction,
        reason: `the ray from the given point passes ${props.entity ?? context.subject}'s body within ${distance} m`,
        fix: "aim the ray at the body from outside it, or lengthen it",
      });
    const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(found.normal);
    // The ray's direction across the normal; where the ray meets the skin
    // head-on, the world's +Z across it, or its +X under a level surface.
    const across: IAutoMovieVector3 = [
      square(props.direction, y),
      square({ x: 0, y: 0, z: 1 }, y),
      square({ x: 1, y: 0, z: 0 }, y),
    ].find(
      (v: IAutoMovieVector3): boolean =>
        AutoMovieEngineVector3.length(v) > 1e-9,
    )!;
    return framed(found.point, y, AutoMovieEngineVector3.normalize(across));
  }

  /**
   * Convert a screenplay target (`IAutoMovieMotionTarget`) to a frame target.
   *
   * Another person's region becomes that performer's site, the performer's own
   * region its own site, a prop its affordance site or, with no point, its
   * root, and a world point a world frame there: in world axes, or yawed to the
   * performer's entry heading with `facing` `entry`.
   *
   * Use it only to carry a screenplay's target (`IAutoMovieMotionTarget`) into
   * the commands; a law writing its own target names the frame target directly.
   * Skill and seed change nothing here.
   *
   * @param context The action's context, whose entry heading `entry` reads.
   * @param props The screenplay target and the facing.
   * @returns The frame target.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `target`) for a
   *   target that names nothing to read (`none`).
   */
  export function of(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IOf,
  ): IAutoMovieMotionFrameTarget {
    const target: IAutoMovieMotionTarget = props.target;
    switch (target.kind) {
      case "person":
        return { type: "site", entity: target.subject, site: target.region };
      case "self":
        return { type: "site", site: target.region };
      case "prop":
        return { type: "site", entity: target.subject, site: target.point };
      case "point":
        // The point in its own frame (world, the performer's or in
        // statures), placed as every legacy point target is.
        return {
          type: "world",
          transform: {
            position: resolveHumanTarget(
              context,
              target,
              0,
              context.entry.posture,
              HUMAN_TARGET_DEFAULTS.ahead,
            ).point,
            rotation:
              props.facing === "entry"
                ? AutoMovieEngineQuaternion.fromAxisAngle(
                    { x: 0, y: 1, z: 0 },
                    context.entry.posture.yaw,
                  )
                : AutoMovieEngineQuaternion.identity(),
          },
        };
      case "none":
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "target",
          value: target,
          reason: "the target names nothing a frame can be read on",
          fix: "name a person, a prop or a point",
        });
    }
  }

  /**
   * Read a doorway's opening: its near and far sills, clear width and height.
   *
   * Use it to line a walk up with a door or to place hands on its frame. The sill
   * frames face through the opening, away from the performer. Skill and seed change
   * nothing.
   *
   * Modeled on recastnavigation `9f4ce64`, `DetourNavMesh.h`: off-mesh connection
   * end points.
   *
   * @param context The occurrence's context.
   * @param props The obstacle and the opening.
   * @returns The opening, or why it cannot be read: `participant` on `obstacle`, or
   *   `affordance` on `aperture` that is missing or ambiguous.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function doorway(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IDoorwayProps,
  ): IAutoMovieMotionHumanFrame.IDoorwayResult {
    // Calls nothing in the engine: the obstacle's declared aperture.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanFrame.doorway",
      [context, props],
    );
  }

  /**
   * Read where a board binds each foot, and the greatest edge angle that bites.
   *
   * Use it for the feet and edges of `AutoMovieMotionHumanBase.glide` on a board.
   * Skill and seed change nothing.
   *
   * Modeled on three.js `Object3D.getWorldPosition`, read on named sites.
   *
   * @param context The occurrence's context.
   * @param props The board and the second.
   * @returns The bindings, or why they cannot be read: `participant` on `board`, or
   *   `affordance` on `board` without both binding sites.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function binding(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IBindingProps,
  ): IAutoMovieMotionHumanFrame.IBindingResult {
    // Calls AutoMovieEngineMotionFrame.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanFrame.binding",
      [context, props],
    );
  }

  /**
   * Read the point of a prop's bar at a height, as a place to grip.
   *
   * Use it to hang, climb or brace on a bar whose ends are known. +Z lies along the
   * bar and +Y faces the performer, square across it. Skill and seed change nothing.
   *
   * Modeled on three.js `Line3.closestPointToPoint`.
   *
   * @param context The occurrence's context.
   * @param props The bar, the height and the second.
   * @returns The place, or why it cannot be read: `affordance` on `target` without a
   *   bar, or `reach` on `height` beyond its ends.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function bar(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IBarProps,
  ): IAutoMovieMotionHumanFrame.IPlaceResult {
    // Calls AutoMovieEngineMath.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanFrame.bar",
      [context, props],
    );
  }

  /**
   * Read a wall's face point in front of a foot, at a height.
   *
   * Use it for the footfalls of a wall run or a kick off a wall. +Y points out of
   * the wall and +Z up it. For any ray use `hit`. Skill and seed change nothing.
   *
   * Modeled on three.js `Raycaster.intersectObject`.
   *
   * @param context The occurrence's context.
   * @param props The wall, the foot, the height, the distance along and the second.
   * @returns The place, or why it cannot be read: `participant` on `wall`, or
   *   `reach` on `height` off its face.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function wall(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IWallProps,
  ): IAutoMovieMotionHumanFrame.IPlaceResult {
    // Calls AutoMovieMotionHumanFrame.hit and AutoMovieEnginePhysics.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanFrame.wall",
      [context, props],
    );
  }

  /**
   * Read where the feet land beyond an obstacle or across a gap.
   *
   * Use it to aim a vault, a leap or `AutoMovieMotionHumanStep.over`. The place faces
   * along the crossing, level, at the landing's height. Skill and seed change
   * nothing.
   *
   * Modeled on recastnavigation `9f4ce64`, `DetourNavMesh.h`: off-mesh connection
   * end points.
   *
   * @param context The occurrence's context.
   * @param props The obstacle, the clearance and the landing.
   * @returns The place, or why it cannot be read: `participant` on `obstacle` or
   *   `landing`, or `reach` on `clearance` beyond the landing's edge.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function beyond(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFrame.IBeyondProps,
  ): IAutoMovieMotionHumanFrame.IPlaceResult {
    // Calls AutoMovieEngineMotionSupport.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanFrame.beyond",
      [context, props],
    );
  }
}

/*
 * The engine's scope of the context's entities, reading another performer a
 * reaction delay earlier when one is given.
 */
function scoped(
  context: IAutoMovieMotionHumanActionContext,
  before: IAutoMovieMotionHumanFrame.IAt["before"],
  delay: number | undefined,
): IAutoMovieMotionEntityReader.IScope {
  const scope: IAutoMovieMotionEntityReader.IScope = humanFrameScope(
    context,
    before,
  );
  if (delay === undefined || delay === 0) return scope;
  return {
    actor: scope.actor,
    reader: (subject: string): IAutoMovieMotionEntityReader => {
      const reader: IAutoMovieMotionEntityReader = scope.reader(subject);
      if (subject === scope.actor || !performs(context, subject)) return reader;
      return {
        ...reader,
        root: (film: number): IAutoMovieRigidTransform =>
          reader.root(film - delay),
        link: (link: string, film: number): IAutoMovieRigidTransform =>
          reader.link(link, film - delay),
        site: (site: string, film: number): IAutoMovieRigidTransform =>
          reader.site(site, film - delay),
        segment: (
          link: string,
          share: number,
          face: IAutoMovieMotionFrameTargetSegment["face"],
          film: number,
        ): IAutoMovieRigidTransform =>
          reader.segment(link, share, face, film - delay),
      };
    },
  };
}

/*
 * A link's four faces, in the order `under` breaks ties.
 */
const FACES: readonly NonNullable<
  IAutoMovieMotionFrameTargetSegment["face"]
>[] = ["front", "back", "left", "right"];

/*
 * Whether the context places a subject as a performer.
 */
function performs(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): boolean {
  try {
    context.performer(subject);
    return true;
  } catch {
    return false;
  }
}

/*
 * A frame target as one the engine reads at a film second: a place, a surface,
 * a held prop and a worn prop resolved, an offset's base and a mirror's two
 * frames resolved in turn.
 */
function entity(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  seconds: number,
  before?: IAutoMovieMotionHumanFrame.IAt["before"],
): IAutoMovieMotionFrameTarget.IEntity {
  switch (target.type) {
    case "world":
    case "root":
    case "site":
    case "link":
    case "segment":
      return target;
    case "offset":
      return { ...target, of: entity(context, target.of, seconds, before) };
    case "mirror":
      return {
        ...target,
        of: entity(context, target.of, seconds, before),
        plane: entity(context, target.plane, seconds, before),
      };
    case "turn":
      return {
        ...target,
        of: entity(context, target.of, seconds, before),
        from: entity(context, target.from, seconds, before),
        to: entity(context, target.to, seconds, before),
      };
    case "between":
    case "aimed":
    case "ring":
      return pendingAuthoringMember(
        `AutoMovieMotionHumanFrame.at (${target.type})`,
        [context, target, seconds, before],
      );
    case "place":
      return place(context, target, seconds, before);
    case "surface":
      // The ground plane under the point, its +Y up. A deck or terrain a
      // support declares joins with the support reader.
      return {
        type: "world",
        transform: {
          position: { x: target.under.x, y: 0, z: target.under.z },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      };
    case "held":
      return held(context, target.prop);
    case "worn":
      return worn(context, target, seconds);
  }
}

/*
 * A point of a worn prop, as offsets on the wearing bone: the prop's wear
 * offset in the bone's posed frame, then the site's frame in the prop's frame
 * at the read second. Refused for a prop nobody wears then, or one held or
 * mounted instead, and for a site the prop does not have.
 */
function worn(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetWorn,
  seconds: number,
): IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTarget.IEntity> {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(target.prop);
  const wear: IAutoMovieMotionHumanProp.IWorn | undefined = reader.prop.worn;
  if (
    wear === undefined ||
    reader.holderAt?.(seconds) !== undefined ||
    reader.mountAt?.(seconds) !== undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "target.prop",
      value: target.prop,
      reason: `nobody wears ${target.prop} at ${seconds} s`,
      fix: "put the prop on in an earlier action, or name it held or by its root",
    });
  const bone: IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTarget.IEntity> =
    {
      type: "offset",
      of: {
        type: "link",
        ...(wear.subject === context.subject ? {} : { entity: wear.subject }),
        link: wear.bone,
      },
      transform: wear.offset,
    };
  if (target.site === undefined) return bone;
  const site: IAutoMovieRigidTransform | undefined = reader.site?.(
    target.site,
    seconds,
  );
  if (site === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "target.site",
      value: target.site,
      reason: `${target.prop} has no site ${target.site}`,
      fix: "name a site the prop declares, or its origin",
    });
  return {
    type: "offset",
    of: bone,
    transform: AutoMovieEngineRigidTransform.relative(
      reader.frame(seconds),
      site,
    ),
  };
}

/*
 * A default place, taken in the performer's floor frame at its entry: the
 * place's point and normal (`humanTargetFallback`), +X the
 * performer's left made orthogonal to the normal. A side moves a place that
 * states no lateral offset before that shoulder.
 */
function place(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetPlace,
  film: number,
  before: IAutoMovieMotionHumanFrame.IAt["before"],
): IAutoMovieMotionFrameTarget.IEntity {
  if (
    target.name === "presented" ||
    target.name === "lap" ||
    target.name === "shoulder" ||
    target.name === "hipSeat" ||
    target.name === "boxCarry"
  )
    return pendingAuthoringMember(
      `AutoMovieMotionHumanFrame.at (place ${target.name})`,
      [context, target, film, before],
    );
  if (
    target.name === "carry" ||
    target.name === "hang" ||
    target.name === "clasp" ||
    target.name === "behindHead" ||
    target.name === "chinOnFists" ||
    target.name === "aboveKnee"
  ) {
    // A place on the performer's own body rides it: read on the posture so
    // far at the second, and returned on the root, so the frame's motion is
    // the body's.
    const seconds: number = film - context.start;
    const posture: IAutoMovieMotionHumanPosture =
      before?.(seconds) ??
      context.carrier?.posture(seconds) ??
      context.entry.posture;
    const side: AutoMovieHumanSide = sided(target);
    const frame: IAutoMovieRigidTransform =
      target.name === "clasp"
        ? clasp(context, posture, side, film)
        : target.name === "behindHead"
          ? behindHead(context, posture, side, film)
          : target.name === "chinOnFists"
            ? chinOnFists(context, posture, side, film)
            : target.name === "aboveKnee"
              ? aboveKnee(
                  context,
                  posture,
                  side,
                  target.normal ?? "surface",
                  film,
                )
              : limbPlace(
                  context,
                  target.name,
                  side,
                  target.limb ?? "arm",
                  posture,
                  film,
                );
    return {
      type: "offset",
      of: { type: "root" },
      transform: AutoMovieEngineRigidTransform.relative(
        humanFrameScope.root(posture),
        frame,
      ),
    };
  }
  const defaults: IAutoMovieMotionHumanTarget.IDefault =
    HUMAN_TARGET_DEFAULTS[target.name];
  const side: AutoMovieHumanSide | undefined = target.side;
  const shifted: IAutoMovieMotionHumanTarget.IDefault =
    side === undefined || defaults.lateral !== undefined
      ? defaults
      : { ...defaults, lateral: side === "left" ? 1 : -1 };
  const placed: IAutoMovieMotionHumanTarget.IPlace =
    humanTargetFallback(
      context.body,
      context.entry.posture,
      shifted,
    );
  const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(placed.normal);
  const left: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 0, y: 1, z: 0 },
      context.entry.posture.yaw,
    ),
    { x: 1, y: 0, z: 0 },
  );
  const x: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      left,
      AutoMovieEngineVector3.scale(y, AutoMovieEngineVector3.dot(left, y)),
    ),
  );
  const z: IAutoMovieVector3 = AutoMovieEngineVector3.cross(x, y);
  const out: number[] = [0, 0, 0, 1];
  AutoMovieEngineSweepRotation.fromBasis(
    [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z],
    0,
    3,
    6,
    out,
    0,
  );
  return {
    type: "world",
    transform: {
      position: placed.point,
      rotation: { x: out[0]!, y: out[1]!, z: out[2]!, w: out[3]! },
    },
  };
}

/*
 * The side of a place on the performer's own body, each of which is one
 * limb's: refused without a side, and for a leg anywhere but a hang.
 */
function sided(target: IAutoMovieMotionFrameTargetPlace): AutoMovieHumanSide {
  if (target.side === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "target.side",
      value: target.name,
      reason: `a ${target.name} place is taken by one limb`,
      fix: "name the side of the hand or foot it is taken for",
    });
  if (target.limb === "leg" && target.name !== "hang")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "target.limb",
      value: target.limb,
      reason: `a ${target.name} place is a hand's; only a hang places a foot`,
      fix: "take the place for an arm, or a hang for the leg",
    });
  return target.side;
}

/*
 * A limb's own place: the posture so far with that limb hanging from its
 * shoulder or hip (the elbow flexed `carry.elbow` for a carry, the arm
 * straight for a hang, the knee flexed `hang.knee` for a hanging leg), read
 * at the hand's grip socket or the foot's sole socket.
 */
function limbPlace(
  context: IAutoMovieMotionHumanActionContext,
  name: "carry" | "hang",
  side: AutoMovieHumanSide,
  limb: "arm" | "leg",
  posture: IAutoMovieMotionHumanPosture,
  film: number,
): IAutoMovieRigidTransform {
  const flexion: number =
    limb === "leg"
      ? (AutoMovieMotionHumanDefaults.value(context, { key: "hang.knee" })
          .value as number)
      : name === "carry"
        ? (AutoMovieMotionHumanDefaults.value(context, { key: "carry.elbow" })
            .value as number)
        : 0;
  // The limb hangs by its joints alone: its goal, if the posture holds one,
  // is dropped.
  const limbs: IAutoMovieMotionHumanPosture.LimbGoals = { ...posture.limbs };
  const dropped: AutoMovieHumanLimb =
    limb === "arm" ? `${side}Arm` : `${side}Leg`;
  delete limbs[dropped];
  // A straight hanging arm is abducted just enough that its hand clears the
  // thigh: the wrist's line, half the closed hand's depth (taken as half the
  // hand's breadth, the thumb curled over the fingers toward the thigh) in
  // from the hand's inner side, lies beside the thigh's outer surface (the
  // hip joint's half width plus the thigh's radius), reached from the
  // shoulder's half width over the arm's length; shoulders wider than that
  // hang it plumb. A carrying arm is abducted by the least that keeps its
  // forearm clear of the trunk (`carryAbduction`): hung plumb, its bent
  // forearm runs through the waist.
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    context.body.measure;
  const out: number =
    name === "hang" && limb === "arm"
      ? m.hipHalfWidth + m.thighRadius + m.handBreadth / 2 - m.shoulderHalfWidth
      : 0;
  const abduction: number =
    name === "hang"
      ? (Math.asin(Math.min(1, Math.max(0, out) / (m.upperArm + m.forearm))) *
          180) /
        Math.PI
      : limb === "arm"
        ? carryAbduction(context.body, side, flexion)
        : 0;
  const joints: IAutoMovieMotionHumanPosture["joints"] =
    limb === "arm"
      ? {
          ...posture.joints,
          [`${side}UpperArm`]: [0, abduction, 0],
          [`${side}LowerArm`]: [flexion, 0, 0],
          [`${side}Hand`]: [0, 0, 0],
        }
      : {
          ...posture.joints,
          [`${side}UpperLeg`]: [0, 0, 0],
          [`${side}LowerLeg`]: [flexion, 0, 0],
          [`${side}Foot`]: [0, 0, 0],
        };
  const hanging: IAutoMovieMotionHumanPosture = { ...posture, joints, limbs };
  const Side: "Left" | "Right" = side === "left" ? "Left" : "Right";
  return AutoMovieEngineMotionFrame.transform(
    humanFrameScope(context, () => hanging),
    { type: "site", site: limb === "arm" ? `grip${Side}` : `sole${Side}` },
    film,
  );
}

/*
 * The least shoulder abduction that keeps a carrying arm's forearm clear of
 * the trunk, degrees: the arm hung with its elbow flexed by the carry's angle
 * on the body's quiet stance (`stand`), its forearm's colliders at least the
 * skin the tangle audit allows (`AutoMovieEngineFilmTolerance.SELF`) from
 * every collider of the trunk, so a carry place never leaves the forearm in
 * the waist. Found once per body, side and angle as the crossing of the
 * forearm's signed clearance (its least signed distance to the trunk less that
 * skin, continuous in the abduction) between none and the shoulder's range,
 * closed by the Illinois false position (`AutoMovieEngineMath.bracketedCrossing`,
 * the bracketed root search the motion skill asks for in place of bisecting a
 * yes-or-no reading) until the bracket is no wider than the resolution to which
 * a solver resolves a joint's angle (`AutoMovieEngineRomTolerance`); the clear
 * end is kept. A forearm that clears at none keeps none, and one that clears
 * nowhere within the range takes the range.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Parameter flexion: The carry's elbow flexion, degrees.
 * Returns: Degrees.
 */
function carryAbduction(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  flexion: number,
): number {
  let solved: Map<string, number> | undefined = CARRYING.get(body);
  if (solved === undefined) CARRYING.set(body, (solved = new Map()));
  const key: string = `${side}:${flexion}`;
  const known: number | undefined = solved.get(key);
  if (known !== undefined) return known;
  const posture: IAutoMovieMotionHumanPosture = standPosture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const limbs: IAutoMovieMotionHumanPosture.LimbGoals = { ...posture.limbs };
  delete limbs[`${side}Arm`];
  const forearm: AutoMovieHumanoidBone = `${side}LowerArm`;
  // The forearm's least signed distance to the trunk less the skin at an
  // abduction, metres: negative where it sinks within the skin.
  function clearance(abduction: number): number {
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
      body,
      resolveHumanPosture(body, {
        ...posture,
        limbs,
        joints: {
          ...posture.joints,
          [`${side}UpperArm`]: [0, abduction, 0],
          [forearm]: [flexion, 0, 0],
          [`${side}Hand`]: [0, 0, 0],
        },
      }).pose,
    );
    const placed: IAutoMovieMotionHumanColliders.IPlaced[] =
      HumanColliderPlacement(body, bones);
    let least: number = Infinity;
    for (const arm of placed)
      if (arm.bone === forearm)
        for (const trunk of placed)
          if (TRUNK.has(trunk.bone))
            for (const a of arm.shapes)
              for (const b of trunk.shapes)
                least = Math.min(
                  least,
                  AutoMovieEnginePhysics.physicalShapePairDistance(
                    arm.pose,
                    a,
                    trunk.pose,
                    b,
                  ),
                );
    return least - AutoMovieEngineFilmTolerance.SELF;
  }
  const range: number =
    AutoMovieEngineKinematics.getConstraint(
      `${side}UpperArm`,
      readHumanBone(body, `${side}UpperArm`)?.constraint ?? null,
    )?.abduction?.max ?? 90;
  const plumb: number = clearance(0);
  const widest: number = plumb >= 0 ? plumb : clearance(range);
  const abduction: number =
    plumb >= 0
      ? 0
      : widest < 0
        ? range
        : AutoMovieEngineMath.bracketedCrossing({
            f: clearance,
            past: (value: number): boolean => value >= 0,
            low: 0,
            high: range,
            known: { low: plumb, high: widest },
            tolerance: AutoMovieEngineRomTolerance,
          }).high;
  solved.set(key, abduction);
  return abduction;
}

/*
 * A flat clasp before the body on the posture so far, the right hand over the
 * left: the left hand's dorsum, halfway down from the sternum to the waist and
 * the forearm and half a hand ahead of the sternum less half the chest's depth
 * (forearms level ahead of upper arms hanging at the trunk's sides), its +Y
 * up and +Z ahead, for the right palm; for the left hand, its own palm's place
 * one wrist thickness (two forearm radii) below, its +Y down.
 */
function clasp(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  film: number,
): IAutoMovieRigidTransform {
  const m = context.body.measure;
  const sternum: IAutoMovieRigidTransform =
    AutoMovieEngineMotionFrame.transform(
      humanFrameScope(context, () => posture),
      { type: "site", site: "sternum" },
      film,
    );
  const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    sternum.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const ahead: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: outward.x,
    y: 0,
    z: outward.z,
  });
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  // The right hand lies over the left: its place is the left's dorsum, and
  // the left's is its own palm beneath.
  const upper: boolean = side === "right";
  const dorsum: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      sternum.position,
      AutoMovieEngineVector3.scale(
        ahead,
        m.forearm + m.hand / 2 - m.chestDepth / 2,
      ),
    ),
    AutoMovieEngineVector3.scale(up, -(m.chestHeight - m.waistHeight) / 2),
  );
  const y: IAutoMovieVector3 = upper ? up : { x: 0, y: -1, z: 0 };
  const position: IAutoMovieVector3 = upper
    ? dorsum
    : AutoMovieEngineVector3.subtract(
        dorsum,
        AutoMovieEngineVector3.scale(up, 2 * m.forearmRadius),
      );
  return framed(position, y, ahead);
}

/*
 * Where a palm lies on the back of the head beside the midline, on the
 * posture so far: the head's own colliders met by a ray toward the head's
 * centre (the `headBack` region's point moved the body's head radius in along
 * its normal), from behind it turned toward that side about the head's
 * vertical by the angle `behindHeadTurn` sets; +Y the colliders' outward
 * normal there, +Z the direction the fingers lie, toward the midline round the
 * head and up by `NAPE`, square to +Y. The turn is the least that leaves a
 * flat hand laid there short of the midline, so two hands laid there have
 * their fingertips meet at the midline and never reach into each other, and
 * each palm touches the head. The pre-migration rest law spaced the palms the
 * same way, by the hand's reach toward the midline (`restGoals.ts` at
 * 17f76734a^, case `behindHead`), but along a straight ray that passes beside
 * a head narrower than that reach.
 */
function behindHead(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  film: number,
): IAutoMovieRigidTransform {
  const scope: IAutoMovieMotionEntityReader.IScope = humanFrameScope(
    context,
    () => posture,
  );
  const back: IAutoMovieRigidTransform = AutoMovieEngineMotionFrame.transform(
    scope,
    { type: "site", site: "headBack" },
    film,
  );
  const head: IAutoMovieRigidTransform = AutoMovieEngineMotionFrame.transform(
    scope,
    { type: "link", link: "head" },
    film,
  );
  const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    back.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const across: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    head.rotation,
    { x: 1, y: 0, z: 0 },
  );
  const ray: IBehindHeadRay = behindHeadRay(
    back.position,
    outward,
    across,
    context.body.measure.headRadius,
    side,
    behindHeadTurn(context.body, side),
  );
  const found = humanFrameScope.cast(context, {
    seconds: film - context.start,
    before: () => posture,
    from: ray.from,
    direction: ray.direction,
    reach: 2 * OUTSIDE,
    links: ["head"],
  });
  if (found === undefined)
    throw new Error(
      "The body's head has no colliders behind it to lay a palm on",
    );
  const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(found.normal);
  return framed(found.point, y, behindHeadFingers(head.rotation, y, side));
}

/*
 * The ray that finds a palm's place behind the head: from outside the head
 * toward its centre, turned from straight behind toward the side about the
 * head's vertical.
 * Parameter back: The `headBack` region's point, world metres.
 * Parameter outward: The region's outward normal.
 * Parameter across: The head link's +X, the body's left.
 * Parameter radius: The head's radius, metres.
 * Parameter side: The hand's side.
 * Parameter turn: The turn from straight behind, radians.
 * Returns: Where the ray starts and its direction.
 */
function behindHeadRay(
  back: IAutoMovieVector3,
  outward: IAutoMovieVector3,
  across: IAutoMovieVector3,
  radius: number,
  side: AutoMovieHumanSide,
  turn: number,
): IBehindHeadRay {
  const lateral: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    square(
      AutoMovieEngineVector3.scale(across, side === "left" ? 1 : -1),
      outward,
    ),
  );
  const away: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    AutoMovieEngineVector3.scale(outward, Math.cos(turn)),
    lateral,
    Math.sin(turn),
  );
  return {
    from: AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.addScaled(back, outward, -radius),
      away,
      OUTSIDE,
    ),
    direction: AutoMovieEngineVector3.scale(away, -1),
  };
}

/*
 * The direction a palm's fingers lie behind the head: toward the midline
 * (-X for the left hand, +X for the right, X the head link's +X made square
 * to the skin's normal) and up the head (its link's +Y made square to the
 * normal) by `NAPE`.
 * Parameter head: The head link's rotation.
 * Parameter normal: The skin's outward normal there.
 * Parameter side: The hand's side.
 * Returns: The unit direction.
 */
function behindHeadFingers(
  head: IAutoMovieQuaternion,
  normal: IAutoMovieVector3,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 {
  // Up the head first, then across it square to the skin and to up, so the
  // turn toward the midline never tips the fingers down.
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    square(
      AutoMovieEngineQuaternion.rotateVector(head, { x: 0, y: 1, z: 0 }),
      normal,
    ),
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    square(
      square(
        AutoMovieEngineQuaternion.rotateVector(head, { x: 1, y: 0, z: 0 }),
        normal,
      ),
      up,
    ),
  );
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.scale(across, side === "left" ? -1 : 1),
      up,
      NAPE,
    ),
  );
}

/*
 * The turn about the head's vertical, from straight behind toward a side, at
 * which a palm lies behind the head, radians: the least at which a flat hand
 * laid there, palm into the head and fingers as `behindHeadFingers` lays
 * them, reaches no farther toward the midline than the midline
 * (`handReach`). Turning on round the head carries the palm away from the
 * midline and turns its fingers back, so the bisection's condition changes
 * once; it is halved to a microradian between straight behind and straight
 * aside. The hand's own extent is read once per side, each trial turning
 * only the direction it is read along, so it depends on the body alone and is
 * measured once per body and side, on the quiet stance.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: Radians.
 */
function behindHeadTurn(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): number {
  let found: Record<AutoMovieHumanSide, number> | undefined = BESIDE.get(body);
  if (found === undefined) {
    const posture: IAutoMovieMotionHumanPosture = standPosture(
      body,
      { x: 0, y: 0, z: 0 },
      0,
    );
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
      body,
      resolveHumanPosture(body, posture).pose,
    );
    const region: IAutoMovieMotionHumanTrunk.IRegionResult = humanTrunkRegion(
      body,
      posture,
      "headBack",
    );
    const head: IAutoMovieResolvedBone = bones.get("head")!;
    const across: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      head.worldRotation,
      { x: 1, y: 0, z: 0 },
    );
    const turn: (hand: AutoMovieHumanSide) => number = (
      hand: AutoMovieHumanSide,
    ): number => {
      const extent: (direction: IAutoMovieVector3) => number = handReach(
        body,
        posture,
        hand,
        AutoMovieEngineQuaternion.identity(),
        "palm",
        "flat",
      );
      const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        across,
        hand === "left" ? -1 : 1,
      );
      // How far a hand laid at a turn reaches past the midline, metres.
      const past: (angle: number) => number = (angle: number): number => {
        const ray: IBehindHeadRay = behindHeadRay(
          region.point,
          region.normal,
          across,
          body.measure.headRadius,
          hand,
          angle,
        );
        const hit: IAutoMovieMotionHumanColliders.IHit | undefined =
          humanCollidersCast(
            body,
            new Map([["head", head]]),
            ray.from,
            ray.direction,
            2 * OUTSIDE,
          );
        if (hit === undefined) return -Infinity;
        const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          hit.normal,
        );
        const laid: IAutoMovieQuaternion = HumanHand.rotation(hand, {
          fingers: behindHeadFingers(head.worldRotation, normal, hand),
          palm: AutoMovieEngineVector3.scale(normal, -1),
        });
        return (
          extent(
            AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.inverse(laid),
              inward,
            ),
          ) -
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(hit.point, region.point),
            AutoMovieEngineVector3.scale(inward, -1),
          )
        );
      };
      let lo: number = 0;
      let hi: number = Math.PI / 2;
      if (past(lo) <= 0) return lo;
      for (let i: number = 0; i < 40 && hi - lo > 1e-6; ++i) {
        const mid: number = (lo + hi) / 2;
        if (past(mid) > 0) lo = mid;
        else hi = mid;
      }
      return hi;
    };
    found = { left: turn("left"), right: turn("right") };
    BESIDE.set(body, found);
  }
  return found[side];
}
/*
 * Fists stacked one hand breadth apart under the chin, on the posture so far:
 * for the upper (right) fist the `chin` region, +Y its outward normal; for the
 * lower (left) fist the point one hand breadth straight below it, +Y down.
 * +Z is the body's heading made square to +Y.
 */
function chinOnFists(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  film: number,
): IAutoMovieRigidTransform {
  const chin: IAutoMovieRigidTransform = AutoMovieEngineMotionFrame.transform(
    humanFrameScope(context, () => posture),
    { type: "site", site: "chin" },
    film,
  );
  const heading: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    humanFrameScope.root(posture).rotation,
    { x: 0, y: 0, z: 1 },
  );
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const y: IAutoMovieVector3 =
    side === "right"
      ? AutoMovieEngineVector3.normalize(
          AutoMovieEngineQuaternion.rotateVector(chin.rotation, {
            x: 0,
            y: 1,
            z: 0,
          }),
        )
      : down;
  const position: IAutoMovieVector3 =
    side === "right"
      ? chin.position
      : AutoMovieEngineVector3.addScaled(
          chin.position,
          down,
          context.body.measure.handBreadth,
        );
  return framed(
    position,
    y,
    AutoMovieEngineVector3.normalize(square(heading, y)),
  );
}

/*
 * Where a palm braces on its own thigh, on the posture so far: the thigh
 * link's front face half the body's hand length above the knee (a `segment`
 * target, the link running from the hip to the knee), +Y the skin's outward
 * normal and +Z the thigh's direction toward the knee made square to it; with
 * `up`, +Y turned to world up at the same origin and +Z made square to that.
 */
function aboveKnee(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  normal: "surface" | "up",
  film: number,
): IAutoMovieRigidTransform {
  const m = context.body.measure;
  const skin: IAutoMovieRigidTransform = AutoMovieEngineMotionFrame.transform(
    humanFrameScope(context, () => posture),
    {
      type: "segment",
      link: `${side}UpperLeg`,
      share: 1 - m.hand / (2 * m.thigh),
      face: "front",
    },
    film,
  );
  if (normal === "surface") return skin;
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    skin.rotation,
    { x: 0, y: 0, z: 1 },
  );
  return framed(
    skin.position,
    up,
    AutoMovieEngineVector3.normalize(square(along, up)),
  );
}

/*
 * A vector made square to a unit axis.
 */
function square(
  v: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.addScaled(
    v,
    axis,
    -AutoMovieEngineVector3.dot(v, axis),
  );
}

/*
 * A frame at a point from its unit +Y and a unit +Z square to it, +X
 * completing a right-handed frame.
 */
function framed(
  position: IAutoMovieVector3,
  y: IAutoMovieVector3,
  z: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  const x: IAutoMovieVector3 = AutoMovieEngineVector3.cross(y, z);
  const out: number[] = [0, 0, 0, 1];
  AutoMovieEngineSweepRotation.fromBasis(
    [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z],
    0,
    3,
    6,
    out,
    0,
  );
  return {
    position,
    rotation: { x: out[0]!, y: out[1]!, z: out[2]!, w: out[3]! },
  };
}

/*
 * How far outside the head a ray starts to find its back, metres: wider than
 * any head.
 */
const OUTSIDE: number = 0.5;

/*
 * Each body's carrying arms' abductions, by side and elbow flexion.
 */
const CARRYING: WeakMap<
  IAutoMovieMotionHumanBody,
  Map<string, number>
> = new WeakMap();

/*
 * The trunk's bones, which a carrying forearm keeps clear of.
 */
const TRUNK: ReadonlySet<AutoMovieHumanoidBone> =
  new Set<AutoMovieHumanoidBone>([
    "hips",
    "spine",
    "chest",
    "upperChest",
    "neck",
  ]);

/*
 * How far up a palm behind the head points its fingers, against one unit
 * across toward the midline (provisional), as the rest law laid them before
 * its migration (`restGoals.ts` at 17f76734a^).
 */
const NAPE: number = 0.6;

/*
 * Where a ray that finds a palm's place behind the head starts, world metres,
 * and its unit direction.
 */
interface IBehindHeadRay {
  from: IAutoMovieVector3;
  direction: IAutoMovieVector3;
}

/*
 * Each body's turns about the head at which a palm lies behind it, by side.
 */
const BESIDE: WeakMap<
  IAutoMovieMotionHumanBody,
  Record<AutoMovieHumanSide, number>
> = new WeakMap();

/*
 * A prop the performer holds at its entry, as an offset on the holding hand:
 * the prop's frame in the hand's frame at the entry (its custody offset), so
 * the frame follows the hand the action moves. Refused for a prop no hand
 * holds.
 */
function held(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
): IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetLink> {
  const side: AutoMovieHumanSide | undefined =
    context.entry.holds.left === prop
      ? "left"
      : context.entry.holds.right === prop
        ? "right"
        : undefined;
  if (side === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "target.prop",
      value: prop,
      reason: `no hand holds ${prop} as the action begins`,
      fix: "take hold of the prop in an earlier action, or name its root",
    });
  const link: IAutoMovieMotionFrameTargetLink = {
    type: "link",
    link: `${side}Hand`,
  };
  // The hand as the entry posture shows it, the one that displayed the hold:
  // an overlay's carrier poses its own arms, which do not hold the prop.
  const scope: IAutoMovieMotionEntityReader.IScope = humanFrameScope(
    context,
    (): IAutoMovieMotionHumanPosture => context.entry.posture,
  );
  const hand: IAutoMovieRigidTransform = AutoMovieEngineMotionFrame.transform(
    scope,
    link,
    context.start,
  );
  const item: IAutoMovieRigidTransform = context
    .prop(prop)
    .frame(context.start);
  return {
    type: "offset",
    of: link,
    transform: AutoMovieEngineRigidTransform.relative(hand, item),
  };
}
