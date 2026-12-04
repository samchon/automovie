import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_REACH_OPPOSED } from "../../internal/reach-placement/HUMAN_REACH_OPPOSED";
import type { IOverheadSweep } from "../../internal/apparel/overhead/IOverheadSweep";
import { clearsOverheadOriginSpan } from "../../internal/apparel/overhead/clearsOverheadOriginSpan";
import { wardrobeAffordanceFrame } from "../../internal/apparel/hands/wardrobeAffordanceFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanCollidersPlaced } from "../../internal/collider-placement/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";
import type { IOverHeadRoute } from "./IOverHeadRoute";
import type { RigidOverHeadInput } from "./RigidOverHeadInput";
import { custodySiteExtent } from "./custodySiteExtent";
import { prepareHumanOverHeadClearance } from "./prepareHumanOverHeadClearance";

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
): IOverHeadRoute {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
  const sites: readonly IAutoMovieAffordance[] = reader.prop.affordances ?? [];
  const wear: IAutoMovieAffordance | undefined =
    sites.find((site) => site.id === props.wear && site.kind === "socket");
  const hold: IAutoMovieAffordance | undefined =
    sites.find((site) => site.id === "hold" && site.kind === "handle");
  const brace: IAutoMovieAffordance | undefined =
    sites.find((site) => site.id === "brace" && site.kind === "handle");
  if (wear === undefined || hold === undefined || brace === undefined)
    throw refuseWear(props.wear, "the rigid shell needs a wear socket and hold and brace side walls");
  const side: AutoMovieHumanSide =
    context.entry.holds.right === props.prop ? "right" : "left";
  if (context.entry.holds[side] !== props.prop)
    throw refuseWear(props.prop, "take one side wall of the shell before lifting it");
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const entry: IAutoMovieRigidTransform = reader.frame(context.entry.time);
  const world = AutoMovieEngineRigidTransform.preparePoint(entry);
  const hand: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "link", link: `${side}Hand` },
  })(0).position;
  const heldBrace: boolean =
    AutoMovieEngineVector3.distance(hand, world(brace.frame.translation)) <
    AutoMovieEngineVector3.distance(hand, world(hold.frame.translation));
  const own: boolean = props.partner === undefined || props.partner === context.subject;
  const partner = own ? undefined : context.performer(props.partner!);
  const crown: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "site", site: "crown", ...(own ? {} : { entity: props.partner! }) },
  })(0);
  const placed: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareParent(wardrobeAffordanceFrame(wear))({
      position: crown.position,
      rotation: AutoMovieEngineQuaternion.multiply(
        crown.rotation,
        HUMAN_REACH_OPPOSED,
      ),
    });
  // The wear socket's inward +Y measures the shell above its rim.
  const depth: number = custodySiteExtent(reader.prop, wear.frame, "above");
  const upward: IAutoMovieVector3 =
    AutoMovieEngineQuaternion.rotateVector(crown.rotation, {
      x: 0,
      y: 1,
      z: 0,
    });
  const lifted: IAutoMovieRigidTransform = {
    rotation: placed.rotation,
    position: AutoMovieEngineVector3.add(
      placed.position,
      AutoMovieEngineVector3.scale(
        upward,
        depth + AutoMovieEngineFilmTolerance.SITE,
      ),
    ),
  };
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
  const sweep: IOverheadSweep = prepareHumanOverHeadClearance(
    reader.prop.shapes ?? [],
    [...actor, ...receiving],
  );
  if (!clearsOverheadOriginSpan(entry, lifted, sweep, -AutoMovieEngineFilmTolerance.RIGID) ||
      !clearsOverheadOriginSpan(lifted, placed, sweep, -AutoMovieEngineFilmTolerance.RIGID))
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "prop",
      value: props.prop,
      reason: "the rigid shell's route intersects the head or upper body",
      fix: "present the shell farther out, lower the recipient's head or use a shell that fits",
    });
  return {
    entry,
    lifted,
    placed,
    side,
    other,
    hold: heldBrace ? brace : hold,
    brace: heldBrace ? hold : brace,
    bothHeld: context.entry.holds[other] === props.prop,
  };
}

function refuseWear(value: string, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "wear",
    value,
    reason,
    fix: "use a held rigid shell with a compatible wear socket and both side walls",
  });
}

const UPPER: readonly AutoMovieHumanoidBone[] = [
  "head",
  "neck",
  "chest",
  "upperChest",
];

export { prepareRoute as prepareHumanOverHeadRoute };
