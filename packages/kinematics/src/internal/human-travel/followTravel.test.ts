import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareGuide } from "../human-gait/prepareGuide";
import { standWalker } from "../test/human-travel/standWalker";
import type { ITravelRequest } from "./ITravelRequest";
import { followTravel } from "./followTravel";
import { planTravel } from "./planTravel";
import { readTravelPath } from "./readTravelPath";
import { readTravelRoot } from "./readTravelRoot";

const ENTRY: IAutoMovieRigidTransform = { position: { x: 0.6, y: 0, z: -0.2 }, rotation: Q.identity() };

/** A leader who walks from 5 s on, half a second into its action. */
function lead(route: Partial<ITravelRequest["part"]["props"]> = {}): IHumanAction & Required<Pick<IHumanAction, "travel">> {
  const part: ITravelRequest["part"] = { type: "travel", props: { start: "start", end: "end", arrivalFacing: "path",
    target: { type: "world", transform: { position: { x: 0, y: 0, z: 3 }, rotation: Q.identity() } }, ...route } };
  const planned = planTravel({ stance: standWalker(), part });
  assert.ok(planned.success);
  return { travel: planned.value, travelOffset: 0.5,
    parts: [part, { type: "meetingLink", props: { partner: "b", role: "lead", start: "start", end: "end" } } as IHumanAction.Part],
    row: { action: "walk", performer: "a", program: "route", occurrence: { root: "walk", path: [], iterations: [] },
      role: null, overlay: null, entry: 4.5, interval: { start: 4.5, end: 5 + planned.value.seconds }, entryBase: "standing",
      exitBase: "standing", defaults: [], variations: [], requested: undefined, instants: [], events: [], decisive: null } };
}
function follow(leader: IHumanAction, link: object = {}): ReturnType<typeof followTravel> {
  return followTravel({ partner: "a", role: "follow", anchor: "walk", start: "start", end: "end", ...link } as Parameters<typeof followTravel>[0],
    { performer: "b", against: () => [leader] }, ENTRY);
}

test("a follower steps with the leader at the distance that both entered with", () => {
  const leader = lead();
  const followed = follow(leader);
  assert.ok(followed.success);
  const { travel, start } = followed.value;
  assert.equal(start, 5);
  for (const [k, { time, side, point }] of travel.footfalls.entries()) {
    const own = leader.travel.footfalls[k]!;
    assert.deepEqual([time, side], [own.time, own.side]);
    assert.ok(vclose(V.subtract(point, own.point), ENTRY.position, 1e-12));
  }
  for (const second of [0, 0.7, 1.6, travel.seconds])
    assert.ok(vclose(V.subtract(readTravelRoot(travel, second).position, readTravelRoot(leader.travel, second).position), ENTRY.position, 1e-12));
});

test("a turning leader, a late link and one without a lead have no shared walk", () => {
  assert.ok(!follow(lead({ arrivalFacing: { type: "yaw", yaw: 90 } })).success);
  assert.ok(!follow(lead(), { delay: 0.2 }).success);
  const alone = lead();
  assert.ok(!follow({ ...alone, parts: alone.parts.slice(0, 1) }).success);
});

test("a walk is read as a path from another second, and one that is over has none", () => {
  const leader = lead();
  const path = readTravelPath([leader], 6);
  assert.ok(nclose(path[0]!.second, -1, 1e-12) && nclose(path.at(-1)!.second, leader.travel.seconds - 1, 1e-12));
  assert.ok(vclose(path.at(-1)!.position, { x: 0, y: 0, z: 3 }, 1e-9));
  for (const [k, knot] of path.entries()) {
    if (k) assert.ok(knot.second > path[k - 1]!.second);
    assert.ok(vclose(knot.position, prepareGuide(leader.travel.plans[0]!.plan.guide)(knot.second + 1).position, 1e-9));
  }
  assert.deepEqual(readTravelPath([leader], leader.row.interval.end), []);
});
