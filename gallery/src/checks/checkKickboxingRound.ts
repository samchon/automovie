import { AutoMovieCoreBoneIndex, AutoMovieCoreFilmTolerance, AutoMovieCoreVector3 } from "@automovie/core";
import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanFoot, AutoMovieMotionHumanGuard } from "@automovie/motions";
import assert from "node:assert/strict";

import type { checkSceneTakes } from "./checkSceneTakes";
import { contactTimes } from "./contactTimes";
import { requireSceneResult } from "./requireSceneResult";

/** Read the approach and both performers' responses on the played clock. */
export const checkKickboxingRound: checkSceneTakes.IReader = {
  scene: "kickboxing-round",
  takes: [0, 1, 2, 3],
  read: ({ performance }) => {
    const red = performance.bones("red");
    const blue = performance.bones("blu");
    const hips = AutoMovieCoreBoneIndex.hips;
    function separation(time: number): number {
      return AutoMovieCoreVector3.distance(red(time)[hips]!.worldPosition, blue(time)[hips]!.worldPosition);
    }
    const jab = requireSceneResult(performance.time({ of: "kr-jab", event: "impact" }));
    const last = requireSceneResult(performance.time({ of: "kr-ko", event: "impact" }));
    const counter = performance.segments("blu").find(({ name }) => name === "teep");
    const fall = performance.segments("blu").find(({ name }) => name === "knockdown");
    assert(separation(jab) < separation(0), "the performers close the opening gap");
    assert(counter && jab < counter.entryTime && counter.end <= last, "Kai counters before the last kick");
    assert(fall && Math.abs(fall.offset - last) <= 1e-9, "Kai reacts on the last impact");
    for (const subject of ["red", "blu"]) {
      const segments = performance.segments(subject);
      const bones = subject === "red" ? red : blue;
      const body = segments[0]!.context.body;
      const left = AutoMovieMotionHumanFoot.prepareDisplayedSockets(body, "left");
      const right = AutoMovieMotionHumanFoot.prepareDisplayedSockets(body, "right");
      const kicks = segments.filter(({ name }) =>
        name === "roundKick" || name === "switchKick" || name === "teep");
      assert.deepEqual(kicks.map(({ name }) => name),
        subject === "red" ? ["roundKick", "roundKick"] : ["switchKick", "teep"]);
      for (const kick of kicks) {
        const cue = (name: string): number => {
          const event = kick.motion.events.find((item) => item.name === name);
          assert(event, `${kick.id} has no ${name}`);
          return kick.offset + event.time;
        };
        const stance = AutoMovieMotionHumanGuard.stance(kick.context);
        const next = segments[segments.indexOf(kick) + 1];
        checkReplant({
          id: `${subject} ${kick.id}`,
          support: kick.name === "switchKick" ? stance.rear : stance.lead,
          launch: cue("launch"),
          impact: cue("impact"),
          recovered: cue("recovered"),
          end: kick.end,
          next: next?.entryTime ?? performance.end,
          cues: kick.motion.events.map(({ time }) => kick.offset + time),
        }, (time) => {
          const pose = bones(time);
          return { left: left(pose).map(({ point }) => point), right: right(pose).map(({ point }) => point) };
        });
      }
    }
  },
};

interface IKick {
  id: string;
  support: AutoMovieHumanSide;
  launch: number;
  impact: number;
  recovered: number;
  end: number;
  next: number;
  cues: readonly number[];
}

/** The displayed sockets in heel, ball, toe order on the level ring floor. */
type Feet = Record<AutoMovieHumanSide, readonly IAutoMovieVector3[]>;

export function checkReplant(kick: IKick, feet: (time: number) => Feet): void {
  const { id, launch, impact, recovered, end, next, support } = kick;
  assert(launch < impact && impact < recovered && recovered <= end && recovered <= next,
    `${id} cut before recovery at ${recovered} s`);
  const entry = feet(launch);
  for (const time of contactTimes(launch, next, [...kick.cues, impact, recovered, end])) {
    const pose = time === launch ? entry : feet(time);
    for (const side of ["left", "right"] as const) {
      const sole = pose[side];
      const label = `${id} ${side} at ${time} s`;
      assert(sole.every(({ y }) => y >= -AutoMovieCoreFilmTolerance.RIGID), `${label} below floor`);
      const ball = sole[1]!;
      if (time === impact && side !== support)
        assert(ball.y > AutoMovieMotionHumanFoot.BEARING, `${label} never leaves the floor`);
      if (side !== support && time > launch && time < recovered) continue;
      assert(ball.y <= AutoMovieMotionHumanFoot.BEARING, `${label} off support`);
      if (time >= recovered && entry[side][0]!.y <= AutoMovieMotionHumanFoot.BEARING)
        assert(sole[0]!.y <= AutoMovieMotionHumanFoot.BEARING, `${label} heel stays raised`);
      const slip = AutoMovieCoreVector3.distance(ball, entry[side][1]!);
      assert(slip <= AutoMovieCoreFilmTolerance.SLIP, `${label} slips ${slip} m`);
    }
  }
}
