import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanFlinch,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanReaction,
} from "../../../index";
import { requireArchetypeFixture } from "../../test/requireArchetypeFixture";

import { heldToolContext } from "../../test/motions/heldToolContext";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { flinch } from "./flinch";

describe("flinch", (): void => {
  test("rises to the stroke with the reflex cut tables, fresh on each call", async (): Promise<void> => {
    const body: Awaited<ReturnType<typeof humanFixtureBody>> = await humanFixtureBody("m-average");
    const first: IAutoMovieMotionHumanPrepared = requireMotionValue(flinch(
      motionActionContext<IAutoMovieMotionHumanFlinch.IParams>(body, { intensity: 0.7 }),
    ));
    const second: IAutoMovieMotionHumanPrepared = requireMotionValue(flinch(
      motionActionContext<IAutoMovieMotionHumanFlinch.IParams>(body, { intensity: 0.7 }),
    ));
    assert.equal(first.decisive, "stroke");
    assert.ok(first.events.some(({ name }) => name === "stroke"));
    assert.deepEqual(
      Object.keys(first.interrupts).sort(),
      ["any", "borne", "defend", "guard", "knockdown", "stagger"],
    );
    assert.deepEqual(Object.keys(first.accepts ?? {}), ["any"]);
    assert.deepEqual(second.interrupts, first.interrupts);
    assert.notEqual(second.interrupts, first.interrupts);
    assert.notEqual(second.accepts, first.accepts);
  });

  test("refuses the intensity and reads no entry, draw or limit input", async (): Promise<void> => {
    const body: Awaited<ReturnType<typeof humanFixtureBody>> = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFlinch.IParams> =
      motionActionContext<IAutoMovieMotionHumanFlinch.IParams>(body, { intensity: 0 });
    const guarded: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFlinch.IParams> = {
      ...context,
      get entry(): never {
        throw new Error("a refused intensity must not read the entry");
      },
      get skill(): never {
        throw new Error("a refused intensity must not read the skill");
      },
      random: (): never => {
        throw new Error("a refused intensity must not draw");
      },
    };
    const result: ReturnType<typeof flinch> = flinch(guarded);
    assert.equal(result.value, null);
    assert.partialDeepStrictEqual(readMotionFinding(result), {
      kind: "parameter", axis: "intensity", value: 0,
    });
  });

  test("covers only a free hand and keeps every held grip, with one or both hands occupied", async (): Promise<void> => {
    const fixture: heldToolContext.IFixture = await heldToolContext();
    const both: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFlinch.IParams> =
      fixture.context<IAutoMovieMotionHumanFlinch.IParams>({ intensity: 0.7 });
    const single: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFlinch.IParams> = {
      ...both,
      entry: { ...both.entry, holds: { right: "tool" } },
    };
    const cases: readonly {
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFlinch.IParams>;
      held: readonly (readonly [AutoMovieHumanSide, string])[];
      free: readonly AutoMovieHumanSide[];
    }[] = [
      { context: single, held: [["right", "tool"]], free: ["left"] },
      { context: both, held: [["right", "tool"], ["left", "resting"]], free: [] },
    ];
    for (const { context, held, free } of cases) {
      const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(flinch(context));
      const covered: (side: AutoMovieHumanSide) => boolean = (side: AutoMovieHumanSide): boolean =>
        plan.tracks.some((track) => track.type === "limb" && track.limb === `${side}Arm`);
      const closed: (side: AutoMovieHumanSide) => boolean = (side: AutoMovieHumanSide): boolean =>
        plan.tracks.some((track) =>
          track.type === "joint" &&
          track.entered !== true &&
          track.blend === "replace" &&
          track.bone === `${side}MiddleProximal`);
      for (const [side, subject] of held) {
        // Flinch authors no grip: the held prop stays in the entry's custody,
        // neither launched nor touched by a contact window of that hand.
        assert.equal(context.entry.holds[side], subject, `the ${side} hand enters holding ${subject}`);
        assert.ok(!plan.launches.some(({ prop }) => prop === subject), `${subject} is not launched`);
        assert.ok(
          !plan.contacts.some(({ part }) => part === `${side}Hand`),
          `no contact window re-grips or releases the held ${side} hand`,
        );
        assert.equal(covered(side), false, `no cover reaches with the held ${side} hand`);
        assert.equal(closed(side), false, `the held ${side} hand is not closed`);
      }
      for (const side of free) {
        assert.ok(covered(side), `the free ${side} hand covers the face`);
        assert.ok(closed(side), `the free ${side} hand closes`);
      }
      assert.deepEqual(
        plan.interrupts.any?.map(({ keep }) => keep),
        [["grip"]],
        "a cut into any action keeps every held grip",
      );
    }
  });

  test("keeps a held cup in the same hand and grip through the stroke, on any seek order", async (): Promise<void> => {
    const body: Awaited<ReturnType<typeof humanFixtureBody>> = await humanFixtureBody("m-average");
    const cup: IAutoMovieMotionHumanProp = {
      ...AutoMovieMotionHumanObject.prop(
        "cup",
        requireArchetypeFixture(AutoMovieArchetypeDrinkware.create({ kind: "cup" })),
        { type: "floor", at: { x: 0, y: 0.9, z: 0.4 }, yaw: 0 },
      ),
      held: { subject: "actor", side: "right", site: "body" },
    };
    const prepared: IAutoMovieResult<AutoMovieMotionHumanPerformance, IAutoMovieMotionError> =
      AutoMovieMotionHumanPerformance.prepare({
      seed: "flinch-cup",
      performers: [{
        subject: "actor",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      props: [cup],
      composition: AutoMovieMotionHumanChain.subject("actor").play({
        name: "flinch",
        template: AutoMovieMotionHumanReaction.flinch,
        params: { intensity: 0.7 },
      }).node,
    });
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const performance: AutoMovieMotionHumanPerformance = prepared.value;
    const segment: IAutoMovieMotionHumanSegment = performance.segments("actor")[0]!;
    assert.equal(segment.context.entry.holds.right, "cup", "the right hand enters holding the cup");
    const stroke: number = segment.offset +
      segment.motion.events.find(({ name }) => name === "stroke")!.time;
    const holderAt: IAutoMovieMotionHumanPropReader["holderAt"] = segment.context.prop("cup").holderAt;
    assert.ok(holderAt !== undefined, "the cup reader reports its holder");
    const bones: (t: number) => IAutoMovieResolvedBones =
      performance.preparePerformer("actor").prepareBones(["rightHand"]);
    const propAt: (t: number) => IAutoMovieRigidTransform = performance.prop("cup");
    const relative: (t: number) => IAutoMovieRigidTransform = (t: number): IAutoMovieRigidTransform => {
      const wrist: IAutoMovieResolvedBone = bones(t)[AutoMovieCoreBoneIndex.rightHand]!;
      return AutoMovieCoreRigidTransform.prepareRelative({
        position: wrist.worldPosition,
        rotation: wrist.worldRotation,
      })(propAt(t));
    };
    const before: number = segment.offset;
    const opening: IAutoMovieRigidTransform = relative(before);
    const attitude: number = (AutoMovieCoreFilmTolerance.SITE_ATTITUDE * Math.PI) / 180;
    // Seek out of order: end, peak, start, peak again, mid-rise.
    const seeks: readonly number[] = [
      segment.end, stroke, before, stroke, (before + stroke) / 2, segment.end,
    ];
    const seen: Map<number, IAutoMovieRigidTransform> = new Map();
    for (const t of seeks) {
      assert.deepEqual(holderAt(t), { subject: "actor", side: "right" }, `the right hand holds the cup at ${t} s`);
      const shown: IAutoMovieRigidTransform = relative(t);
      assert.ok(
        AutoMovieCoreVector3.distance(shown.position, opening.position) <= AutoMovieCoreFilmTolerance.SITE &&
          AutoMovieCoreQuaternion.angle(shown.rotation, opening.rotation) <= attitude,
        `the cup keeps its opening grip at ${t} s`,
      );
      const earlier: IAutoMovieRigidTransform | undefined = seen.get(t);
      if (earlier !== undefined) {
        const exact: boolean =
          nclose(shown.position.x, earlier.position.x, 0) &&
          nclose(shown.position.y, earlier.position.y, 0) &&
          nclose(shown.position.z, earlier.position.z, 0) &&
          nclose(shown.rotation.x, earlier.rotation.x, 0) &&
          nclose(shown.rotation.y, earlier.rotation.y, 0) &&
          nclose(shown.rotation.z, earlier.rotation.z, 0) &&
          nclose(shown.rotation.w, earlier.rotation.w, 0);
        assert.ok(exact, `a reseek at ${t} s reads the same grip`);
      }
      seen.set(t, shown);
    }
  });
});