import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSeated,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Verify the public seat transitions on their authored clocks.
 *
 * Scenarios:
 * 1. A level chair takes the displayed seat bones on its fitted clock.
 *    A clock with no descent time refuses.
 * 2. A rise releases that seat at 0.9 s and reaches standing at 2.15 s.
 *    Standing and perched entries refuse on base. Missing armrests refuse
 *    on push.
 * 3. A scoot moves right by 5 cm while the seat bears across both events.
 * 4. A chair whose target changes at settlement uses the newly admitted arm
 *    and seat paths.
 *    Reversed events and excess planted reach are refused.
 *
 */
export async function test_motions_authoring_base_seat_transitions(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const seat: IAutoMovieMotionHumanSeated.ISeat = {
    at: {
      x: 0,
      y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
      z: body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z - 0.1,
    },
    yaw: 0,
    depth: 0.45,
  };
  const measured = AutoMovieMotionHumanBase.prepareSeating(entry, { seat });
  const down = AutoMovieMotionHumanPhases.sequence(entry, {
    phases: [
      {
        name: "lower",
        length: measured.times.contact,
        fixed: true,
        event: false,
      },
      {
        name: "touch",
        length: measured.times.seated - measured.times.contact,
        fixed: true,
        event: false,
      },
      {
        name: "settled",
        length: measured.end - measured.times.seated,
        fixed: true,
        event: false,
      },
    ],
  });
  refuses("parameter", "seated", () =>
    AutoMovieMotionHumanBase.sitDown(entry, {
      phases: down,
      times: { seated: "lower" },
      seat,
    }),
  );
  const sitting: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(entry, {
      phases: down,
      base: AutoMovieMotionHumanBase.sitDown(entry, {
        phases: down,
        times: { contact: "touch", seated: "settled" },
        seat,
      }),
      parts: [],
    });
  const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(body, sitting);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const seatFrame = body.surfaces.sockets.seat;
  const project =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      seatFrame,
    );
  const bearing: IAutoMovieMotionHumanPreparedContact = seatWindow(sitting);
  const ended: IAutoMovieMotionHumanPrepared["ends"] = sitting.ends;
  assert.equal(ended?.kind, "seated");
  assert.ok(ended);
  assert.ok(nclose(event(sitting, "seatContact"), measured.times.contact));
  assert.ok(nclose(event(sitting, "seated"), measured.times.seated));
  assert.ok(nclose(bearing.start * sitting.end, measured.times.contact));
  const contact: IAutoMovieVector3 = socket(
    evaluate(measured.times.contact, [], undefined, entry.entry.posture),
  );
  assert.ok(nclose(contact.y, seat.at.y, AutoMovieEngineFilmTolerance.SITE));
  assert.ok(seat.at.z - seat.depth! < contact.z && contact.z < seat.at.z);

  const seated: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: evaluate(sitting.end - 1e-6, [], undefined, entry.entry.posture),
      base: ended,
      supports: sitting.contacts.filter(({ end }): boolean => end === 1),
    },
  );
  const up = AutoMovieMotionHumanPhases.sequence(seated, {
    phases: [
      { name: "prepare", length: 0.9, fixed: true, event: false },
      { name: "release", length: 1.25, fixed: true, event: false },
      { name: "raised", length: 0.35, fixed: true, event: false },
    ],
  });
  const upTimes = { seatOff: "release", standing: "raised" } as const;
  const standing: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(seated, {
      phases: up,
      base: AutoMovieMotionHumanBase.standUp(seated, {
        phases: up,
        times: upTimes,
      }),
      parts: [],
    });
  assert.equal(standing.ends?.kind, "standing");
  assert.ok(nclose(event(standing, "seatOff"), 0.9));
  assert.ok(nclose(event(standing, "standing"), 2.15));
  const released: IAutoMovieMotionHumanPreparedContact = seatWindow(standing);
  assert.equal(released.start, 0);
  assert.ok(nclose(released.end * standing.end, 0.9));
  const readRise = AutoMovieMotionHumanEvaluator.prepareRead(body, standing);
  assert.ok(
    socket(readRise(standing.end - 1e-6, [], undefined, seated.entry.posture)).y >
      contact.y + 0.2,
    "the displayed seat bones rise clear of the chair",
  );
  for (const part of ["leftFoot", "rightFoot"] as const)
    assert.ok(
      standing.contacts.some(({ part: name, end, kind }): boolean =>
        name === part && end === 1 && kind === "plant",
      ),
    );
  refuses("base", "base", () =>
    AutoMovieMotionHumanBase.standUp(entry, { phases: up, times: upTimes }),
  );
  const perched: IAutoMovieMotionHumanActionContext = {
    ...seated,
    entry: {
      ...seated.entry,
      posture: {
        ...seated.entry.posture,
        root: {
          ...seated.entry.posture.root,
          y: seated.entry.posture.root.y + body.measure.shank,
        },
      },
      feet: {
        left: { ...seated.entry.feet.left, planted: false },
        right: { ...seated.entry.feet.right, planted: false },
      },
    },
  };
  refuses("base", "base", () =>
    AutoMovieMotionHumanBase.standUp(perched, { phases: up, times: upTimes }),
  );
  refuses("affordance", "push", () =>
    AutoMovieMotionHumanBase.standUp(seated, {
      phases: up,
      times: upTimes,
      push: "armrests",
    }),
  );

  const across = AutoMovieMotionHumanPhases.sequence(seated, {
    phases: [
      { name: "ease", length: 0.16, fixed: true, event: false },
      { name: "move", length: 0.55, fixed: true, event: false },
      { name: "load", length: 0.19, fixed: true, event: false },
    ],
  });
  const acrossTimes = { seatOff: "move", seatContact: "load" } as const;
  const shifting: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(seated, {
      phases: across,
      base: AutoMovieMotionHumanBase.scoot(seated, {
        phases: across,
        times: acrossTimes,
        by: 0.05,
      }),
      parts: [],
    });
  assert.equal(shifting.ends, seated.entry.base);
  assert.ok(nclose(event(shifting, "seatOff"), 0.16));
  assert.ok(nclose(event(shifting, "seatContact"), 0.71));
  const slide: IAutoMovieMotionHumanPreparedContact = seatWindow(shifting);
  assert.equal(slide.start, 0);
  assert.equal(slide.end, 1);
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, shifting);
  const initial: IAutoMovieVector3 = socket(seated.entry.posture);
  const final: IAutoMovieVector3 = socket(
    read(shifting.end - 1e-6, [], undefined, seated.entry.posture),
  );
  assert.ok(
    nclose(final.x, initial.x - 0.05, AutoMovieEngineFilmTolerance.SITE),
  );
  assert.ok(nclose(final.y, initial.y, AutoMovieEngineFilmTolerance.SITE));
  refuses("parameter", "at", () =>
    AutoMovieMotionHumanBase.scoot(seated, {
      phases: across,
      times: { seatOff: "load", seatContact: "move" },
      by: 0.05,
    }),
  );
  refuses("parameter", "by", () =>
    AutoMovieMotionHumanBase.scoot(seated, {
      phases: across,
      times: acrossTimes,
      by: body.measure.thigh,
    }),
  );

  const correction: number = 0.015;
  const moved: IAutoMovieMotionHumanSeated.ISeat = {
    ...seat,
    at: { ...seat.at, z: seat.at.z + correction },
  };
  const stationary: AutoMovieMotionHumanPerformance = placed(moved);
  const corrected: AutoMovieMotionHumanPerformance = placed(seat);
  const settledBones: (t: number) => IAutoMovieResolvedBones =
    corrected.bones("sitter");
  const expectedBones: (t: number) => IAutoMovieResolvedBones =
    stationary.bones("sitter");
  assert.ok(nclose(corrected.end, stationary.end));
  const angleTolerance: number = (AutoMovieEngineRomTolerance * Math.PI) / 180;
  for (const t of [corrected.end, 0, measured.times.contact, corrected.end]) {
    const shown: IAutoMovieResolvedBones = settledBones(t);
    const expected: IAutoMovieResolvedBones = expectedBones(t);
    assert.equal(shown.length, expected.length);
    for (const [index, bone] of shown.entries()) {
      const target: IAutoMovieResolvedBone | undefined = expected[index];
      assert.equal(bone?.bone, target?.bone);
      if (bone === undefined || target === undefined) continue;
      assert.ok(
        AutoMovieEngineVector3.distance(bone.worldPosition, target.worldPosition) <=
          AutoMovieEngineFilmTolerance.REFINEMENT,
      );
      assert.ok(
        AutoMovieEngineQuaternion.angle(bone.worldRotation, target.worldRotation) <=
          angleTolerance,
      );
      assert.ok(
        AutoMovieEngineQuaternion.angle(bone.localRotation, target.localRotation) <=
          angleTolerance,
      );
    }
  }
  assert.ok(
    nclose(
      project(settledBones(corrected.end)[AutoMovieEngineBoneIndex[seatFrame.bone]]!).z,
      socket(measured.read(measured.end)).z + correction,
      AutoMovieEngineFilmTolerance.SITE,
    ),
  );

  function placed(
    provisional: IAutoMovieMotionHumanSeated.ISeat,
  ): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "seat settlement",
      performers: [{
        subject: "sitter",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      composition: AutoMovieMotionHumanChain.subject("sitter").play({
        name: "seat",
        params: {},
        template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
          const prepared = AutoMovieMotionHumanBase.prepareSeating(context, {
            seat: context.settled === true ? moved : provisional,
          });
          return AutoMovieMotionHumanAuthoring.prepare(context, {
            phases: AutoMovieMotionHumanPhases.sequence(context, {
              phases: [{ name: "sit", length: prepared.end, fixed: true, event: false }],
            }),
            base: prepared.part,
            parts: [],
          });
        },
      }).node,
    });
  }

  function socket(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    const pose: IAutoMoviePose = display(posture);
    return project(
      body.poseResolution.resolveMap(pose)[AutoMovieEngineBoneIndex[seatFrame.bone]]!,
    );
  }
}

/** A transition's named event, in action seconds. */
function event(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  const found = plan.events.find((entry): boolean => entry.name === name);
  assert.ok(found, name);
  return found.time;
}

/** The receiving seat's declared contact. */
function seatWindow(
  plan: IAutoMovieMotionHumanPrepared,
): IAutoMovieMotionHumanPreparedContact {
  const found = plan.contacts.find(({ part }): boolean => part === "seat");
  assert.ok(found);
  assert.equal(found.kind, "seat");
  return found;
}

/** Verify a refusal at the authored input. */
function refuses(
  kind: AutoMovieMotionHumanRefusal["kind"],
  axis: string,
  task: () => unknown,
): void {
  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    task,
  );
  assert.ok(refusal);
  assert.equal(refusal.kind, kind);
  assert.equal(refusal.axis, axis);
}
