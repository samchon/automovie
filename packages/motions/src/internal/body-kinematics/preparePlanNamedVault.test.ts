import { AutoMovieArchetypeTable } from "@automovie/archetypes";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCrossingVault,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanSport,
} from "../../index";
import { preparePose } from "../collider-audit/auto-movie-motion-human-audit-tangle/preparePose";
import { prepareHumanCollidersPlaced } from "../collider-placement/prepareHumanCollidersPlaced";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";

describe("named step vault", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const table: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "vault",
    requireArchetypeFixture(AutoMovieArchetypeTable.create({ kind: "coffee" })),
    { at: { x: 0, y: 0, z: 0.65 }, yaw: 0, fixed: true },
  );
  const fixture: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0.65 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  type Distance = ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapePairDistance>;
  const place: ReturnType<typeof prepareHumanCollidersPlaced<Distance[]>> =
    prepareHumanCollidersPlaced(body, body.colliders.bones,
      (segment: IAutoMovieMotionHumanColliders.ISegment): Distance[] =>
        segment.shapes.flatMap((shape: IAutoMoviePhysicalShape): Distance[] =>
          table.shapes!.map((barrier: IAutoMoviePhysicalShape): Distance =>
            AutoMovieCorePhysics.preparePhysicalShapePairDistance(shape, barrier),
          ),
        ),
    );
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const intersections: ReturnType<typeof preparePose> = preparePose(body);

  for (const hand of ["left", "right"] as const)
    test(`keeps the ${hand} palm and opposite foot on the top without crossing the table`, (): void => {
      let completeResolutions: number = 0;
      const actor: IAutoMovieMotionHumanBody = {
        ...body,
        poseResolution: {
          ...body.poseResolution,
          resolveMap(pose: IAutoMoviePose): IAutoMovieResolvedBones {
            ++completeResolutions;
            return body.poseResolution.resolveMap(pose);
          },
        },
      };
      const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrossingVault> =
        motionActionContext<IAutoMovieMotionHumanCrossingVault>(
          actor, { kind: "vault", over: { prop: "vault", point: "top" }, hand }, { props: [table] },
        );
      const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
        AutoMovieMotionHumanSport.parkourVault(context),
      );
      const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
        AutoMovieMotionHumanEvaluator.prepareRead(actor, plan);
      // Reopening the free shoulder at playback resolves the entire body
      // again and can move it after the swept path was checked.
      const prepared: number = completeResolutions;
      for (const t of [2.25, 2.125, 2.25])
        read(t, [], undefined, context.entry.posture);
      assert.equal(completeResolutions, prepared, "a held transfer reopened its arm fit");
      const step: AutoMovieHumanSide = hand === "right" ? "left" : "right";
      const wrist: "leftHand" | "rightHand" = `${hand}Hand`;
      const toe: "leftToes" | "rightToes" = `${step}Toes`;
      const holds: readonly IAutoMovieMotionHumanContactWindow[] = plan.contacts.filter(
        ({ support }: IAutoMovieMotionHumanContactWindow): boolean =>
          support.kind === "prop" && support.subject === "vault",
      );
      assert.deepEqual(
        holds.map(({ part }: IAutoMovieMotionHumanContactWindow): string => part).sort(),
        [`${hand}Hand`, `${step}Foot`].sort(),
      );
      const anchors: Map<string, IAutoMovieVector3> = new Map();
      const times: Set<number> = new Set([
        ...plan.events.map(({ time }: IAutoMovieMotionEvent): number => time),
        ...Array.from({ length: Math.ceil(plan.end * 96) }, (_: unknown, i: number): number => i / 96),
        plan.end,
      ]);
      for (const time of [...times].sort((a: number, b: number): number => a - b)) {
        const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
          display(read(time, [], undefined, context.entry.posture)),
        );
        const gaps: Map<string, number> = new Map();
        for (const { a, b, depth } of intersections(bones))
          assert.ok(depth <= AutoMovieCoreFilmTolerance.SELF, `${a} and ${b} at ${time} s overlap by ${depth} m`);
        for (const { bone, pose, prepared } of place(bones))
          for (const distance of prepared) {
            const gap: number = distance(pose, fixture);
            assert.ok(gap >= -AutoMovieCoreFilmTolerance.RIGID, `${bone} at ${time} s, gap ${gap} m`);
            gaps.set(bone, Math.min(gaps.get(bone) ?? Infinity, gap));
          }
        for (const { part, start, end } of holds) {
          if (time < start * plan.end || time > end * plan.end) continue;
          const palm: boolean = part === wrist;
          const gap: number = Math.min(gaps.get(part) ?? Infinity, palm ? Infinity : gaps.get(toe) ?? Infinity);
          assert.ok(gap <= AutoMovieCoreFilmTolerance.SITE, `${part} at ${time} s, gap ${gap} m`);
          const point: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex[palm ? wrist : toe]]!.worldPosition;
          const anchor: IAutoMovieVector3 = anchors.get(part) ?? point;
          anchors.set(part, anchor);
          const slip: number = AutoMovieCoreVector3.distance(point, anchor);
          assert.ok(slip <= AutoMovieCoreFilmTolerance.SITE, `${part} at ${time} s, slip ${slip} m`);
        }
      }
      assert.equal(anchors.size, 2);
    });
});
