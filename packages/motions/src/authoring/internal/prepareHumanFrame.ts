import {
  AutoMovieEngineMotionFrame,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineSweepRotation,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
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
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTarget,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HUMAN_TARGET_DEFAULTS } from "../../compose/internal/HUMAN_TARGET_DEFAULTS";
import { humanTargetFallback } from "../../compose/internal/humanTargetFallback";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanDefaults } from "../AutoMovieMotionHumanDefaults";
import { HUMAN_BEHIND_HEAD_OUTSIDE } from "./HUMAN_BEHIND_HEAD_OUTSIDE";
import type { IHumanBehindHeadRay } from "./IHumanBehindHeadRay";
import type { IHumanFrameReader } from "./IHumanFrameReader";
import type { IHumanFrameSolves } from "./IHumanFrameSolves";
import { fingersHumanBehindHead } from "./fingersHumanBehindHead";
import { frameHumanSurface } from "./frameHumanSurface";
import { humanFrameScope } from "./humanFrameScope";
import { pendingAuthoringMember } from "./pendingAuthoringMember";
import { pointHumanLink } from "./pointHumanLink";
import { rayHumanBehindHead } from "./rayHumanBehindHead";
import { readHumanCarrier } from "./readHumanCarrier";
import { solveHumanFramePlaces } from "./solveHumanFramePlaces";
import { squareHumanFrameVector } from "./squareHumanFrameVector";
import { omitHumanLimbs } from "../../posture/internal/omitHumanLimbs";

/*
 * A frame target prepared for a context: the places it names solved once and a
 * link's point taken once in the link's own frame, so a second only composes
 * what its readers give.
 *
 * Every read takes the acting performer's posture so far (`before`), the
 * carrier's under an overlay, else the entry's.
 * Parameter context: The occurrence's context.
 * Parameter target: The frame target.
 * Parameter delay: Seconds another performer is read before the second.
 * Returns: The frame's reader, on the action's seconds.
 */
