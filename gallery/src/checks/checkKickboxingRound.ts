import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { contactTimes } from "./contactTimes";
import { prepareContactTrack } from "./prepareContactTrack";

/** Read the approach and both performers' responses on the played clock. */
export const checkKickboxingRound: checkSceneTakes.IReader = {
  scene: "kickboxing-round",
  takes: [0, 1, 2, 3],
  read: ({ composition, performance, baked, compiler }) => {
    const decoded = prepareContactTrack(baked);
    const red = readPerformance.bones(performance, "red");
    const blue = readPerformance.bones(performance, "blu");
    const hips = AutoMovieGeometryBoneIndex.hips;
    function separation(time: number): number {
      return AutoMovieGeometryVector3.distance(red(time)[hips]!.worldPosition, blue(time)[hips]!.worldPosition);
    }
    const jab = readPerformance.instant(performance, "kr-jab", "impact");
    const last = readPerformance.instant(performance, "kr-ko", "impact");
    const counter = readPerformance.actions(performance, "blu", false).find(({ program }) => program === "teep");
    const fall = readPerformance.actions(performance, "blu", false).find(({ program }) => program === "knockdown");
    assert(separation(jab) < separation(0), "the performers close the opening gap");
    assert(counter && jab < counter.entry && counter.interval.end <= last, "Kai counters before the last kick");
    assert(fall && Math.abs(fall.interval.start - last) <= 1e-9, "Kai reacts on the last impact");
    for (const subject of ["red", "blu"]) {
      const actions = readPerformance.actions(performance, subject, false);
      const bones = subject === "red" ? red : blue;
      const bodyId = composition.performers.find((person) => person.subject === subject)!.body;
      const skeleton = readPerformance.skeleton(compiler, bodyId, subject);
      const displayed = decoded.bones(subject, skeleton.bones, new Set([
        "leftLowerLeg", "rightLowerLeg", "leftFoot", "rightFoot", "leftToes", "rightToes",
      ]));
      const left = readPerformance.prepareBoneFootSockets(compiler, bodyId, "left", subject);
      const right = readPerformance.prepareBoneFootSockets(compiler, bodyId, "right", subject);
      const kicks = actions.filter(({ program }) =>
        program === "roundKick" || program === "switchKick" || program === "teep");
      assert.deepEqual(kicks.map(({ program }) => program),
        subject === "red" ? ["roundKick", "roundKick"] : ["switchKick", "teep"]);
      for (const kick of kicks) {
        const cue = (name: string): number => readPerformance.eventTime(kick, name);
        const next = actions[actions.indexOf(kick) + 1];
        const support = supportOf(performance, subject, cue("impact"));
        const side = support === "left" ? "right" : "left";
        const hits = performance.interactions.filter(
          (item) =>
            item.filmSecond >= kick.interval.start &&
            item.filmSecond <= kick.interval.end &&
            item.point !== null,
        );
        const window: IKick = {
          id: `${subject} ${kick.action}`,
          support,
          launch: cue("launch"),
          impact: cue("impact"),
          recovered: cue("recovered"),
          end: kick.interval.end,
          next: next?.entry ?? performance.interval.end,
          cues: [
            ...kick.events.map(({ filmSecond }) => filmSecond),
            ...hits.map(({ filmSecond }) => filmSecond),
          ],
        };
        for (const [name, read] of [["performance", bones], ["decoded", displayed]] as const) {
          const id = `${name} ${window.id}`;
          checkReplant({ ...window, id }, (time) => {
            const pose = read(time);
            return { left: left(pose).map(({ point }) => point), right: right(pose).map(({ point }) => point) };
          });
        }
        if (kick.program !== "teep") {
          const hit = hits[0];
          assert(hit?.point, `${window.id} meets nothing between ${kick.interval.start} and ${kick.interval.end} s`);
          const time = hit.filmSecond;
          checkShin(`performance ${window.id} at ${time} s`, side, bones(time), hit.point);
          checkShin(`decoded ${window.id} at ${time} s`, side, displayed(time), hit.point);
        }
      }
    }
  },
};

/**
 * The foot a performer declares to bear at an instant of a kick.
 *
 * @throws AssertionError Unless exactly one foot bears.
 */
export function supportOf(
  performance: Pick<IAutoMoviePerformanceReader, "contacts">,
  performer: string,
  time: number,
): AutoMovieHumanSide {
  const feet: ReadonlySet<string> = new Set(performance.contacts
    .filter((contact: IAutoMoviePerformanceReader.IContact): boolean =>
      contact.performer === performer && (contact.kind === "plant" || contact.kind === "pivot") &&
      (contact.part === "leftFoot" || contact.part === "rightFoot") &&
      contact.start <= time && time <= contact.end)
    .map(({ part }: IAutoMoviePerformanceReader.IContact): string => part));
  assert.equal(feet.size, 1, `${performer} bears on ${[...feet].join(" and ") || "no foot"} at ${time} s`);
  return feet.has("leftFoot") ? "left" : "right";
}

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
  assert(gap <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, `${id} ${side} shin misses by ${gap} m`);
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
      assert(sole.every(({ y }) => y >= -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID), `${label} below floor`);
      const ball = sole[1]!;
      if (time === impact && side !== support)
        assert(ball.y > AutoMovieGeometryFilmToleranceOperations.FILM_BEARING, `${label} never leaves the floor`);
      if (side !== support && time > launch && time < recovered) continue;
      const lowest = Math.min(sole[0]!.y, ball.y, sole[2]!.y);
      assert(ball.y <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE && ball.y - lowest <= AutoMovieGeometryFilmToleranceOperations.FILM_BEARING,
        `${label} off support at ${ball.y} m above the floor`);
      const heel = sole[0]!;
      const initial = entry[side][0]!;
      if (initial.y <= AutoMovieGeometryFilmToleranceOperations.FILM_BEARING) {
        if (time === launch || time >= recovered)
          assert(heel.y <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, `${label} heel stays raised`);
        if (heel.y <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE) {
          const drift = AutoMovieGeometryVector3.horizontalDistance(heel, initial);
          assert(drift <= AutoMovieGeometryFilmToleranceOperations.FILM_SLIP, `${label} heel slips ${drift} m`);
        }
      }
      const slip = AutoMovieGeometryVector3.distance(ball, entry[side][1]!);
      assert(slip <= AutoMovieGeometryFilmToleranceOperations.FILM_SLIP, `${label} slips ${slip} m`);
    }
  }
}
