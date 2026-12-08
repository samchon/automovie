import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClinch,
  IAutoMovieMotionHumanSegment,
  IAutoMovieProficiency,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain, AutoMovieMotionHumanPerformance } from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { AutoMovieMotionHumanGrappling } from "./AutoMovieMotionHumanGrappling";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

/** `a`'s clinch on `b`, who stands 0.55 m ahead facing it. */
function clinch(
  body: IAutoMovieMotionHumanBody,
  params: Omit<IAutoMovieMotionHumanClinch.IParams, "partner">,
  options: { level?: IAutoMovieProficiency.Level; hand?: AutoMovieHumanSide } = {},
): IAutoMovieMotionHumanSegment {
  return new AutoMovieMotionHumanPerformance({
    seed: "clinch",
    performers: [
      {
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: options.level ?? "trained" },
        ...(options.hand === undefined ? {} : { dominance: { hand: options.hand } }),
      },
      {
        subject: "b",
        body,
        at: { x: 0, y: 0, z: 0.55 },
        yaw: 180,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "clinch",
      template: AutoMovieMotionHumanGrappling.clinch,
      params: { partner: "b", ...params },
    }).node,
  }).segments("a")[0]!;
}

/** An event's second on the clinch's clock. */
function at(segment: IAutoMovieMotionHumanSegment, name: string): number {
  const time: number | undefined = segment.motion.events.find((event) => event.name === name)?.time;
  assert.ok(time !== undefined, `no ${name} event`);
  return time;
}

describe("AutoMovieMotionHumanGrappling.clinch", () => {
  test("closes both hands on the partner from ready to relax, holding the authored seconds", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    for (const grip of ["plum", "collarSleeve"] as const) {
      const segment: IAutoMovieMotionHumanSegment = clinch(body, { grip, hold: 1.5 });
      const grips = segment.motion.contacts.filter((contact) => contact.kind === "grip");
      assert.deepEqual(
        grips.map((contact) => contact.part).sort(),
        ["leftHand", "rightHand"],
        `${grip}: ${grips.map((contact) => contact.part).join(", ")}`,
      );
      for (const contact of grips)
        assert.ok(
          contact.support?.kind === "person" && contact.support.subject === "b",
          `${grip}: ${contact.part} grips no part of the partner`,
        );
      const held: number = at(segment, "relax") - at(segment, "ready");
      assert.ok(Math.abs(held - 1.5) < 0.3, `${grip}: held ${held} s`);
    }
  });

  test("takes the collar with the dominant hand", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    for (const hand of ["left", "right"] as const) {
      const segment: IAutoMovieMotionHumanSegment = clinch(body, { grip: "collarSleeve" }, { hand });
      const collar = segment.motion.contacts.find(
        (contact) =>
          contact.kind === "grip" &&
          contact.support?.kind === "person" &&
          "region" in contact.support &&
          (contact.support.region === "neckLeft" || contact.support.region === "neckRight"),
      );
      assert.equal(collar?.part, `${hand}Hand`, `${hand}-handed collar by ${collar?.part}`);
    }
  });

  test("reaches the grip sooner at elite skill than at novice", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const novice: number = at(clinch(body, { grip: "plum" }, { level: "novice" }), "ready");
    const elite: number = at(clinch(body, { grip: "plum" }, { level: "elite" }), "ready");
    assert.ok(elite < novice, `elite ${elite} s, novice ${novice} s`);
  });
});
