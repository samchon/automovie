import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import { readHumanPropBinding } from "../../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { custodySiteExtent } from "../../prop-custody/custodySiteExtent";
import { HUMAN_REACH_OPPOSED } from "../../reach-placement/HUMAN_REACH_OPPOSED";
import { wardrobeAffordanceFrame } from "../hands/wardrobeAffordanceFrame";
import type { IOverHeadRoute } from "./IOverHeadRoute";
import type { IOverheadSweep } from "./IOverheadSweep";
import type { RigidOverHeadInput } from "./RigidOverHeadInput";
import { clearsOverheadOriginSpan } from "./clearsOverheadOriginSpan";
import { UPPER } from "./prepare-human-over-head-route/UPPER";
import { refuseWear } from "./prepare-human-over-head-route/refuseWear";
import { prepareHumanOverHeadClearance } from "./prepareHumanOverHeadClearance";
import { readHelmetCrownHeight } from "./readHelmetCrownHeight";

/**
 * Bind the shell, the two side walls and the receiver's displayed crown.
 *
 * Source: packages/motions/src/dressing/internal/dress.ts and
 * placeOverHeadPath.ts at eb9a001caed3a263b994c92a27c0cd49d8ac988f.
 * The existing side-wall grasp and crown-normal descent drive both wrists.
 */
