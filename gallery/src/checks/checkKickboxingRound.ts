import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanFoot, AutoMovieMotionHumanSignature } from "@automovie/motions";
import assert from "node:assert/strict";

import type { checkSceneTakes } from "./checkSceneTakes";
import { contactTimes } from "./contactTimes";
import { prepareContactTrack } from "./prepareContactTrack";
import { requireSceneResult } from "./requireSceneResult";

/** Read the approach and both performers' responses on the played clock. */
export const checkKickboxingRound: checkSceneTakes.IReader = {
  scene: "kickboxing-round",
  takes: [0, 1, 2, 3],
  read: ({ performance, baked }) => {
    const decoded = prepareContactTrack(baked);
    const red = performance.bones("red");
    const blue = performance.bones("blu");
    const hips = AutoMovieGeometryBoneIndex.hips;
    function separation(time: number): number {
      return AutoMovieGeometryVector3.distance(red(time)[hips]!.worldPosition, blue(time)[hips]!.worldPosition);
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
      const displayed = decoded.bones(subject, body.skeleton.bones, new Set([
        "leftLowerLeg", "rightLowerLeg", "leftFoot", "rightFoot", "leftToes", "rightToes",
      ]));
      const left = AutoMovieMotionHumanSignature.prepareFootSockets(body, "left");
      const right = AutoMovieMotionHumanSignature.prepareFootSockets(body, "right");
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
        const next = segments[segments.indexOf(kick) + 1];
        const landed = bones(cue("impact"));
        const support = left(landed)[1]!.point.y < right(landed)[1]!.point.y ? "left" : "right";
        const side = support === "left" ? "right" : "left";
        const stop = kick.stops.find(({ limb }) => limb === `${side}Leg`);
        const window: IKick = {
          id: `${subject} ${kick.id}`,
          support,
          launch: cue("launch"),
          impact: cue("impact"),
          recovered: cue("recovered"),
          end: kick.end,
          next: next?.entryTime ?? performance.end,
          cues: [
            ...kick.motion.events.map(({ time }) => kick.offset + time),
            ...kick.stops.map(({ time }) => time),
          ],
        };
        for (const [name, read] of [["performance", bones], ["decoded", displayed]] as const) {
          const id = `${name} ${window.id}`;
          checkReplant({ ...window, id }, (time) => {
            const pose = read(time);
            return { left: left(pose).map(({ point }) => point), right: right(pose).map(({ point }) => point) };
          });
        }
        if (kick.name !== "teep") {
          // A block can stop the shin before the intended impact. Its
          // committed knee and ankle then replace the nominal landing.
          const time = stop?.time ?? window.impact;
          const record = kick.motion.weapons.find(({ record }) => record !== undefined)?.record?.();
          assert(record, `${window.id} has no landing record`);
          const target = stop === undefined
            ? record.planned
            : shinPoint(stop.goal.bend, stop.goal.point);
          checkShin(`performance ${window.id} at ${time} s`, side, bones(time), target);
          checkShin(`decoded ${window.id} at ${time} s`, side, displayed(time), target);
        }
      }
    }
  },
};

/** The round kick specifies the lower shin, 70% from knee to ankle. */
function shinPoint(knee: IAutoMovieVector3, ankle: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieGeometryVector3.prepareLerp(knee, ankle)(0.7);
}

export function checkShin(
  id: string,
  side: AutoMovieHumanSide,
  pose: IAutoMovieResolvedBones,
  target: IAutoMovieVector3,
): void {
  const point = shinPoint(
    pose[AutoMovieGeometryBoneIndex[`${side}LowerLeg`]]!.worldPosition,
    pose[AutoMovieGeometryBoneIndex[`${side}Foot`]]!.worldPosition,
  );
  const gap = AutoMovieGeometryVector3.distance(point, target);
  assert(gap <= AutoMovieCoreFilmTolerance.SITE, `${id} ${side} shin misses by ${gap} m`);
}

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
      const lowest = Math.min(sole[0]!.y, ball.y, sole[2]!.y);
      assert(ball.y <= AutoMovieCoreFilmTolerance.SITE && ball.y - lowest <= AutoMovieMotionHumanFoot.BEARING,
        `${label} off support at ${ball.y} m above the floor`);
      const heel = sole[0]!;
      const initial = entry[side][0]!;
      if (initial.y <= AutoMovieMotionHumanFoot.BEARING) {
        if (time === launch || time >= recovered)
          assert(heel.y <= AutoMovieCoreFilmTolerance.SITE, `${label} heel stays raised`);
        if (heel.y <= AutoMovieCoreFilmTolerance.SITE) {
          const drift = AutoMovieGeometryVector3.horizontalDistance(heel, initial);
          assert(drift <= AutoMovieCoreFilmTolerance.SLIP, `${label} heel slips ${drift} m`);
        }
      }
      const slip = AutoMovieGeometryVector3.distance(ball, entry[side][1]!);
      assert(slip <= AutoMovieCoreFilmTolerance.SLIP, `${label} slips ${slip} m`);
    }
  }
}
