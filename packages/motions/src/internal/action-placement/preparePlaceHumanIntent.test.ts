import { nclose } from "@automovie/config";
import {
  AutoMovieEngineAnkleDorsiflexion,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
} from "../../index";
import { prepareHumanFootSockets } from "../foot-support/prepareHumanFootSockets";
import { preparePosedHumanFrame } from "../frame-composition/preparePosedHumanFrame";
import { prepareReadHumanSupports } from "../human-contact-windows/prepareReadHumanSupports";
import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";

/** Both toe-offs and two airborne cuts on the same five-metre walk. */
test.each([
  ["left", 0],
  ["right", 0],
  ["left", 0.17],
  ["left", 0.45],
] as const)(
  "stopping with the %s foot free at share %s (zero means toe-off)",
  async (side: AutoMovieHumanSide, share: number): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const state: HumanPerformanceState = new HumanPerformanceState({
      seed: "one-foot stop",
      performers: [{
        subject: "walker",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      composition: AutoMovieMotionHumanChain.subject("walker")
        .play({
          name: "walk",
          template: AutoMovieMotionHumanGait.walk,
          params: { to: { x: 0, y: 0, z: 5 } },
        })
        .until(share === 0
          ? { type: "event", event: `${side}ToeOff2` }
          : { type: "share", ratio: share })
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 1.5, sway: 0 },
        }).node,
    });
    assert.deepEqual(state.diagnostics.filter(({ severity }) => severity === "error"), []);
    const stop: IAutoMovieMotionHumanSegment = state.people[0]!.segments[1]!;
    assert.equal(stop.context.entry.feet[side].planted, false);
    // The deliberate whole-body blend lasts 0.3 s (cut.deliberate).
    assert.ok(nclose(stop.transition!.duration, 0.3, 1e-12));
    const read: ReturnType<typeof prepareReadHumanSupports> = prepareReadHumanSupports(stop);
    const bearing: string = side === "left" ? "rightFoot" : "leftFoot";
    for (const t of [0.15, 0, 0.3 - 1e-9])
      assert.deepEqual(read(stop.entryTime + t).map(({ part }) => part), [bearing]);
    for (const t of [0.3, 1.5])
      assert.deepEqual(
        read(stop.entryTime + t).map(({ part }) => part).sort((a, b) => a.localeCompare(b)),
        ["leftFoot", "rightFoot"],
      );

    const pose: ReturnType<typeof preparePosedHumanFrame> = preparePosedHumanFrame(body);
    const sockets: ReturnType<typeof prepareHumanFootSockets> = prepareHumanFootSockets(body, side);
    const stance: ReturnType<typeof prepareHumanFootSockets> =
      prepareHumanFootSockets(body, side === "left" ? "right" : "left");
    function bones(t: number): IAutoMovieResolvedBones {
      const displayed: IAutoMoviePose = pose(stop.composed.read(stop.entryTime + t).posture);
      if (t < 0.3) {
        const ankle: number = displayed.joints.find(({ bone }) => bone === `${side}Foot`)?.flexion ?? 0;
        assert.ok(
          ankle <= AutoMovieEngineAnkleDorsiflexion.unloaded + AutoMovieEngineFilmTolerance.RANGE,
          `unloaded ankle at ${t} s: ${ankle} degrees`,
        );
      }
      return body.poseResolution.resolveMap(displayed);
    }
    const anchor: IAutoMovieMotionHumanFoot.ISocket = stance(bones(0))
      .reduce((a, b) => a.point.y < b.point.y ? a : b);
    const landed: IAutoMovieMotionHumanFoot.ISocket[] = sockets(bones(0.3));
    if (share > 0) {
      // In flight the foot continues forward. A toe-off pin would pull
      // its heel back or stop it in the air on the first frame.
      function heel(t: number): number {
        return sockets(bones(t)).find(({ socket }) => socket === "heel")!.point.z;
      }
      assert.ok(heel(1 / 192) > heel(0));
    }
    // Inspect the displayed heel, ball and toe at 192 Hz through the settle.
    for (let frame: number = 0; frame <= 96; ++frame) {
      const t: number = frame / 192;
      const shown: IAutoMovieResolvedBones = bones(t);
      const bearingPoint: IAutoMovieMotionHumanFoot.ISocket =
        stance(shown).find(({ socket }) => socket === anchor.socket)!;
      assert.ok(AutoMovieEngineVector3.distance(anchor.point, bearingPoint.point) <= AutoMovieEngineFilmTolerance.SLIP);
      for (const [i, foot] of sockets(shown).entries()) {
        assert.ok(foot.point.y >= -AutoMovieEngineFilmTolerance.RIGID, `${foot.socket} at ${t} s: ${foot.point.y} m`);
        if (t >= 0.3)
          assert.ok(AutoMovieEngineVector3.distance(landed[i]!.point, foot.point) <= AutoMovieEngineFilmTolerance.SLIP);
      }
    }
  },
);
