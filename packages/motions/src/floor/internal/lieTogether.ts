import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarryHumanPosture,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanLieTogether,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingBody,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { solveHumanTrunkRegion } from "../../compose/internal/solveHumanTrunkRegion";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareCarryHumanPosture } from "../../posture/internal/carryHumanPosture";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { LieTogetherData } from "./LieTogetherData";
import { lieTogetherCurl } from "./lieTogetherCurl";
import { lieTogetherDrape } from "./lieTogetherDrape";
import { prepareLieTogetherFrame } from "./lieTogetherFrame";
import { lieTogetherNeck } from "./lieTogetherNeck";
import { lieTogetherReach } from "./lieTogetherReach";
import { prepareLieTogetherShifted } from "./lieTogetherShifted";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";

/*
 * Lie together with a partner. Both already lie on the support (`lieDown`,
 * `lieOnSurface`, `turnOver`), the performer within its arm's reach (upper arm,
 * forearm and hand) of where it settles; as it settles, the arm on the side it
 * lies on folds up before the face (`FOLD`), or, spooning, under its own head
 * (`PILLOW`), the free arm draped over the partner (`lieTogetherDrape`).
 * Spooning, the performer lies on the same side as the partner, heading within
 * `ALIGNED`, and slides across the support until its chest's sternum region
 * lies `REST` off the partner's upper back; where its hips meet the partner's
 * first, the lumbar spine curls the chest the rest of the way
 * (`lieTogetherCurl`), each midline keeping the height its own lying width
 * gives it. With the head on the chest, it lies on its side beside the partner
 * on the back, its head toward the partner's nearer chest region; it slides
 * toward that region across the support until any part but its head and neck
 * comes `REST` off the partner (`lieTogetherReach`), then the neck's side bend
 * and flexion lay the lower cheek on the partner's surface beneath it, the
 * nearest of the chest it reaches or the shoulder by it, on a coarse grid
 * refined by degrees, a miss over a skin contact refused (`lieTogetherNeck`).
 * The slide is horizontal, so the body stays on the support; it takes the
 * transport time of its distance on a minimum-jerk share, once the arm has
 * folded in the free-space time of its hand's arc. From the start the settled
 * posture is carried rigidly by the bone under the partner's sternum
 * (`carryHumanPosture`), so the contact holds as the partner breathes or
 * shifts. Windows: the body lies on the support throughout, and from the settle
 * the chest bears on the partner's back or the cheek on the partner's chest.
 */
export const lieTogether: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLieTogether> =
  {
    name: "lieTogether",
    interrupts: {},
    plan: planLieTogether,
  };

/*
 * Lie together with a partner. Both already lie on the support (`lieDown`,
 * `lieOnSurface`, `turnOver`), the performer within its arm's reach (upper arm,
 * forearm and hand) of where it settles; as it settles, the arm on the side it
 * lies on folds up before the face (`FOLD`), or, spooning, under its own head
 * (`PILLOW`), the free arm draped over the partner (`lieTogetherDrape`).
 * Spooning, the performer lies on the same side as the partner, heading within
 * `ALIGNED`, and slides across the support until its chest's sternum region
 * lies `REST` off the partner's upper back; where its hips meet the partner's
 * first, the lumbar spine curls the chest the rest of the way
 * (`lieTogetherCurl`), each midline keeping the height its own lying width
 * gives it. With the head on the chest, it lies on its side beside the partner
 * on the back, its head toward the partner's nearer chest region; it slides
 * toward that region across the support until any part but its head and neck
 * comes `REST` off the partner (`lieTogetherReach`), then the neck's side bend
 * and flexion lay the lower cheek on the partner's surface beneath it, the
 * nearest of the chest it reaches or the shoulder by it, on a coarse grid
 * refined by degrees, a miss over a skin contact refused (`lieTogetherNeck`).
 * The slide is horizontal, so the body stays on the support; it takes the
 * transport time of its distance on a minimum-jerk share, once the arm has
 * folded in the free-space time of its hand's arc. From the start the settled
 * posture is carried rigidly by the bone under the partner's sternum
 * (`carryHumanPosture`), so the contact holds as the partner breathes or
 * shifts. Windows: the body lies on the support throughout, and from the settle
 * the chest bears on the partner's back or the cheek on the partner's chest.
 */
