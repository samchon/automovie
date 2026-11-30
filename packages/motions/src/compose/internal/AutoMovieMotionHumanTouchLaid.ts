import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanTouchEffector } from "./AutoMovieMotionHumanTouchEffector";
import { AutoMovieMotionHumanTouchForm } from "./AutoMovieMotionHumanTouchForm";
import { AutoMovieMotionHumanTouchPath } from "./AutoMovieMotionHumanTouchPath";
import { AutoMovieMotionHumanTouchUpright } from "./AutoMovieMotionHumanTouchUpright";
import { HumanTouchArmReference } from "./HumanTouchArmReference";

/*
 * An effector laid on a region at rest, before any stroke moves it: the arm
 * goal that lays it, what its two directions lie on by the touch's lay, the
 * elbow's hint for that goal, the arm solved there as the reference every
 * second of a stroke is held to, and the elbow settled with a hand that meets
 * its place end on. The touch stroke (`AutoMovieMotionHumanTouch`) and every
 * law that plans one read these once, on the entry posture.
 */
export namespace AutoMovieMotionHumanTouchLaid {
  /*
   * The elbow hint of a touch, solved once on the entry posture for the
   * effector laid on the region there.
   * Parameter body: The body.
   * Parameter posture: The entry posture.
   * Parameter side: The hand.
   * Parameter effector: The effector.
   * Parameter place: The region at the entry.
   * Parameter tangent: Which tangent.
   * Parameter along: What the effector's along axis lies on; the tangent when
   * absent.
   * Parameter facing: What the effector faces, when the lay needs it.
   * Parameter elbow: Where the elbow lies: the place of least strain, or `level`
   * with the shoulder; least strain when absent.
   * Parameter lean: With `upright`, how far the vessel leans toward the region,
   * degrees (`lie`); upright when absent.
   * Returns: The hint, world.
   */
  export function bend(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
    effector: IAutoMovieMotionHumanTouchEffector.IEffector,
    place: Pick<IAutoMovieMotionHumanTarget.IPlace, BendPlace>,
    tangent: IAutoMovieMotionHumanTouchForm.Tangent,
    along: IAutoMovieMotionHumanTouch.ITouch["lay"] = "tangent",
    facing?: IAutoMovieVector3,
    elbow: BendElbow = "natural",
    lean?: number,
  ): IAutoMovieVector3 {
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      place.normal,
    );
    const travel: IAutoMovieVector3 = AutoMovieMotionHumanTouchForm.tangent(
      normal,
      posture.yaw,
      tangent,
      side,
    );
    const g: IAutoMovieHumanLimbGoal = AutoMovieMotionHumanTouchEffector.goal(
      body,
      side,
      effector,
      place.point,
      ...lie(
        body,
        posture,
        side,
        along,
        place.point,
        normal,
        travel,
        facing,
        elbow,
        undefined,
        lean,
      ),
      AutoMovieMotionHumanBend.hang(body, posture, side),
      along === "reach",
    );
    return (
      elbow === "level"
        ? AutoMovieMotionHumanBend.level
        : AutoMovieMotionHumanBend.solve
    )({
      body,
      posture,
      side,
      point: g.point,
      rotation: g.rotation!,
      fallback: "hang",
    });
  }

  /*
   * The arm of a touch laid on its region, solved once on the entry posture
   * with the elbow's hint: the reference every second's fit of the touch is
   * held to (`ITouch.reference`), its forearm twist kept `MARGIN` degrees
   * inside the forearm's range.
   * Parameter body: The body.
   * Parameter posture: The entry posture.
   * Parameter side: The hand.
   * Parameter effector: The effector.
   * Parameter place: The region at the entry.
   * Parameter tangent: Which tangent.
   * Parameter hint: The elbow's hint (`bend`), world.
   * Parameter along: What the effector's along axis lies on; the tangent when
   * absent.
   * Parameter facing: What the effector faces, when the lay needs it.
   * Parameter elbow: Where the elbow lies, which `arm` lays the effector from;
   * natural when absent.
   * Parameter from: With `reach`, the elbow's place, world.
   * Parameter lean: With `upright`, how far the vessel leans toward the region,
   * degrees (`lie`); upright when absent.
   * Returns: The reference.
   */
  export function laid(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
    effector: IAutoMovieMotionHumanTouchEffector.IEffector,
    place: Pick<IAutoMovieMotionHumanTarget.IPlace, LaidPlace>,
    tangent: IAutoMovieMotionHumanTouchForm.Tangent,
    hint: IAutoMovieVector3,
    along: IAutoMovieMotionHumanTouch.ITouch["lay"] = "tangent",
    facing?: IAutoMovieVector3,
    elbow?: IAutoMovieMotionHumanTouch.ITouch["elbow"],
    from?: IAutoMovieVector3,
    lean?: number,
  ): NonNullable<IAutoMovieHumanLimbGoal["reference"]> {
    return reference(
      body,
      posture,
      side,
      rest(
        body,
        posture,
        side,
        effector,
        place,
        tangent,
        hint,
        along,
        facing,
        elbow,
        from,
        lean,
      ),
    );
  }

  /*
   * The laid arm's reference, from its actual fit and forearm range.
   */
  export const reference: typeof HumanTouchArmReference.reference =
    HumanTouchArmReference.reference;

  /*
   * Forearm twist room required by the laid reference, degrees.
   */
  export const MARGIN: number = HumanTouchArmReference.MARGIN;
  /*
   * The arm goal that lays an effector on a region at rest, before any lift or
   * travel: the goal `laid` solves and the wrist a lean is measured to.
   * Parameter body: The body.
   * Parameter posture: The posture the region and the heading are read on.
   * Parameter side: The hand.
   * Parameter effector: The effector.
   * Parameter place: The region.
   * Parameter tangent: Which tangent.
   * Parameter hint: The elbow's hint, world.
   * Parameter along: What the effector's along axis lies on; the tangent when
   * absent.
   * Parameter facing: What the effector faces, when the lay needs it.
   * Parameter elbow: Where the elbow lies, which `arm` lays the effector from;
   * natural when absent.
   * Parameter from: With `reach`, the elbow's place, world.
   * Parameter lean: With `upright`, how far the vessel leans toward the region,
   * degrees (`lie`); upright when absent.
   * Returns: The goal.
   */
  export function rest(
    body: IAutoMovieMotionHumanBody,
    posture: Pick<IAutoMovieMotionHumanPosture, RestPosture>,
    side: AutoMovieHumanSide,
    effector: IAutoMovieMotionHumanTouchEffector.IEffector,
    place: Pick<IAutoMovieMotionHumanTarget.IPlace, RestPlace>,
    tangent: IAutoMovieMotionHumanTouchForm.Tangent,
    hint: IAutoMovieVector3,
    along: IAutoMovieMotionHumanTouch.ITouch["lay"] = "tangent",
    facing?: IAutoMovieVector3,
    elbow?: IAutoMovieMotionHumanTouch.ITouch["elbow"],
    from?: IAutoMovieVector3,
    lean?: number,
  ): IAutoMovieHumanLimbGoal {
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      place.normal,
    );
    const travel: IAutoMovieVector3 = AutoMovieMotionHumanTouchForm.tangent(
      normal,
      posture.yaw,
      tangent,
      side,
    );
    const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      place.point,
      AutoMovieEngineVector3.scale(
        normal,
        AutoMovieMotionHumanTouchEffector.pad(body, side, effector),
      ),
    );
    const [faced, lying]: [IAutoMovieVector3, IAutoMovieVector3] = lie(
      body,
      posture,
      side,
      along,
      place.point,
      normal,
      travel,
      facing,
      elbow,
      from,
      lean,
    );
    return AutoMovieMotionHumanTouchEffector.goal(
      body,
      side,
      effector,
      at,
      faced,
      lying,
      hint,
      along === "reach",
    );
  }

  /*
   * The elbow's place of an effector that meets its place end on (`reach`),
   * settled with the hand it carries: the hand runs from the elbow to the
   * place, and the elbow is where the arm bends for that hand, so each is
   * solved from the other until they agree.
   * Parameter body: The body.
   * Parameter posture: The entry posture.
   * Parameter side: The hand.
   * Parameter effector: The effector.
   * Parameter place: The region at the entry.
   * Parameter tangent: Which tangent.
   * Parameter elbow: Where the elbow lies: the place of least strain, or `level`
   * with the shoulder; least strain when absent.
   * Returns: The elbow's place, world: the lay's origin and the bend hint.
   * A `reach` refusal on `elbow` when the elbow still
   * moves by more than the solver resolves after the rounds a halving would
   * need.
   */
  export function settled(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
    effector: IAutoMovieMotionHumanTouchEffector.IEffector,
    place: Pick<IAutoMovieMotionHumanTarget.IPlace, SettledPlace>,
    tangent: IAutoMovieMotionHumanTouchForm.Tangent,
    elbow: NonNullable<IAutoMovieMotionHumanTouch.ITouch["elbow"]> = "natural",
  ): IAutoMovieVector3 {
    let from: IAutoMovieVector3 | undefined;
    let hint: IAutoMovieVector3 = AutoMovieMotionHumanBend.hang(
      body,
      posture,
      side,
    );

    // Settled when the elbow moves less than the solver resolves it: its
    // swivel resolution (`AutoMovieEngineHingedArmSwivel.RESOLUTION`) swept on the upper
    // arm. Two elbows of one shoulder lie within two upper arms, so a
    // settling at least as fast as halving meets that within as many rounds
    // as halvings of two upper arms down to it; one still moving refuses.
    const tolerance: number =
      (body.measure.upperArm *
        AutoMovieEngineHingedArmSwivel.RESOLUTION *
        Math.PI) /
      180;
    const rounds: number =
      Math.ceil(Math.log2((2 * body.measure.upperArm) / tolerance)) + 1;
    let moved: number = Infinity;
    for (let round: number = 0; round < rounds && moved > tolerance; ++round) {
      const goal: IAutoMovieHumanLimbGoal = rest(
        body,
        posture,
        side,
        effector,
        place,
        tangent,
        hint,
        "reach",
        undefined,
        elbow,
        from,
      );
      const next: IAutoMovieVector3 = (
        elbow === "level"
          ? AutoMovieMotionHumanBend.level
          : AutoMovieMotionHumanBend.solve
      )({
        body,
        posture,
        side,
        point: goal.point,
        rotation: goal.rotation!,
        fallback: "hang",
      });
      // The line into the place runs from the elbow the arm takes for that
      // hand on this bend, so the hand laid on it continues the forearm.
      const taken: IAutoMovieVector3 = poseBones(
        body,
        resolveHumanPosture(body, {
          ...posture,
          limbs: { ...posture.limbs, [`${side}Arm`]: { ...goal, bend: next } },
        }),
        undefined,
        new Set<AutoMovieHumanoidBone>([`${side}LowerArm`]),
      ).get(`${side}LowerArm`)!.worldPosition;
      moved = Math.max(
        AutoMovieEngineVector3.distance(next, hint),
        AutoMovieEngineVector3.distance(taken, from ?? hint),
      );
      hint = next;
      from = taken;
    }
    if (moved > tolerance)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "elbow",
        value: elbow,
        feasible: null,
        reason: `the ${side} elbow and the hand it carries end on did not settle: after ${rounds} rounds the elbow still moved ${(moved * 1000).toFixed(1)} mm`,
        fix: "lay the effector across the region instead of end on, or move the region nearer the shoulder",
      });
    return hint;
  }

  /*
   * What an effector's facing and along axes lie on at a region: the region's
   * normal and the travel's tangent (`tangent`); the normal and the arm's own
   * direction across it (`arm`); the line from the elbow straight into the
   * place, with the along axis on the world's up as nearly as that line allows
   * (`reach`); or the world's up with the effector facing against a level
   * direction, the region's level normal unless one is given (`upright`); or
   * the touched limb's long axis (`facing`) square to the normal (`limb`). An
   * `upright` region facing straight up or down with no direction given, and a
   * `reach` line that runs straight up or down, fall back to the travel's
   * tangent for the along axis.
   * Parameter body: The body.
   * Parameter posture: The posture the heading and the elbow are read on.
   * Parameter side: The hand.
   * Parameter lay: What the along axis lies on; the tangent when absent.
   * Parameter point: The region's point, world.
   * Parameter normal: The region's outward unit normal, world.
   * Parameter travel: The travel's unit tangent on the region, world.
   * Parameter facing: With `upright`, the level direction the effector faces
   * against; the region's level normal when absent. With `limb`, the touched
   * limb's long axis; the travel when absent.
   * Parameter elbow: Where the elbow lies, which `arm` and `reach` lay the effector
   * from; the place of least strain when absent.
   * Parameter from: With `reach`, the elbow's place, world; read from the body's
   * measures when absent.
   * Parameter lean: With `upright`, how far the vessel's axis leans from the
   * world's up toward the region, degrees, the facing turned with it; upright
   * when absent.
   * Returns: The direction the effector faces against and the direction its
   * along axis lies on, world, as `AutoMovieMotionHumanTouchEffector.goal`
   * takes them.
   */
  export function lie(
    body: IAutoMovieMotionHumanBody,
    posture: Pick<IAutoMovieMotionHumanPosture, LiePosture>,
    side: AutoMovieHumanSide,
    lay: IAutoMovieMotionHumanTouch.ITouch["lay"],
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    travel: IAutoMovieVector3,
    facing?: IAutoMovieVector3,
    elbow?: IAutoMovieMotionHumanTouch.ITouch["elbow"],
    from?: IAutoMovieVector3,
    lean: number = 0,
  ): [IAutoMovieVector3, IAutoMovieVector3] {
    if (lay === "arm")
      return [
        normal,
        AutoMovieMotionHumanTouchPath.lay(
          body,
          posture,
          side,
          point,
          normal,
          travel,
          elbow,
        ),
      ];
    if (lay === "reach") {
      // The effector's facing axis runs along that line into the place, and
      // its along axis lies on the world's up as nearly as that allows.
      const way: IAutoMovieVector3 = AutoMovieMotionHumanTouchPath.reach(
        body,
        posture,
        side,
        point,
        elbow,
        from,
      );
      const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        up,
        AutoMovieEngineVector3.scale(way, AutoMovieEngineVector3.dot(up, way)),
      );
      return [
        AutoMovieEngineVector3.scale(way, -1),
        AutoMovieEngineVector3.length(across) > 1e-6
          ? AutoMovieEngineVector3.normalize(across)
          : travel,
      ];
    }
    if (lay === "limb") {
      // A flat effector lies along the touched limb, square to the normal,
      // where the segment does not curve away under it.
      const axis: IAutoMovieVector3 = facing ?? travel;
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        axis,
        AutoMovieEngineVector3.scale(
          normal,
          AutoMovieEngineVector3.dot(axis, normal),
        ),
      );
      return [
        normal,
        AutoMovieEngineVector3.length(across) > 1e-6
          ? AutoMovieEngineVector3.normalize(across)
          : travel,
      ];
    }
    if (lay !== "upright") return [normal, travel];
    const toward: IAutoMovieVector3 = facing ?? normal;
    const level: number = Math.hypot(toward.x, toward.z);
    if (level <= 1e-6) return [normal, travel];
    const faced: IAutoMovieVector3 = {
      x: toward.x / level,
      y: 0,
      z: toward.z / level,
    };
    // A vessel leaned toward the face, its facing turned with it.
    const turn: IAutoMovieQuaternion = AutoMovieMotionHumanTouchUpright.tip(
      normal,
      lean,
    );
    return [
      AutoMovieEngineQuaternion.rotateVector(turn, faced),
      AutoMovieEngineQuaternion.rotateVector(turn, { x: 0, y: 1, z: 0 }),
    ];
  }
}

/*
 * The alternatives of `LiePosture`'s site.
 */
type LiePosture = "root" | "yaw";

/*
 * The alternatives of `SettledPlace`'s site.
 */
type SettledPlace = "point" | "normal";

/*
 * The alternatives of `RestPlace`'s site.
 */
type RestPlace = "point" | "normal";

/*
 * The alternatives of `RestPosture`'s site.
 */
type RestPosture = "root" | "yaw";

/*
 * The alternatives of `LaidPlace`'s site.
 */
type LaidPlace = "point" | "normal";

/*
 * The alternatives of `BendElbow`'s site.
 */
type BendElbow = "natural" | "level";

/*
 * The alternatives of `BendPlace`'s site.
 */
type BendPlace = "point" | "normal";
