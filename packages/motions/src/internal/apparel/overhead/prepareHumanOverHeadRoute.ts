import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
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
  certify("lift", entry, lifted);
  certify("descent", lifted, placed);

  function certify(
    phase: string,
    from: IAutoMovieRigidTransform,
    to: IAutoMovieRigidTransform,
  ): void {
    const minimum: number = -AutoMovieEngineFilmTolerance.RIGID;
    clearsOverheadOriginSpan(from, to, sweep, minimum,
      (ratio: number, gap: number): never => {
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "prop",
          value: { prop: props.prop, phase, ratio, gap },
          reason: `the rigid shell's ${phase} cannot be certified at ${(ratio * 100).toFixed(1)}% with its head or body gap at ${(gap * 1000).toFixed(2)} mm against a ${(minimum * 1000).toFixed(2)} mm minimum`,
          fix: "present the shell farther out, lower the recipient's head or use a shell that fits",
        });
      });
  }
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

export { prepareRoute as prepareHumanOverHeadRoute };