function prepareRoute(
  context: IAutoMovieMotionHumanActionContext,
  props: RigidOverHeadInput,
): IAutoMovieResult<IOverHeadRoute, IAutoMovieMotionError, null> {
  const binding: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
    context,
    props.prop,
  );
  if (!binding.success) return binding;
  const reader: typeof binding.value = binding.value;
  const sites: readonly IAutoMovieAffordance[] = reader.prop.affordances ?? [];
  const wear: IAutoMovieAffordance | undefined =
    sites.find((site) => site.id === props.wear && site.kind === "socket");
  const hold: IAutoMovieAffordance | undefined =
    sites.find((site) => site.id === "hold" && site.kind === "handle");
  const brace: IAutoMovieAffordance | undefined =
    sites.find((site) => site.id === "brace" && site.kind === "handle");
  if (wear === undefined || hold === undefined || brace === undefined)
    return refuseWear(props.wear, "the rigid shell needs a wear socket and hold and brace side walls");
  const side: AutoMovieHumanSide =
    context.entry.holds.right === props.prop ? "right" : "left";
  if (context.entry.holds[side] !== props.prop)
    return refuseWear(props.prop, "take one side wall of the shell before lifting it");
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const entry: IAutoMovieRigidTransform = reader.frame(context.entry.time);
  const world: ReturnType<typeof AutoMovieCoreRigidTransform.preparePoint> =
    AutoMovieCoreRigidTransform.preparePoint(entry);
  const handFrame: ReturnType<ReturnType<typeof prepareReferenceFrameAt>> = prepareReferenceFrameAt(context, {
    target: { type: "link", link: `${side}Hand` },
  })(0);
  if (!handFrame.success) return handFrame;
  const hand: IAutoMovieVector3 = handFrame.value.position;
  const heldBrace: boolean =
    AutoMovieCoreVector3.distance(hand, world(brace.frame.translation)) <
    AutoMovieCoreVector3.distance(hand, world(hold.frame.translation));
  const own: boolean = props.partner === undefined ||
    props.partner === context.subject;
  const partner: ReturnType<typeof context.performer> | undefined =
    own ? undefined : context.performer(props.partner!);
  const crownFrame: ReturnType<ReturnType<typeof prepareReferenceFrameAt>> = prepareReferenceFrameAt(context, {
    target: { type: "site", site: "crown", ...(own ? {} : { entity: props.partner! }) },
  })(0);
  if (!crownFrame.success) return withContactWarnings(crownFrame, handFrame);
  const crown: IAutoMovieRigidTransform = crownFrame.value;
  const actor: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    prepareHumanCollidersPlaced(context.body, UPPER)(
      preparePoseBones(context.body, UPPER)(context.entry.pose),
    );
  const receiving: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    partner === undefined
      ? []
      : prepareHumanCollidersPlaced(partner.body, UPPER)(
          partner.prepareBones(UPPER)(context.offset),
        );
  // The wear socket's inward +Y measures the shell above its rim.
  const depth: number = custodySiteExtent(reader.prop, wear.frame, "above");
  const upward: IAutoMovieVector3 =
    AutoMovieCoreQuaternion.rotateVector(crown.rotation, {
      x: 0,
      y: 1,
      z: 0,
    });
  // The anatomical marker can lie below a vertex of the displayed head.
  // Seat the flat inner cap on the same support plane used for removal.
  const socket: IAutoMovieRigidTransform = {
    position: crown.position,
    rotation: AutoMovieCoreQuaternion.multiply(
      crown.rotation,
      HUMAN_REACH_OPPOSED,
    ),
  };
  const height: number | undefined = readHelmetCrownHeight(
    socket,
    own ? actor : receiving,
  );
  if (
    height === undefined ||
    Math.abs(height) > AutoMovieCoreFilmTolerance.SITE
  )
    return withContactWarnings(
      refuseWear(props.wear, "the displayed head must support the helmet at the crown"),
      handFrame, crownFrame,
    );
  const placed: IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.prepareParent(wardrobeAffordanceFrame(wear))({
      position: AutoMovieCoreVector3.addScaled(crown.position, upward, height),
      rotation: socket.rotation,
    });
  const lifted: IAutoMovieRigidTransform = {
    rotation: placed.rotation,
    position: AutoMovieCoreVector3.add(
      placed.position,
      AutoMovieCoreVector3.scale(
        upward,
        depth + AutoMovieCoreFilmTolerance.SITE,
      ),
    ),
  };
  const sweep: IOverheadSweep = prepareHumanOverHeadClearance(
    reader.prop.shapes ?? [],
    [...actor, ...receiving],
  );
  // MoveIt Task Constructor 8762faeab116, demo/src/pick_place_task.cpp,
  // "lift object": separate a normal lift from the move across the obstacle.
  // A helmet uses the head's normal, so the rim clears a tilted crown too.
  let raised: IAutoMovieRigidTransform | undefined;
  let rise: number = 0;
  const blocked: ReturnType<typeof certify> = certify("lift", entry, lifted);
  if (blocked !== undefined) {
    rise = AutoMovieCoreVector3.dot(
      AutoMovieCoreVector3.subtract(lifted.position, entry.position),
      upward,
    );
    if (rise <= 0) return withContactWarnings(blocked, handFrame, crownFrame);
    // The shell turns to its seated attitude on the way up, in front of the
    // head, so it crosses over the crown level: a turn during the traverse
    // tips its rim into the head it is passing over.
    raised = {
      position: AutoMovieCoreVector3.addScaled(entry.position, upward, rise),
      rotation: lifted.rotation,
    };
    // A route that fails is refused where it fails, not where the straight
    // lift did.
    const detour: ReturnType<typeof certify> =
      certify("raise", entry, raised) ?? certify("traverse", raised, lifted);
    if (detour !== undefined)
      return withContactWarnings(detour, handFrame, crownFrame);
  }
  const traverse: number = AutoMovieCoreVector3.distance(
    (raised ?? entry).position,
    lifted.position,
  );
  const failure: ReturnType<typeof certify> = certify(
    "descent",
    lifted,
    placed,
  );
  if (failure !== undefined)
    return withContactWarnings(failure, handFrame, crownFrame);

  function certify(
    phase: string,
    from: IAutoMovieRigidTransform,
    to: IAutoMovieRigidTransform,
  ): ReturnType<typeof refuseHumanMotion> | undefined {
    const minimum: number = -AutoMovieCoreFilmTolerance.RIGID;
    let rejected: ReturnType<typeof refuseHumanMotion> | undefined;
    clearsOverheadOriginSpan(from, to, sweep, minimum,
      (ratio: number, gap: number): void => {
        rejected ??= refuseHumanMotion({
          kind: "reach",
          axis: "prop",
          value: { prop: props.prop, phase, ratio, gap },
          reason: `the rigid shell's ${phase} cannot be certified at ${(ratio * 100).toFixed(1)}% with its head or body gap at ${(gap * 1000).toFixed(2)} mm against a ${(minimum * 1000).toFixed(2)} mm minimum`,
          fix: "present the shell farther out, lower the recipient's head or use a shell that fits",
        }, undefined, AutoMovieCoreVector3.prepareLerp(from.position, to.position)(ratio));
      });
    return rejected;
  }
  const value: IOverHeadRoute = {
    entry,
    raised,
    rise,
    traverse,
    lifted,
    placed,
    side,
    other,
    hold: heldBrace ? brace : hold,
    brace: heldBrace ? hold : brace,
    bothHeld: context.entry.holds[other] === props.prop,
  };
  return withContactWarnings({ success: true, value }, handFrame, crownFrame);
}

export { prepareRoute as prepareHumanOverHeadRoute };
