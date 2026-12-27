import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { JUMPING_BODIES } from "../test/support/JUMPING_BODIES";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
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
import { leadTargets } from "./leadTargets";

/** Seconds of the takeoff, the landing, the last wish for the body, and the end of the contacts. */
const [LEAVES, LANDS, WISHED, ENDS] = [0.65, 0.85, 1.4, 1.401];

/** Metres from where a body stands to the height that is wished last. None of them reaches 0.6 m further up. */
const LASTS: readonly (readonly [name: string, to: number, jumps: boolean])[] = [
  ["that stands", -0.1, false],
  ["behind a jump", -0.1, true],
  ["that cannot reach so high", 0.6, false],
];

for (const { name, rig, height, soles, yaw } of JUMPING_BODIES)
  test.each(LASTS)(`${name} %s keeps the pose of the last wish while only its contacts go on`, (_name, to, jumps): void => {
    const { id } = rig;
    const contacts = (at: string, during: ReturnType<typeof spanOf>) => soles.map(([site, x, z]) =>
      meetAt(`${at}-${site}`, during, offsetFrom(onBody("ground", "floor"), { x, y: 0, z }, turnBy("y", yaw)), onBody(id, site), {
        hold: { turnX: { type: "open" } },
      }));
    withTimed({
      ...TRIAL_SETTING, id: "last-wish", end: atMoment("end"),
      bodies: [placeGround(), placeBody(id, rig, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: height, z: 0 } } })],
      statements: [
        momentAt("begin", 0), momentAt("wished", WISHED), momentAt("end", ENDS),
        ...(jumps
          ? [
              momentAt("leave", LEAVES), momentAt("land", LANDS),
              ...contacts("leaves", spanOf(atMoment("begin"), atMoment("leave"))), ...contacts("lands", spanOf(atMoment("land"), atMoment("end"))),
            ]
          : contacts("stands", spanOf(atMoment("begin"), atMoment("end")))),
        goalOnPlace("last", atMoment("wished"), onBody(id), { x: 0, y: height + to, z: 0 }),
      ],
    }, (timed): void => {
      const step: number = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 1));
      const base: IMovement = { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] };
      const { movement, targets } = leadTargets(timed, acceptStaged(firstWay(timed, base, step)), step);
      const poseAt = (second: number) => targets.find((one) => one.second === second)?.knot.pose.bodies.find(({ body }) => body === 1);
      const [wished, last] = [poseAt(WISHED), poseAt(ENDS)];
      assert.ok(wished !== undefined && last !== undefined);
      const solves = targets.map(({ second, knot: { parts } }) => [second, ...parts.map(({ rounds, stopped, answers }) => ({
        rounds, stopped, unmet: answers.filter(({ outcome }) => outcome.type !== "met").map(({ statement, part, outcome }) => [statement, part, outcome]),
      }))]);
      const facts: string = JSON.stringify({ poses: [wished, last].map(({ root, values }) => [root.position, [...values]]), solves });
      const { distance, angle } = TRIAL_SETTING.tolerance;
      if (to < 0) near(wished.root.position.y, height + to, distance, facts);
      else assert.ok(wished.root.position.y < height + to - 10 * distance, facts);
      const played = acceptStaged(readPose({
        passes: timed.passes, staging: timed.staging, bodies: [1], pieces: movement.pieces, second: ENDS, side: "left",
      })).bodies[0]!;
      for (const one of [last, played]) near(one.root.position.y, wished.root.position.y, distance, facts);
      for (const [index, value] of wished.values.entries()) near(last.values[index]!, value, angle, `${index} ${facts}`);
    });
  });
