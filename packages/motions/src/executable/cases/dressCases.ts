import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanDress,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCollidersDistance } from "../../internal/collider-distance/prepareHumanCollidersDistance";
import { prepareFrame as humanHandPrepareFrame } from "../../internal/hand-placement/human-hand/prepareFrame";
import { STRIKING_ROLL_LIMITS } from "../../internal/striking-held/STRIKING_ROLL_LIMITS";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanWardrobe } from "../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { dressCaseWearable } from "./internal/dressCaseWearable";
import { everydayVerdicts } from "./internal/everydayVerdicts";

/*
 * Capture cases of the dressing family, from quiet standing, the item first
 * taken up by its `hold` in the right hand from before the body, for its use:
 * worn on its region (`HumanGraspUse.IUse`, line `worn`): `dress-hat` (the hat
 * carried onto the crown, the left palm on the temple beside the brim) and
 * `dress-glasses` (the glasses carried onto the nose's
 * bridge, the left index fingertip at the ear).
 *
 * Every case reports foot slip at most 5 mm and no range-of-motion overshoot.
 * Beyond that: at `stroke` the item's `wear` socket within the held-tool bound
 * (`STRIKING_ROLL_LIMITS.MISS`) of its region on the displayed head, and the left
 * hand's surface within the skin's give a hand resting on the body is allowed
 * (`AutoMovieCoreFilmTolerance.SELF`) of its place there; no hand surface
 * inside the head or neck colliders by more than 10 mm through the action
 * (decision 11's penetration bound); and each upper arm's displayed elevation,
 * its angle from the chest's downward axis, at most 121 degrees, the smaller of
 * the functional ranges of daily tasks (flexion 121, abduction 128, Namdari et
 * al. 2012, the issue's ADL ranges). The elevation is read on the displayed
 * bones, since a joint's clinical flexion and abduction channels alias each
 * other once the arm is raised past the horizontal and turned.
 * Parameter bodies: The sweep bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function* dressCases(
  bodies: readonly string[] = ["m-average"],
): Iterable<IMotionCaptureCase> {
  const out: IMotionCaptureCase[] = [];
  for (const id of bodies) {
    const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    for (const item of ["hat", "glasses"] as const) {
      const name = `dress-${item}${suffix}`;
      const performance: IAutoMovieMotionHumanPerformance.IView | null =
        FamilyCaseKit.attempt(out, name, () => FamilyCaseKit.perform(
          "dress",
          [{ subject: "a", body: who.body }],
          AutoMovieMotionHumanChain.subject("a")
            .play({ name: "pickUp", template: AutoMovieMotionHumanHandling.pickUp, params: {
              prop: "item",
              handle: "hold",
              hand: "right",
              use: {
                tip: "wear",
                line: "worn",
                at: { region: WORN[item] },
                round: item === "hat",
              },
            } })
            .play({
              name: "dress",
              params: { item, prop: "item", hand: "right" },
              template: AutoMovieMotionHumanWardrobe.dress,
            }).node,
          [
            dressCaseWearable(item, {
              x: -0.2,
              y: who.body.measure.hipHeight,
              z: 0.35,
            }),
          ],
        ));
      if (performance === null) continue;
      const colliders: ReturnType<typeof prepareHumanCollidersDistance> =
        prepareHumanCollidersDistance(who.body);
      const act: IAutoMovieMotionHumanSegment = performance
        .segments("a")
        .find(
          (s: IAutoMovieMotionHumanSegment): boolean => s.name === "dress",
        )!;
      const stroke: number =
        act.offset +
        act.motion.events.find((e): boolean => e.name === "stroke")!.time;
      const bonesOf: ReturnType<typeof performance.bones> =
        performance.bones("a");
      const propAt: ReturnType<typeof performance.prop> =
        performance.prop("item");
      // Each hand's surface point, prepared once for the item's use.
      function prepareSurface(
        side: AutoMovieHumanSide,
      ): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
        if (item !== "hat") {
          const frame: ReturnType<typeof humanHandPrepareFrame> =
            humanHandPrepareFrame(who.body, side, "indexTip", "point");
          return (bones) => frame(bones).point;
        }
        const place: ReturnType<
          typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
        > = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          who.body.surfaces.sockets[side === "left" ? "palmLeft" : "palmRight"],
        );
        const bone: number = AutoMovieCoreBoneIndex[`${side}Hand`];
        return (bones) => place(bones[bone]!).point;
      }
      const surface: Record<
        AutoMovieHumanSide,
        (bones: IAutoMovieResolvedBones) => IAutoMovieVector3
      > = { left: prepareSurface("left"), right: prepareSurface("right") };
      // The free left hand's place on the head, prepared once.
      function prepareWant(
        side: AutoMovieHumanSide,
      ): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
        const Side: "Left" | "Right" = side === "left" ? "Left" : "Right";
        const region: AutoMovieHumanoidRegion =
          item === "hat" ? `temple${Side}` : `ear${Side}`;
        const frame = who.body.surfaces.regions[region];
        const place: ReturnType<
          typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
        > =
          AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
            frame,
          );
        const bone: number = AutoMovieCoreBoneIndex[frame.bone];
        return (bones) => place(bones[bone]!).point;
      }
      const want: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 =
        prepareWant("left");
      const bones: IAutoMovieResolvedBones = bonesOf(stroke);
      const region = who.body.surfaces.regions[WORN[item]];
      const regionPlace: ReturnType<
        typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
      > =
        AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          region,
        );
      const frame: IAutoMovieRigidTransform = propAt(stroke);
      const steadied: number = AutoMovieCoreVector3.length(
        AutoMovieCoreVector3.subtract(surface.left(bones), want(bones)),
      );
      const placed: number = AutoMovieCoreVector3.length(
        AutoMovieCoreVector3.subtract(
          AutoMovieCoreVector3.add(
            frame.position,
            AutoMovieCoreQuaternion.rotateVector(
              frame.rotation,
              dressCaseWearable.WEAR[item].translation,
            ),
          ),
          regionPlace(bones[AutoMovieCoreBoneIndex[region.bone]]!).point,
        ),
      );
      let inside: number = Infinity;
      let elevation: number = 0;
      for (let t: number = 0; t <= performance.end + 1e-9; t += 1 / 24) {
        const all = bonesOf(t);
        const head: (IAutoMovieResolvedBone | undefined)[] = [];
        head[AutoMovieCoreBoneIndex.head] = all[AutoMovieCoreBoneIndex.head];
        head[AutoMovieCoreBoneIndex.neck] = all[AutoMovieCoreBoneIndex.neck];
        const distance: ReturnType<typeof colliders> = colliders(head);
        for (const side of ["left", "right"] as const) {
          inside = Math.min(inside, distance(surface[side](all)).distance);
          const along: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
            AutoMovieCoreVector3.subtract(
              all[AutoMovieCoreBoneIndex[`${side}LowerArm`]]!.worldPosition,
              all[AutoMovieCoreBoneIndex[`${side}UpperArm`]]!.worldPosition,
            ),
          );
          const down: IAutoMovieVector3 =
            AutoMovieCoreQuaternion.rotateVector(
              all[AutoMovieCoreBoneIndex.chest]!.worldRotation,
              { x: 0, y: -1, z: 0 },
            );
          elevation = Math.max(
            elevation,
            (Math.acos(
              Math.min(
                1,
                Math.max(-1, AutoMovieCoreVector3.dot(along, down)),
              ),
            ) *
              180) /
              Math.PI,
          );
        }
      }
      out.push({
        name,
        times: FamilyCaseKit.times(performance, 0.15, [[stroke, "on"]]),
        performers: [FamilyCaseKit.figure(performance, who.man)],
        verdicts: [
          ...everydayVerdicts.standard(performance, "a", who.body),
          everydayVerdicts.within(
            "item's wear socket on its region",
            placed,
            STRIKING_ROLL_LIMITS.MISS,
            "mm",
          ),
          everydayVerdicts.within(
            "free hand on its place on the head",
            steadied,
            AutoMovieCoreFilmTolerance.SELF,
            "mm",
          ),
          everydayVerdicts.within(
            "hand inside the head or neck",
            Math.max(0, -inside),
            0.01,
            "mm",
          ),
          everydayVerdicts.within(
            "shoulder elevation within daily range",
            elevation,
            121,
            "deg",
          ),
        ],
      });
    }
    // Release this body's performances before the next body is built.
    yield* out.splice(0);
  }
  yield* out;
}

/*
 * The head region each item is worn on, as the dress law lays it.
 */
const WORN: Readonly<
  Record<IAutoMovieMotionHumanDress.Item, AutoMovieHumanoidRegion>
> = {
  hat: "crown",
  glasses: "noseBridge",
};