export function prepareHumanFrame(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  delay?: number,
): IHumanFrameReader {
  const solves: IHumanFrameSolves = solveHumanFramePlaces(context, target);
  const fixed: IAutoMovieMotionFrameTarget = onLinks(context, target);
  return {
    at: (
      seconds: number,
      before?: (seconds: number) => IAutoMovieMotionHumanPosture,
    ): IAutoMovieRigidTransform =>
      AutoMovieEngineMotionFrame.transform(
        scoped(context, before, delay),
        entity(context, fixed, context.start + seconds, solves, before),
        context.start + seconds,
      ),
    sample: (
      seconds: number,
      before?: (seconds: number) => IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionFrameSample =>
      AutoMovieEngineMotionFrame.sample(
        scoped(context, before, delay),
        entity(context, fixed, context.start + seconds, solves, before),
        context.start + seconds,
      ),
  };
}

/*
 * A target with each point along a link taken as an offset of the link.
 */
function onLinks(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionFrameTarget {
  switch (target.type) {
    case "segment": {
      const body: IAutoMovieMotionHumanBody | undefined =
        target.entity === undefined || target.entity === context.subject
          ? context.body
          : performs(context, target.entity)
            ? context.performer(target.entity).body
            : undefined;
      return body === undefined
        ? target
        : {
            type: "offset",
            of: {
              type: "link",
              ...(target.entity === undefined ? {} : { entity: target.entity }),
              link: target.link,
            },
            transform: pointHumanLink(
              body,
              target.link as AutoMovieHumanoidBone,
              target.share,
              target.face,
            ),
          };
    }
    case "offset":
      return { ...target, of: onLinks(context, target.of) };
    case "mirror":
      return {
        ...target,
        of: onLinks(context, target.of),
        plane: onLinks(context, target.plane),
      };
    case "turn":
      return {
        ...target,
        of: onLinks(context, target.of),
        from: onLinks(context, target.from),
        to: onLinks(context, target.to),
      };
    default:
      return target;
  }
}

/*
 * The engine's scope of the context's entities, reading another performer a
 * reaction delay earlier when one is given.
 */
function scoped(
  context: IAutoMovieMotionHumanActionContext,
  before: ((seconds: number) => IAutoMovieMotionHumanPosture) | undefined,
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
  solves: IHumanFrameSolves,
  before?: (seconds: number) => IAutoMovieMotionHumanPosture,
): IAutoMovieMotionFrameTarget.IEntity {
  switch (target.type) {
    case "world":
    case "root":
    case "site":
    case "link":
    case "segment":
      return target;
    case "offset":
      return { ...target, of: entity(context, target.of, seconds, solves, before) };
    case "mirror":
      return {
        ...target,
        of: entity(context, target.of, seconds, solves, before),
        plane: entity(context, target.plane, seconds, solves, before),
      };
    case "turn":
      return {
        ...target,
        of: entity(context, target.of, seconds, solves, before),
        from: entity(context, target.from, seconds, solves, before),
        to: entity(context, target.to, seconds, solves, before),
      };
    case "between":
    case "aimed":
    case "ring":
      return pendingAuthoringMember(
        `AutoMovieMotionHumanFrame.at (${target.type})`,
        [context, target, seconds, before],
      );
    case "place":
      return place(context, target, seconds, solves, before);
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
  solves: IHumanFrameSolves,
  before: ((seconds: number) => IAutoMovieMotionHumanPosture) | undefined,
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
      [context, target, film, solves, before],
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
      readHumanCarrier(context, seconds);
    const side: AutoMovieHumanSide = sided(target);
    const frame: IAutoMovieRigidTransform =
      target.name === "clasp"
        ? clasp(context, posture, side, film)
        : target.name === "behindHead"
          ? behindHead(context, posture, side, solves.behindHead[side]!, film)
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
                  solves.carry[side] ?? 0,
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
  carried: number,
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
  const limbs: IAutoMovieMotionHumanPosture.LimbGoals = omitHumanLimbs(
    posture.limbs,
    [limb === "arm" ? `${side}Arm` : `${side}Leg`],
  );
  // A straight hanging arm is abducted just enough that its hand clears the
  // thigh: the wrist's line, half the closed hand's depth (taken as half the
  // hand's breadth, the thumb curled over the fingers toward the thigh) in
  // from the hand's inner side, lies beside the thigh's outer surface (the
  // hip joint's half width plus the thigh's radius), reached from the
  // shoulder's half width over the arm's length; shoulders wider than that
  // hang it plumb. A carrying arm is abducted by the least that keeps its
  // forearm clear of the trunk (`solveHumanCarryAbduction`, solved by the
  // command and passed as `carried`): hung plumb, its bent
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
        ? carried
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
  return frameHumanSurface(position, y, ahead);
}

/*
 * Where a palm lies on the back of the head beside the midline, on the
 * posture so far: the head's own colliders met by a ray toward the head's
 * centre (the `headBack` region's point moved the body's head radius in along
 * its normal), from behind it turned toward that side about the head's
 * vertical by `turn` (`solveHumanBehindHeadTurn`, solved by the command); +Y the colliders' outward
 * normal there, +Z the direction the fingers lie, toward the midline round the
 * head and up by the nape share `fingersHumanBehindHead` takes, square to +Y. The turn is the least that leaves a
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
  turn: number,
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
  const ray: IHumanBehindHeadRay = rayHumanBehindHead(
    back.position,
    outward,
    across,
    context.body.measure.headRadius,
    side,
    turn,
  );
  const found = humanFrameScope.cast(context, {
    seconds: film - context.start,
    before: () => posture,
    from: ray.from,
    direction: ray.direction,
    reach: 2 * HUMAN_BEHIND_HEAD_OUTSIDE,
    links: ["head"],
  });
  if (found === undefined)
    throw new Error(
      "The body's head has no colliders behind it to lay a palm on",
    );
  const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(found.normal);
  return frameHumanSurface(found.point, y, fingersHumanBehindHead(head.rotation, y, side));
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
  return frameHumanSurface(
    position,
    y,
    AutoMovieEngineVector3.normalize(squareHumanFrameVector(heading, y)),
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
  return frameHumanSurface(
    skin.position,
    up,
    AutoMovieEngineVector3.normalize(squareHumanFrameVector(along, up)),
  );
}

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
