import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import { layBase } from "../root-carrying/layBase";
import { stretchPhases } from "../schedule-setting/stretchPhases";
import { nameSecond } from "../staging-opening/nameSecond";
import { leadTargets } from "../target-solving/leadTargets";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { goalOnValue } from "../test/trial/goalOnValue";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { firstWay } from "./firstWay";
import { settleStep } from "./settleStep";

// The load is all in the root. While the pad bears on a horizontal surface
// its extension and the height of the root above the surface must coincide.
for (const [start, rise, axis, key, fresh] of [
  [0, 0, "x"], [0.3, 0, "x"], [0.3, 0.08, "x"],
  [0, 0, "z"], [0.3, 0, "z"], [0.3, 0.08, "z"],
  [0, 0, "z", "root"], [0, 0, "z", "coordinate"], [0, 0, "z", "both"],
  [0.3, 0.08, "z", "root"], [0.3, 0.08, "z", "coordinate"], [0.3, 0.08, "z", "both"],
  [0, 0, "z", undefined, "off"], [0, 0, "z", undefined, "on"], [0, 0, "z", undefined, "both"],
  [0.3, 0.08, "z", undefined, "off"], [0.3, 0.08, "z", undefined, "on"], [0.3, 0.08, "z", undefined, "both"],
  [0.3, 0.08, "z", "root", "off"], [0.3, 0.08, "z", "root", "on"], [0.3, 0.08, "z", "root", "both"],
] as const)
  test(`a vertical drive changes support without moving its clock (${start}, ${rise}${axis === "z" ? ", aligned" : ""}${key ? ", keyed " + key : ""}${fresh ? ", fresh " + fresh : ""})`, (): void => {
    const block = createBlockRig({ id: "load", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 5, sites: [] });
    const rig: IAutoMovieRig = {
      ...block,
      links: [...block.links, { id: "runner", mass: null, solids: [] }],
      joints: [{
        id: "slider", parent: "loadBody", child: "runner", frame: TRIAL_ORIGIN,
        motion: { type: "axes", axes: [{
          id: "reach", motion: "slide", direction: { x: 0, y: -1, z: 0 },
          range: { least: 0.1, most: 1 }, rest: 0.5, speed: 5, acceleration: 100,
        }] },
      }],
      sites: [{
        id: "pad", material: "surface", surface: { type: "point" },
        // Both point down. Only the rotation about Z also keeps the
        // tangent used by meetAt. The other asks for a turn at the start.
        on: { type: "link", id: "runner", frame: { ...TRIAL_ORIGIN, rotation: turnBy(axis, 180) } },
      }],
    };
    const pad = onBody("drive", "pad");
    const floor = onBody("ground", "floor");
    const off: number = start + 0.65;
    const on: number = off + 0.2;
    const tolerance = { ...TRIAL_SETTING.tolerance, distance: 0.001 };
    withTimed({
      ...TRIAL_SETTING, id: "support", end: atMoment("end"), tolerance,
      bodies: [placeGround(), placeBody("drive", rig, {
        place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.5, z: 0 } },
      })],
      statements: [
        momentAt("begin", 0), momentAt("low", start + 0.4), momentAt("off", off),
        momentAt("on", on), momentAt("end", on + 0.5),
        ...(start === 0 ? [] : [
          momentAt("wait", start),
          meetAt("initial", spanOf(atMoment("begin"), atMoment("wait")), floor, pad),
        ]),
        meetAt("departure", spanOf(atMoment(start === 0 ? "begin" : "wait"), atMoment("off")), floor, pad),
        meetAt("arrival", spanOf(atMoment("on")), offsetFrom(floor, { x: 0, y: rise, z: 0 }), pad),
        goalOnPlace("low-place", atMoment("low"), onBody("drive"), { x: 0, y: 0.38, z: 0 }),
        ...(key === "root" || key === "both" ? [
          goalOnPlace("high-place", atMoment("off"), onBody("drive"), { x: 0, y: 0.5, z: 0 }),
        ] : []),
        ...(key === "coordinate" || key === "both" ? [goalOnValue({
          id: "extension", at: atMoment("off"), body: "drive", of: "slider", axis: "reach", value: 0.5, spread: 0,
        })] : []),
      ],
    }, (timed) => {
      const step: number = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 1));
      assert.ok(step >= 0);
      const first = acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, step));
      const led = leadTargets(timed, first, step);
      const durations: number[] = [];
      // Keep the same approach, mass wishes and pose guesses. Withhold only
      // the prior answers at the chosen edge so it must be solved again.
      const renew = (second: number): boolean => (second === off && (fresh === "off" || fresh === "both")) ||
        (second === on && (fresh === "on" || fresh === "both"));
      const targets = led.targets.map((target) => renew(target.second)
        ? { ...target, knot: { ...target.knot, asked: [], parts: [] } }
        : target);
      // A narrowed pose can carry only the order of its moments, with
      // second zero. Bind it to the named unit on the staging clock.
      const edges = [off, on].map((second) => ({
        second, prefix: `${timed.staging.staging.id}/${nameSecond(led.timed, second)}/`,
      }));
      const solves: { second: number; result: unknown }[] = [];
      const solvePose: typeof timed.passes.solvePose = (unit, props) => {
        const answer = led.timed.passes.solvePose(unit, props);
        const edge = edges.find(({ prefix }) => unit.startsWith(prefix));
        if (edge !== undefined) {
          const near = props.near.bodies.find(({ body }) => body === 1);
          const pose = answer.success ? answer.value.pose.bodies.find(({ body }) => body === 1) : undefined;
          solves.push({ second: edge.second, result: {
            local: props.second,
            side: props.side, open: props.part.unknowns, masses: props.masses.map(({ velocity }) => velocity?.y),
            near: [near?.velocity?.linear.y, near?.rates?.[0]], solved: [pose?.velocity?.linear.y, pose?.rates?.[0]],
          } });
        }
        return answer;
      };
      const requests: unknown[] = [];
      const checkBase: typeof timed.passes.checkBase = (unit, props) => {
        const answer = led.timed.passes.checkBase(unit, props);
        if (answer.success)
          requests.push(answer.value.spans.map(({ seconds, violated, statements, worst }) => ({
            seconds: [...seconds], violated, statements: [...statements], worst,
          })));
        return answer;
      };
      const observed = { ...led.timed, passes: { ...led.timed.passes, solvePose, checkBase } };
      const settled = acceptStaged(settleStep(observed, led.movement, led.movement, step, targets, (violations) => {
        durations.push(...stretchPhases(led.timed, violations, tolerance.time).map(({ bound }) => bound.least));
        return { next: null, rounds: [] };
      }));
      assert.equal(settled.type, "settled");
      const read = (second: number, side: "left" | "right") => {
        const pose = acceptStaged(readPose({
          passes: timed.passes, staging: timed.staging, bodies: [1], pieces: settled.movement.pieces, second, side,
        })).bodies[0]!;
        return { y: pose.root.position.y, v: pose.velocity!.linear.y, q: pose.values[0]!, rate: pose.rates![0]! };
      };
      const push = read(off, "left");
      const release = read(off, "right");
      const catchAt = read(on, "left");
      const held = read(on, "right");
      const departure = led.targets.find(({ second }) => second === off);
      const joints = settled.works.flatMap(({ knots, corrections, span }) => knots.filter(({ second }) => second === off || second === on)
        .map(({ pose, before, second, asked, parts }) => ({
          second,
          reused: targets.some(({ knot }) => knot.second === second && knot.asked === asked && knot.parts === parts),
          y: pose.bodies.find(({ body }) => body === 1)?.root.position.y,
          q: pose.bodies.find(({ body }) => body === 1)?.values[0],
          v: pose.bodies.find(({ body }) => body === 1)?.velocity?.linear.y,
          edge: span.interval,
          left: before?.bodies.find(({ body }) => body === 1)?.rates?.[0],
          right: pose.bodies.find(({ body }) => body === 1)?.rates?.[0],
          written: corrections.filter(({ body }) => body === 1).map(({ interval }) => interval),
        })));
      const facts = JSON.stringify({
        push, release, catchAt, held, durations, joints, solves, requests,
        planned: settled.works.map(({ span, between, knots }) => ({
          seconds: [...span.seconds], statements: [...span.statements], violated: span.violated, between,
          knots: knots.map(({ second }) => second),
        })),
        target: departure?.knot.pose.bodies.find(({ body }) => body === 1), laid: departure?.laid,
        missed: settled.look.checked.violations,
      });
      for (const edge of [off, on])
        if (renew(edge)) assert.ok(solves.some(({ second }) => second === edge), facts);
      if (axis === "x") assert.ok(settled.look.checked.violations.some(({ interval, remains }) =>
        interval.start === 0 && remains.unit === "deg" && Math.abs(remains.value) === 180), facts);
      assert.deepEqual(durations, [], facts);
      near(push.y - push.q, 0, tolerance.distance, facts);
      near(held.y - held.q, rise, tolerance.distance, facts);
      near(push.v - push.rate, 0, tolerance.distance, facts);
      near(held.v - held.rate, 0, tolerance.distance, facts);
      near(push.y, release.y, tolerance.distance, facts);
      near(held.y, catchAt.y, tolerance.distance, facts);
      near(catchAt.v - release.v, TRIAL_SETTING.gravity.y * (on - off), tolerance.distance, facts);
      near((catchAt.v + release.v) * (on - off) / 2, catchAt.y - release.y, tolerance.distance, facts);
    });
  });
