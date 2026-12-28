import type { IAutoMovieDirectionOpen, IAutoMovieFrameBody, IAutoMovieResolvedFrame, IAutoMovieResolvedPieces, IAutoMovieResolvedStatement, IAutoMovieStagingAddition, IAutoMovieStagingAdditionTarget, IAutoMovieStagingBody, IAutoMovieStagingInterval, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import type { IMoving } from "../frame-moving/IMoving";
import type { ITimed } from "../leg-solving/ITimed";
import { frameMotion } from "../frame-moving/frameMotion";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import { playSteps } from "../leg-solving/playSteps";
import { playMovement } from "../leg-solving/playMovement";
import { layBase } from "../root-carrying/layBase";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { raiseFrames } from "./raiseFrames";

/** Two identical tips begin at one point. A common vertical translation preserves their contact exactly. */
test.each([
  [false, "combined"], [false, "separate"],
  [true, "combined"], [true, "reverse"], [true, "separate"],
  ["directed", "combined"], ["directed", "reverse"], ["directed", "separate"],
] as const)("equal translations of two tools leave no gap with contact %s and %s targets", (contact: boolean | "directed", arrangement: "combined" | "separate" | "reverse"): void => {
  const during: IAutoMovieStagingInterval = spanOf(atMoment("start"), atMoment("finish"));
  function tip(id: string): IAutoMovieFrameBody {
    return onBody(id, "tip");
  }
  function target(id: string): IAutoMovieStagingAdditionTarget {
    return {
      type: "frame", frame: tip(id), in: TRIAL_WORLD, move: { x: 0, y: 1, z: 0 },
    };
  }
  function lift(id: string, on: IAutoMovieStagingAddition["on"]): IAutoMovieStagingAddition {
    return {
      type: "addition", id, during, ramp: 0,
      law: { type: "wave", period: 4, sines: [{ amplitude: 0.02, phase: 0 }] }, on,
    };
  }
  const ids: readonly string[] = ["tool", "other"] as const;
  const a: IAutoMovieStagingAdditionTarget = target(ids[0]!);
  const b: IAutoMovieStagingAdditionTarget = target(ids[1]!);
  const open: IAutoMovieDirectionOpen = { type: "open" } as const;
  withTimed({
    ...TRIAL_SETTING, id: "paired", end: during.to!,
    bodies: ids.map((id: string): IAutoMovieStagingBody => placeBody(id, createReachRig(id, ["x", "x"], 0.5, -30), {}, true)),
    statements: [
      momentAt("start", 0), momentAt("finish", 4),
      ...(contact ? [meetAt("clasp", during, tip("tool"), tip("other"), {
        hold: { turnX: open, turnY: open, turnZ: open },
        ...(contact === "directed" ? { lead: 1 } : {}),
      })] : []),
      ...(arrangement === "separate" ? [lift("one", [a]), lift("two", [b])]
        : [lift("both", arrangement === "reverse" ? [b, a] : [a, b])]),
    ],
  }, (given: ITimed): void => {
    const told: IPasses.IFinding[] = [];
    const timed: ITimed = { ...given, passes: { ...given.passes, tell: (finding: IPasses.IFinding): void => { told.push(finding); } } };
    const base: ReturnType<typeof layBase> = layBase(timed);
    assert.ok(base.success);
    const start: IMovement = { ...base.value, led: [], corrections: [], masses: [] };
    const frames: readonly IAutoMovieResolvedFrame[] = timed.staging.statements.flatMap(({ statement, frames: resolved }: IAutoMovieResolvedStatement): readonly IAutoMovieResolvedFrame[] =>
      statement.type === "addition" ? resolved.filter((_: IAutoMovieResolvedFrame, index: number): boolean => index % 2 === 0) : []);
    assert.equal(frames.length, 2);
    function read(movement: IMovement, second: number): readonly IAutoMovieVector3[] {
      const answer: ReturnType<typeof frameMotion> = frameMotion(timed, movement.pieces, frames, second, "right");
      assert.ok(answer.success);
      return answer.value.map(({ at }: IMoving): IAutoMovieVector3 => at.position);
    }
    const steps: unknown[] = [];
    const end: IMovement = timed.steps.reduce((movement: IMovement, step: AutoMovieKinematicsStretchOrder.IStep, i: number): IMovement => {
      const next: IMovement = raiseFrames(timed, movement, i);
      steps.push({ bodies: step.stretches.map(({ body }: AutoMovieKinematicsStretchOrder.IStretch): number => body), layers: next.raised.map(({ body }: IAutoMovieResolvedPieces): number => body), peak: read(next, 1) });
      return next;
    }, start);
    const readings: IReading[] = [1, 2, 3].map((second: number): IReading => ({ second, before: read(start, second), after: read(end, second) }));
    const evidence: string = JSON.stringify({ steps, readings, told: told.map(({ reason }: IPasses.IFinding): string => reason) });
    for (const { second, before, after } of readings) {
      for (const [i, position] of before.entries()) {
        near(after[i]!.x, position.x, TRIAL_SETTING.tolerance.distance, evidence);
        near(after[i]!.z, position.z, TRIAL_SETTING.tolerance.distance, evidence);
        near(after[i]!.y, position.y + (2 - second) * 0.02, TRIAL_SETTING.tolerance.distance, evidence);
      }
      near(after[0]!.y, after[1]!.y, TRIAL_SETTING.tolerance.distance, evidence);
    }
    assert.deepEqual(told, [], evidence);
  });
});

/** The tool that follows can start elsewhere. Its unsolved rest pose must not constrain the leading tool. */
test.each([
  ["still", 2], ["approach", 2], ["ready", 2], ["reverse", 2], ["mutual", 2], ["led", 2], ["leading", 2],
  // A third hinge lets the follower meet the guide by itself, so each of both has a step of its own.
  ["still", 3], ["approach", 3], ["ready", 3], ["reverse", 3], ["mutual", 3], ["led", 3], ["leading", 3],
] as const)("two tips moving through a clasp with a %s follower of %i hinges", (kind: "still" | "approach" | "ready" | "reverse" | "mutual" | "led" | "leading", hinges: 2 | 3): void => {
  const first: IAutoMovieFrameBody = onBody("guide", "tip");
  const next: IAutoMovieFrameBody = onBody("follower", "tip");
  const place: IAutoMovieVector3 = { x: 0, y: 0.5, z: 0.5 };
  const open: IAutoMovieDirectionOpen = { type: "open" } as const;
  function tool(id: string, back: boolean): IAutoMovieStagingBody {
    const ready: boolean = back && kind === "ready";
    const before: number = 0.5 * (hinges - 2);
    return placeBody(id, createReachRig(id, hinges === 2 ? ["x", "x"] : ["y", "x", "x"], 0.5, 0), {
      place: { position: { x: 0, y: 0, z: back ? 1 + before : -before }, rotation: turnBy("y", back ? 180 : 0) },
      values: [{ of: `h${hinges - 2}`, value: ready ? -90 : -45 }, { of: `h${hinges - 1}`, value: 90 }],
    }, true);
  }
  function target(frame: IAutoMovieFrameBody): IAutoMovieStagingAdditionTarget {
    return {
      type: "frame", frame, in: TRIAL_WORLD, move: { x: 0, y: 1, z: 0 },
    };
  }
  const shift: IAutoMovieStagingAddition = {
    type: "addition", id: "shift", during: spanOf(atMoment("closed"), atMoment("done")),
    ramp: 0, law: { type: "wave", period: 0.4, sines: [{ amplitude: 0.02, phase: 0 }] },
    // One that is asked of a single tip takes the other one along, whichever of both leads.
    on: kind === "led" ? [target(first)] : kind === "leading" ? [target(next)]
      : kind === "reverse" ? [target(next), target(first)] : [target(first), target(next)],
  };
  withTimed({
    ...TRIAL_SETTING, id: "clasp", end: atMoment("end"), bodies: [tool("guide", false), tool("follower", true)],
    statements: [
      momentAt("begin", 0), momentAt("touch", 0.8), momentAt("closed", 0.9), momentAt("done", 1.3), momentAt("end", 1.8),
      { ...goalOnPlace("offer", atMoment("touch"), first, place), approach: { from: atMoment("begin") } },
      { ...goalOnPlace("return", atMoment("done"), first, place), approach: { from: atMoment("closed") } },
      meetAt("follows", spanOf(atMoment("touch"), atMoment("end")), first, next, {
        hold: { turnX: open, turnY: open, turnZ: open }, begin: { over: 0, approach: { from: atMoment("begin") } },
        ...(kind === "mutual" ? {} : { lead: 1 }),
      }),
      ...(kind === "still" ? [] : [shift]),
    ],
  }, (timed: ITimed): void => {
    const base: ReturnType<typeof layBase> = layBase(timed);
    assert.ok(base.success);
    const played: ReturnType<typeof playSteps> = playSteps(timed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
    assert.ok(played.type === "played");
    const answered: ITimed = played.timed;
    const { movement }: typeof played = played;
    const below: ReturnType<typeof playMovement> = playMovement(played.timed, { ...movement, raised: [] });
    assert.ok(below.success);
    const frames: readonly IAutoMovieResolvedFrame[] = timed.staging.statements.find(({ statement }: IAutoMovieResolvedStatement): boolean => statement.type === "relation")!.frames.slice(0, 2);
    function read({ pieces }: Pick<IMovement, "pieces">, t: number): readonly IAutoMovieVector3[] {
      const value: ReturnType<typeof frameMotion> = frameMotion(answered, pieces, frames, t, "right");
      assert.ok(value.success);
      return value.value.map(({ at }: IMoving): IAutoMovieVector3 => at.position);
    }
    const readings: IClasp[] = [0.9, 1, 1.1, 1.2, 1.3].map((t: number): IClasp => ({
      t, below: read(below.value, t), final: read(movement, t),
    }));
    const evidence: string = JSON.stringify({
      kind, initial: read(base.value, 0), steps: played.timed.steps.map(({ stretches }: AutoMovieKinematicsStretchOrder.IStep): number[] => stretches.map(({ body }: AutoMovieKinematicsStretchOrder.IStretch): number => body)),
      raised: movement.raised.map(({ body }: IAutoMovieResolvedPieces): number => body), readings,
    });
    if (kind !== "mutual") assert.equal(played.timed.steps.some(({ stretches }) => new Set(stretches.map(({ body }) => body)).size === 2), hinges === 2, evidence);
    for (const { t, final } of readings) {
      const offset: number = kind === "still" ? 0 : t === 1 ? 0.02 : t === 1.2 ? -0.02 : 0;
      for (const side of final) {
        near(side.z, place.z, TRIAL_SETTING.tolerance.distance, evidence);
        near(side.y, place.y + offset, TRIAL_SETTING.tolerance.distance, evidence);
      }
      near(final[0]!.y, final[1]!.y, TRIAL_SETTING.tolerance.distance, evidence);
    }
  });
});

interface IReading {
  readonly second: number;
  readonly before: readonly IAutoMovieVector3[];
  readonly after: readonly IAutoMovieVector3[];
}

interface IClasp {
  readonly t: number;
  readonly below: readonly IAutoMovieVector3[];
  readonly final: readonly IAutoMovieVector3[];
}

test("C58: raiseFrames skips replaying below-movement when earlier raised layers are on disconnected bodies", (): void => {
  const during: IAutoMovieStagingInterval = spanOf(atMoment("start"), atMoment("finish"));
  function target(id: string): IAutoMovieStagingAdditionTarget {
    return { type: "frame", frame: onBody(id, "tip"), in: TRIAL_WORLD, move: { x: 0, y: 1, z: 0 } };
  }
  function lift(id: string, bodyId: string): IAutoMovieStagingAddition {
    return {
      type: "addition", id, during, ramp: 0,
      law: { type: "wave", period: 4, sines: [{ amplitude: 0.02, phase: 0 }] },
      on: [target(bodyId)],
    };
  }
  withTimed({
    ...TRIAL_SETTING, id: "disjoint-raise", end: during.to!,
    bodies: ["tool", "other"].map((id) => placeBody(id, createReachRig(id, ["x", "x"], 0.5, -30), {}, true)),
    statements: [momentAt("start", 0), momentAt("finish", 4), lift("one", "tool"), lift("two", "other")],
  }, (timed: ITimed): void => {
    const base = layBase(timed);
    assert.ok(base.success);
    const step0: IMovement = raiseFrames(timed, { ...base.value, led: [], corrections: [], masses: [] }, 0);
    assert.ok(step0.raised.length > 0);
    let correctionsReads: number = 0;
    const counted: IMovement = new Proxy(step0, {
      get(targetObj, prop, receiver) {
        if (prop === "corrections") ++correctionsReads;
        return Reflect.get(targetObj, prop, receiver);
      },
    });
    const step1: IMovement = raiseFrames(timed, counted, 1);
    assert.equal(step1.raised.length, step0.raised.length + 1);
    // Disjoint bodies skip the first playMovement(raised: []) call; only the final playMovement reads corrections once.
    assert.equal(correctionsReads, 1);
  });
});
