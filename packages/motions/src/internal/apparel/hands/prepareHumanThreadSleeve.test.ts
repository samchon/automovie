import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanPerformance } from "../../../primitives/human/perform/AutoMovieMotionHumanPerformance";
import { AutoMovieMotionHumanPosture } from "../../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { AutoMovieMotionHumanWardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { requireArchetypeFixture } from "../../object-affordances/requireArchetypeFixture";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { COAT_PARTNER_COLLAR } from "../../wardrobe/COAT_PARTNER_COLLAR";
import { wardrobeAffordanceFrame } from "./wardrobeAffordanceFrame";

describe("prepareHumanThreadSleeve", async () => {
  const classes = ["m-average", "f-small"] as const;
  const bodies: readonly IAutoMovieMotionHumanBody[] = await Promise.all(
    classes.map((name) => humanFixtureBody(name)),
  );
  const jacket = requireArchetypeFixture(
    AutoMovieArchetypeStageJacket.create({
      id: "jacket",
      width: 0.39,
      depth: 0.3,
      sleeveWidth: 0.19,
      sleeveLength: 0.04,
      length: 0.48,
      zipTravel: 0.15,
    }),
  );

  test("a jacket laid on the collar stays seated there for the sleeves that follow", () => {
    const wear: IAutoMovieAffordance = jacket.affordances!.find(
      (site: IAutoMovieAffordance): boolean => site.id === "wear",
    )!;
    const socket: IAutoMovieRigidTransform = wardrobeAffordanceFrame(wear);
    const off: string[] = bodies.flatMap((body, index) => {
      const played = AutoMovieMotionHumanPerformance.prepare({
        seed: "jacket-seat",
        performers: [{
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        }],
        props: [
          AutoMovieMotionHumanObject.prop("jacket", jacket, {
            at: { x: 0, y: 1.06, z: 0.24 },
            yaw: 0,
          }),
        ],
        composition: AutoMovieMotionHumanChain.subject("a")
          .play({
            name: "pickUp",
            template: AutoMovieMotionHumanHandling.pickUp,
            params: { prop: "jacket", handle: "hold", hand: "left", lift: 0.02 },
          })
          .play({
            name: "jacketOn",
            template: AutoMovieMotionHumanWardrobe.jacketOn,
            params: { prop: "jacket", hand: "left" },
          }).node,
      });
      if (!played.success)
        return [`${classes[index]}: ${played.errors.map((error) => error.reason).join("; ")}`];
      const film = played.value;
      const frame: (t: number) => IAutoMovieRigidTransform = film.prop("jacket");
      const bones: (t: number) => IAutoMovieResolvedBones = film.bones("a");
      // The performer faces +Z throughout, so the collar offset is unturned.
      const collar = (t: number): IAutoMovieVector3 => {
        const read: IAutoMovieResolvedBones = bones(t);
        return AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.prepareLerp(
            read[AutoMovieCoreBoneIndex.leftUpperArm]!.worldPosition,
            read[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition,
          )(0.5),
          COAT_PARTNER_COLLAR,
        );
      };
      const seat = (t: number): IAutoMovieVector3 =>
        AutoMovieCoreRigidTransform.prepareCompose(frame(t))(socket).position;
      const gap = (t: number): number => AutoMovieCoreVector3.distance(seat(t), collar(t));
      if (gap(film.end) <= AutoMovieCoreFilmTolerance.SITE) return [];
      // The same seat read on the active posture, before any layer: the hand
      // carries the jacket with the offset it had while held at 1 s.
      const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
      const hand = (read: IAutoMovieResolvedBones): IAutoMovieRigidTransform => {
        const bone = read[AutoMovieCoreBoneIndex.leftHand]!;
        return { position: bone.worldPosition, rotation: bone.worldRotation };
      };
      const grip: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareRelative(
        hand(bones(1)),
      )(frame(1));
      const planned = (t: number): { seat: IAutoMovieVector3; collar: IAutoMovieVector3 } => {
        const read: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
          display(film.posture("a")(t)),
        );
        return {
          seat: AutoMovieCoreRigidTransform.prepareCompose(
            AutoMovieCoreRigidTransform.prepareCompose(hand(read))(grip),
          )(socket).position,
          collar: AutoMovieCoreVector3.add(
            AutoMovieCoreVector3.prepareLerp(
              read[AutoMovieCoreBoneIndex.leftUpperArm]!.worldPosition,
              read[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition,
            )(0.5),
            COAT_PARTNER_COLLAR,
          ),
        };
      };
      const window: number[] = Array.from({ length: 81 }, (_, i) => 1.5 + i * 0.01);
      const best: number = window.reduce((a, t) => {
        const p = planned(t);
        const q = planned(a);
        return AutoMovieCoreVector3.distance(p.seat, p.collar) < AutoMovieCoreVector3.distance(q.seat, q.collar) ? t : a;
      });
      const plannedAt = planned(best);
      const shownGrip: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareRelative(
        hand(bones(best)),
      )(frame(best));
      const samples: number[] = Array.from({ length: 401 }, (_, i) => (film.end * i) / 400);
      const nearest: number = samples.reduce((best, t) => (gap(t) < gap(best) ? t : best));
      return [
        `${classes[index]}: the wear socket lies ${(gap(film.end) * 1000).toFixed(1)} mm from the collar at ${film.end.toFixed(3)} s, ` +
          `nearest ${(gap(nearest) * 1000).toFixed(1)} mm at ${nearest.toFixed(3)} s; ` +
          samples.filter((_, i) => i % 40 === 0).map((t) => `${t.toFixed(2)}:${(gap(t) * 1000).toFixed(0)}`).join(" ") +
          `; at nearest turned ${(AutoMovieCoreQuaternion.angle(AutoMovieCoreRigidTransform.prepareCompose(frame(nearest))(socket).rotation, AutoMovieCoreQuaternion.identity()) * 180 / Math.PI).toFixed(1)} deg` +
          `; socket - collar ${JSON.stringify(AutoMovieCoreVector3.subtract(seat(film.end), collar(film.end)))}, yaw ${film.posture("a")(film.end).yaw}` +
          `; socket turned ${(AutoMovieCoreQuaternion.angle(AutoMovieCoreRigidTransform.prepareCompose(frame(film.end))(socket).rotation, AutoMovieCoreQuaternion.identity()) * 180 / Math.PI).toFixed(1)} deg from the collar`,
        `  on the active posture the seat comes nearest the collar at ${best.toFixed(2)} s: ${(AutoMovieCoreVector3.distance(plannedAt.seat, plannedAt.collar) * 1000).toFixed(1)} mm; ` +
          `displayed hand ${(AutoMovieCoreVector3.distance(hand(bones(best)).position, hand(body.poseResolution.resolveMap(display(film.posture("a")(best)))).position) * 1000).toFixed(1)} mm from the posture's hand; ` +
          `grip offset drift ${(AutoMovieCoreVector3.distance(shownGrip.position, grip.position) * 1000).toFixed(1)} mm; ` +
          `released seat vs earlier collars: ${Array.from({ length: 21 }, (_, i) => (best * i) / 20).map((t) => `${t.toFixed(2)}:${(AutoMovieCoreVector3.distance(plannedAt.seat, planned(t).collar) * 1000).toFixed(0)}`).join(" ")}`,
        ...(played.warnings ?? []).map((warning) => `  warning ${warning.axis}: ${warning.reason}`),
      ];
    });
    assert.deepEqual(off, []);
  });
});