function planLieTogether(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLieTogether>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanLieTogether = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  AutoMovieMotionHumanRefusal.Bound.above("hold", p.hold, 0, "s");
  if (p.partner === context.subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "partner",
      value: p.partner,
      reason: "a performer lies together with another performer",
      fix: "name another performer as the partner",
    });
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const shifted: (by: IAutoMovieVector3) => IAutoMovieMotionHumanPosture =
    prepareLieTogetherShifted(entry);
  const lowest: number = Math.min(
    solveHumanTrunkRegion({
      body,
      posture: entry,
      region: "upperBack",
    }).point.y,
    solveHumanTrunkRegion({ body, posture: entry, region: "sternum" }).point.y,
  );
  if (lowest > body.measure.hipHeight / 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: context.entry.base.kind,
      feasible: { kind: "alternatives", values: ["lying"] },
      reason: "lying together starts from lying",
      fix: "lie down beside the partner first",
    });
  const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
    p.partner,
  );
  const bones: IAutoMovieResolvedBones = partner.bones(context.offset);
  function region(
    name: AutoMovieHumanoidRegion,
  ): IAutoMovieMotionHumanStrikingBody.IRegionResult {
    return StrikingBody.region(partner.body, bones, name);
  }
  function flat(v: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      x: v.x,
      y: 0,
      z: v.z,
    };
  }

  // The arm on the side the body lies on folds as it settles: spooning,
  // under the head; else up before the face.
  const lower: AutoMovieHumanSide =
    solveHumanTrunkRegion({
      body,
      posture: entry,
      region: "shoulderLeft",
    }).point.y <=
    solveHumanTrunkRegion({
      body,
      posture: entry,
      region: "shoulderRight",
    }).point.y
      ? "left"
      : "right";
  const fold: Readonly<
    Record<LieTogetherData.ArmBone, readonly [number, number, number]>
  > = p.way === "spoon" ? LieTogetherData.PILLOW : LieTogetherData.FOLD;
  function folded(
    posture: IAutoMovieMotionHumanPosture,
    k: number,
  ): IAutoMovieMotionHumanPosture {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
      ...posture.limbs,
    };
    delete limbs[`${lower}Arm`];
    function blend(
      bone: AutoMovieHumanoidBone,
      to: readonly [number, number, number],
    ): readonly [number, number, number] {
      const from: readonly [number, number, number] = posture.joints[bone] ?? [
        0, 0, 0,
      ];
      return [
        from[0] + (to[0] - from[0]) * k,
        from[1] + (to[1] - from[1]) * k,
        from[2] + (to[2] - from[2]) * k,
      ];
    }
    return {
      ...posture,
      limbs,
      joints: {
        ...posture.joints,
        [`${lower}UpperArm`]: blend(`${lower}UpperArm`, fold.upper),
        [`${lower}LowerArm`]: blend(`${lower}LowerArm`, fold.lower),
      },
    };
  }

  // The slide and, with the head on the chest, the neck's lift.
  let slide: IAutoMovieVector3;
  let neck: lieTogetherNeck.INeck = lieTogetherNeck.NONE;
  let upperBack: IAutoMovieMotionHumanStrikingBody.IRegionResult | undefined;
  let own: AutoMovieHumanoidRegion;
  let theirs: AutoMovieHumanoidRegion;
  if (p.way === "spoon") {
    const heading: number = Math.abs(
      AutoMovieEngineMath.wrapDegrees(
        partner.root(context.offset).yaw - entry.yaw,
      ),
    );
    if (heading > LieTogetherData.ALIGNED)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "way",
        value: p.way,
        reason: `spooning lies on the partner's side and heading, but the headings differ by ${heading.toFixed(0)} degrees`,
        fix: "lie down on the same side as the partner",
      });
    // The front slides up to the partner's back until its first part
    // meets: the chest at the upper back or the belly at the lower back,
    // whichever the slide reaches sooner along the back's normal (the
    // chest alone let the hips overlap 41 mm).
    own = "sternum";
    theirs = "upperBack";
    const back: IAutoMovieMotionHumanStrikingBody.IRegionResult =
      region("upperBack");
    upperBack = back;
    function meet(
      mine: AutoMovieHumanoidRegion,
      other: IAutoMovieMotionHumanStrikingBody.IRegionResult,
    ): IAutoMovieVector3 {
      return flat(
        AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.add(
            other.point,
            AutoMovieEngineVector3.scale(other.normal, LieTogetherData.REST),
          ),
          solveHumanTrunkRegion({ body, posture: entry, region: mine }).point,
        ),
      );
    }
    const upper: IAutoMovieVector3 = meet("sternum", back);
    const lower: IAutoMovieVector3 = meet("abdomen", region("lowerBack"));
    const normal: IAutoMovieVector3 = back.normal;
    slide =
      AutoMovieEngineVector3.dot(lower, normal) >
      AutoMovieEngineVector3.dot(upper, normal)
        ? lower
        : upper;
    // The pelvis is read on its own colliders: where the slid hips come
    // nearer the partner's than `REST`, the slide stops that much short
    // along the back's normal (the regions let the hips overlap 41 mm).
    function hips(
      of: IAutoMovieMotionHumanBody,
      bones: IAutoMovieResolvedBones,
    ): IAutoMovieMotionHumanColliders.IPlaced[] {
      return HumanColliderPlacement(of, bones).filter(
        (s: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
          s.bone === "hips",
      );
    }
    const mine: IAutoMovieMotionHumanColliders.IPlaced[] = hips(
      body,
      poseBones(
        body,
        resolveHumanPosture(body, shifted(slide)).pose,
      ),
    );
    const yours: IAutoMovieMotionHumanColliders.IPlaced[] = hips(
      partner.body,
      bones,
    );
    let gap: number = Infinity;
    for (const m of mine)
      for (const y of yours)
        for (const s of m.shapes)
          for (const t of y.shapes)
            gap = Math.min(
              gap,
              AutoMovieEnginePhysics.physicalShapePairDistance(
                m.pose,
                s,
                y.pose,
                t,
              ),
            );
    if (gap < LieTogetherData.REST)
      slide = AutoMovieEngineVector3.add(
        slide,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.normalize(flat(normal)),
          LieTogetherData.REST - gap,
        ),
      );
  } else {
    const left: IAutoMovieVector3 = solveHumanTrunkRegion({
      body,
      posture: entry,
      region: "cheekLeft",
    }).point;
    const right: IAutoMovieVector3 = solveHumanTrunkRegion({
      body,
      posture: entry,
      region: "cheekRight",
    }).point;
    own = left.y <= right.y ? "cheekLeft" : "cheekRight";
    const cheek: IAutoMovieVector3 = own === "cheekLeft" ? left : right;
    const near: AutoMovieHumanoidRegion =
      AutoMovieEngineVector3.distance(region("chestLeft").point, cheek) <=
      AutoMovieEngineVector3.distance(region("chestRight").point, cheek)
        ? "chestLeft"
        : "chestRight";
    // The body slides toward that chest across the support until any part
    // but its head and neck comes `REST` off the partner, its arm folded
    // as it settles (the slide to the chest's middle ran the body 117 mm
    // into the partner); the cheek then rests on the partner's surface
    // beneath it, the nearest of the chest it reaches, or the shoulder by
    // it, whichever region lies nearer.
    slide = lieTogetherReach.slide(
      body,
      folded(entry, 1),
      flat(AutoMovieEngineVector3.subtract(region(near).point, cheek)),
      partner.body,
      bones,
      LieTogetherData.REST,
    );
    const under: IAutoMovieMotionHumanColliders.IHit | undefined =
      lieTogetherReach.beneath(
        partner.body,
        bones,
        AutoMovieEngineVector3.add(cheek, slide),
      );
    if (under === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "partner",
        value: p.partner,
        feasible: null,
        reason: `the ${own} stops beside the partner, over none of them, where the body meets them`,
        fix: "lie down with the head toward the partner's chest",
      });
    const shoulder: AutoMovieHumanoidRegion =
      near === "chestLeft" ? "shoulderLeft" : "shoulderRight";
    theirs =
      AutoMovieEngineVector3.distance(region(near).point, under.point) <=
      AutoMovieEngineVector3.distance(region(shoulder).point, under.point)
        ? near
        : shoulder;
    neck = lieTogetherNeck.lift(
      body,
      shifted(slide),
      own,
      AutoMovieEngineVector3.addScaled(
        under.point,
        under.normal,
        LieTogetherData.REST,
      ),
    );
  }
  // A body settles from within its arm's reach of where it settles.
  const apart: number =
    body.measure.upperArm + body.measure.forearm + body.measure.hand;
  if (AutoMovieEngineVector3.length(slide) > apart)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "partner",
      value: p.partner,
      feasible: { kind: "range", minimum: null, maximum: apart, unit: "m" },
      reason: `the body lies ${(AutoMovieEngineVector3.length(slide) * 1000).toFixed(0)} mm from where it settles against the partner`,
      fix: "lie down nearer the partner",
    });

  // Spooning, the trunk curls onto the partner's back where the slide
  // stops short of it at the hips (`lieTogetherCurl`).
  const bent: lieTogetherCurl.ICurl =
    upperBack === undefined
      ? lieTogetherCurl.NONE
      : lieTogetherCurl.solve(
          body,
          shifted(slide),
          AutoMovieEngineVector3.add(
            upperBack.point,
            AutoMovieEngineVector3.scale(upperBack.normal, LieTogetherData.REST),
          ),
          upperBack.normal,
          partner.body,
          bones,
        );
  const travel: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    slide,
    bent.shift,
  );

  // The arm folds before the body closes in on the partner: the slide's
  // clearance is read with the arm folded (`lieTogetherReach`), and a
  // fold still sweeping as the body arrived passed its fingers 36 mm
  // into the partner. The fold takes the free-space time of the hand's
  // arc about the shoulder, the arm's reach times the upper arm's largest
  // turn; the slide follows in its own transport time.
  const was: readonly [number, number, number] = humanArmAnglesAngles(
    context.entry.pose,
    lower,
  ).upper;
  const folding: number = humanTimingTransport(
    apart *
      Math.max(
        Math.abs(fold.upper[0] - was[0]),
        Math.abs(fold.upper[1] - was[1]),
        Math.abs(fold.upper[2] - was[2]),
      ) *
      (Math.PI / 180),
  );
  const settle: number =
    folding + humanTimingTransport(AutoMovieEngineVector3.length(travel));
  const duration: number = settle + p.hold;
  const curled: ReturnType<typeof lieTogetherCurl.prepareApply> =
    lieTogetherCurl.prepareApply(bent);
  const necked: ReturnType<typeof lieTogetherNeck.prepareApply> =
    lieTogetherNeck.prepareApply(neck);
  const settled: IAutoMovieMotionHumanPosture = folded(
    necked(curled(shifted(travel), 1), 1),
    1,
  );
  const frameAt: ReturnType<typeof prepareLieTogetherFrame> =
    prepareLieTogetherFrame(partner);
  const origin: IAutoMovieMotionHumanCarryHumanPosture.IFrame = frameAt(
    context.offset,
  );
  const carry: ReturnType<typeof prepareCarryHumanPosture> =
    prepareCarryHumanPosture(origin);
  // The minimum-jerk ratio of the way through a span of the plan's times.
  function ratio(t: number, start: number, end: number): number {
    return AutoMovieEngineMotionSampling.minimumJerkShare(
      Math.min(1, Math.max(0, (t - start) / (end - start))),
    );
  }
  // Spooning, the free arm drapes over the partner (`lieTogetherDrape`).
  const drape: lieTogetherDrape.IDrape | undefined =
    p.way === "spoon"
      ? lieTogetherDrape.solve(
          body,
          settled,
          lower === "left" ? "right" : "left",
          partner.body,
          bones,
        )
      : undefined;
  const draped: ReturnType<typeof lieTogetherDrape.prepareWrite> | undefined =
    drape === undefined ? undefined : lieTogetherDrape.prepareWrite(drape);
  const support: IAutoMovieMotionHumanContactWindow["support"] =
    p.on === undefined
      ? { kind: "ground" }
      : { kind: "prop", subject: p.on.prop };
  const plan: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events: [{ name: "settled", ratio: settle / duration }],
    contacts: [
      { part: "back", kind: "lie", start: 0, end: 1, support },
      {
        part: own === "sternum" ? "chest" : "head",
        kind: "bear",
        region: own,
        start: settle / duration,
        end: 1,
        support: { kind: "person", subject: p.partner, region: theirs },
      },
    ],
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const k: number = ratio(t, folding, settle);
      const lain: IAutoMovieMotionHumanPosture =
        k >= 1
          ? settled
          : folded(
              necked(
                curled(shifted(AutoMovieEngineVector3.scale(travel, k)), k),
                k,
              ),
              ratio(t, 0, folding),
            );
      // The draping arm's goal throughout, which its trajectory lays.
      return carry(
        draped === undefined ? lain : draped(lain, ratio(t, 0, settle)),
      )(frameAt(context.offset + Math.min(duration, Math.max(0, t))));
    },
  };
  return drape === undefined
    ? plan
    : lieTogetherDrape.trajectory({
        context,
        plan,
        drape,
        settle,
        partner: p.partner,
      });
}
