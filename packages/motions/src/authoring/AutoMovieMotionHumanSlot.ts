import {
  AutoMovieEngineMotionFrame,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanSlot,
  IAutoMovieMotionSlot,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { seated } from "../everyday/internal/seated";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../posture/internal/humanPostureHeadingAngles";
import { prepareHumanFrameScope } from "../internal/reference-frames/prepareHumanFrameScope";

/**
 * A person occupying a site of any entity, over the one occupancy ledger
 * (`IAutoMovieMotionSlot`, admitted by `AutoMovieEngineMotionSlot.admit`): the
 * claim a law states for a site it uses without touching it, and where the body
 * goes to use a site.
 *
 * `Grip`, `Support` and `Base` claim the sites they touch themselves; a law
 * calls `claim` only for an occupancy no other command makes, such as a stand
 * at a ladder's base that keeps another person off it.
 */
export namespace AutoMovieMotionHumanSlot {
  /**
   * Keep a site of a prop, an animal or a vehicle for this performer over a
   * window, so no one else uses it then: a stand at a ladder's foot, a seat
   * saved on a bench.
   *
   * Use it only for a site the body occupies without touching it through
   * another command. A hand that grips claims its site through `Grip`, and a
   * body part bearing weight claims through
   * `AutoMovieMotionHumanBearing.bear`.
   *
   * Inputs: `phases`, the act's phases, which name the window's instants;
   * `entity` and `site`, the occupied site by its entity's id and its site id;
   * `role`, the use (`stand`, `seat`, `grip`, `foot`, `lean`, ...), which the
   * entity's declared slot must admit; `side`, the occupying hand (absent: the
   * whole body); `start`, the instant the claim opens; `end`, the instant it
   * closes, or `after` to keep the site past the action.
   *
   * Result: a part that writes no channel and reports no event or default. It
   * carries one claim (`IAutoMovieMotionSlot.IClaim`) whose holder is this
   * performer, with its `leftHand` or `rightHand` effector when `side` is
   * given, and whose window runs from `start` to `end` (without end for
   * `after`).
   *
   * Refusals, made when the act and the performance admit the claim:
   *
   * - `affordance`: two parts of the act claim the same site over overlapping
   *   windows; claim it in one part, or at times that do not overlap;
   * - `affordance`: the site's declared slot does not admit the role, is already
   *   full over the window, or would bear more than its load; choose another
   *   site or another window.
   *
   * Variation: none; skill and seed do not change a claim.
   *
   * Source: the claim, occupy and release rule of Unreal's Smart Objects,
   * admitted by `AutoMovieEngineMotionSlot.admit`.
   *
   * @param context The occurrence's context.
   * @param props The phases, the entity and site, the role, the hand and the
   *   window's instants.
   * @returns The part with the claim.
   * @throws {AutoMovieMotionHumanRefusal} `affordance`, when the act and the
   *   performance admit the claim, in the two cases listed above, each with
   *   its fix.
   */
  export function claim(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanSlot.IClaim<string>,
  ): IAutoMovieMotionHumanPreparedPart {
    const holder: IAutoMovieMotionSlot.IHolder =
      props.side === undefined
        ? { entity: context.subject }
        : {
            entity: context.subject,
            effector: props.side === "left" ? "leftHand" : "rightHand",
          };
    const claimed: IAutoMovieMotionSlot.IClaim = {
      entity: props.entity,
      site: props.site,
      role: props.role,
      holder,
      start: props.phases.time(props.start),
      end: props.end === "after" ? Infinity : props.phases.time(props.end),
    };
    return prepareHumanPart({ claims: [claimed] });
  }

  /**
   * Where the body stands, sits or kneels to use a site: the root frame to plan
   * a base or a step toward, from the site's frame at the action's start and
   * the performer's own proportions.
   *
   * Use it to place the body before acting on a site, for example the target of
   * a step to a door's handle or the base on a chosen bench. To hold the seat
   * the body already sits on, use `AutoMovieMotionHumanBase.seat`; to ride a
   * moving site, use `AutoMovieMotionHumanBase.ride`.
   *
   * Inputs: `entity` and `site`, the site to use; `posture`:
   *
   * - `seat`: the seat socket where a seated body takes the seat, back from its
   *   front edge by the thigh's length short of the knee's clearance (no
   *   further than the seat's depth allows) and raised so neither the sitting
   *   bones nor the thighs sink into it, facing the seat's `+Z` and tipped with
   *   the seat's own pitch and roll, as on a saddle on a slope;
   * - `stand`: on the floor under the site, back from it along the site's `+Y`
   *   (the side a hand comes from) by the forearm and hand, so the hand reaches
   *   the site at elbow height with the upper arm hanging, facing the site;
   * - `kneel`: as `stand`, lower by the shank.
   *
   * Result: the root's world frame, metres, with the body's heading as its
   * rotation. It is a value, not a part, and claims nothing.
   *
   * Refusals: none. It throws an `Error` when the performance has no such
   * entity or site; name an existing one.
   *
   * Variation: none; it depends only on the site and the body.
   *
   * Source: the seated place follows the seat geometry the sitting law uses;
   * the standing distance follows working-height guidance (Grandjean 1988,
   * _Fitting the Task to the Man_, ch. 5).
   *
   * @param context The occurrence's context.
   * @param props The entity, the site and the posture to use it in.
   * @returns The root's world frame, metres, its rotation the body's heading.
   * @throws {Error} When the context's scope has no such entity or site.
   */
  export function frame(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanSlot.IFrame,
  ): IAutoMovieRigidTransform {
    const target: IAutoMovieMotionFrameTarget.IEntity = {
      type: "site",
      entity: props.entity,
      site: props.site,
    };
    const site: IAutoMovieRigidTransform =
      AutoMovieEngineMotionFrame.prepareTransform(
        prepareHumanFrameScope(context)(),
        target,
      )(target)(context.offset);
    if (props.posture === "seat") {
      const heading: Pick<
        IAutoMovieMotionHumanPosture,
        "yaw" | "pitch" | "roll"
      > = humanPostureHeadingAngles(site.rotation);
      const socket: IAutoMovieVector3 = seated.point(context.body, {
        at: site.position,
        yaw: heading.yaw,
        pitch: heading.pitch,
        roll: heading.roll,
      });
      return {
        position: seated.prepareRoot(context.body)(socket, heading),
        rotation: humanPostureHeading(heading),
      };
    }
    // The site's +Y, flattened: the side the hand arrives from.
    const out: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      site.rotation,
      { x: 0, y: 1, z: 0 },
    );
    const flat: IAutoMovieVector3 = { x: out.x, y: 0, z: out.z };
    const length: number = AutoMovieEngineVector3.length(flat);
    // A site facing straight up or down has no side: approach along world +Z.
    const away: IAutoMovieVector3 =
      length === 0
        ? { x: 0, y: 0, z: 1 }
        : AutoMovieEngineVector3.scale(flat, 1 / length);
    const reach: number =
      context.body.measure.forearm + context.body.measure.hand;
    const floor: number =
      Math.min(
        context.entry.feet.left.ankle.y,
        context.entry.feet.right.ankle.y,
      ) - context.body.measure.ankleHeight;
    const lowered: number =
      props.posture === "kneel" ? context.body.measure.shank : 0;
    // The body faces the site: its +Z points back along `away`.
    const yaw: number = (Math.atan2(-away.x, -away.z) * 180) / Math.PI;
    return {
      position: {
        x: site.position.x + away.x * reach,
        y: floor + context.body.measure.hipHeight - lowered,
        z: site.position.z + away.z * reach,
      },
      rotation: humanPostureHeading({ yaw, pitch: 0, roll: 0 }),
    };
  }
}
