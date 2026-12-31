import type { IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";

const tip = onBody("lever", "tip");
const half = { x: 0.1, y: 0.1, z: 0.1 };

/** A lever of 1 m along +Y that turns about +X, beside a block that stands still. */
function pose(
  statements: readonly IAutoMovieStagingStatement[],
  { range = { least: -170, most: 170 }, sites = [], stand = { x: 0, y: 0, z: 0 } }: {
    readonly range?: { readonly least: number; readonly most: number };
    readonly sites?: readonly { readonly id: string; readonly y: number; readonly z: number }[];
    readonly stand?: { readonly x: number; readonly y: number; readonly z: number };
  } = {},
) {
  const given = stateBodies({
    bodies: [
      { fixed: true, rig: drawChain("lever", [{ length: 1, freedom: { range } }], {
        sites: sites.map(({ id, y, z }) => ({
          id, surface: { type: "point" },
          on: { type: "link", id: "link-1", frame: { ...TRIAL_ORIGIN, position: { x: 0, y, z } } },
        })),
      }) },
      { fixed: true, rig: createBlockRig({ id: "stand", half, mass: null, sites: [] }),
        place: { ...TRIAL_ORIGIN, position: stand } },
    ],
    statements,
  });
  const solved = AutoMovieKinematicsPoseSolve.solve(askPose(given, { rounds: 1 }));
  assert.ok(solved.success);
  const { rounds, answers, pose: { bodies } } = solved.value;
  return { rounds, turn: bodies[0]!.values[0]!, met: answers.every(({ outcome }) => outcome.type === "met") };
}

function near(solved: ReturnType<typeof pose>, turn: number, within: number): void {
  assert.deepEqual([solved.met, solved.rounds], [true, 0]);
  assert.ok(Math.abs(solved.turn - turn) <= within, `${solved.turn} instead of ${turn}`);
}

/** A goal for the value of the lever itself. */
function turned(least: number, most: number): IAutoMovieStagingStatement {
  return {
    type: "goal", id: "turned", when: { type: "moment", at: atMoment("start") },
    aim: { type: "measure", within: { least, most },
      measure: { type: "coordinate", coordinate: { body: "lever", of: "joint-1", axis: "turn" } } },
  };
}

describe("The arcs that several wishes leave a hinge", (): void => {
  test.each([4, 8])("%i exact pins of different ranks share one turn without a round", (count) => {
    const turn = 37;
    const sites = Array.from({ length: count }, (_, i) => {
      const angle = (2 * Math.PI * i) / count + 0.3;
      const radius = 0.2 + i / count;
      return { id: `site-${i}`, y: radius * Math.cos(angle), z: radius * Math.sin(angle) };
    });
    const cos = Math.cos(turn * Math.PI / 180);
    const sin = Math.sin(turn * Math.PI / 180);
    const solved = pose(sites.map(({ id, y, z }, i) => wishFrame({
      id: "pin-" + id, of: onBody("lever", id), rank: i % 2 ? 1000 : 10,
      hold: { x: 0, y: y * cos - z * sin, z: y * sin + z * cos },
    })), { sites });
    // A slack of 5e-8 m turns the shortest arm of 0.2 m by less than 2e-5 degrees.
    near(solved, turn, 2e-5);
  });

  test("a bound that only touches the circle keeps its single point although rounding parts them", () => {
    // The site lies on a radius of 0.05 ** 0.5 m, whose top is a millionth of a tolerance too low.
    const radius = Math.sqrt(0.05);
    const solved = pose(
      [wishFrame({ id: "top", of: onBody("lever", "site"), hold: { z: radius + 1e-9 } })],
      { sites: [{ id: "site", y: 0.1, z: 0.2 }] },
    );
    near(solved, 90 - Math.atan2(0.2, 0.1) * 180 / Math.PI, 1e-6);
  });

  test("two arcs meet in one point, and past it none is claimed", () => {
    const corner = (y: number, z: number) => pose([
      wishFrame({ id: "high", of: tip, hold: { y: { type: "bounded", least: y } } }),
      wishFrame({ id: "far", of: tip, hold: { z: { type: "bounded", least: z } } }),
    ]);
    near(corner(Math.SQRT1_2, Math.SQRT1_2), 45, 1e-4);
    assert.equal(corner(0.8, 0.8).met, false);
  });

  test("a range of the turn itself picks the branch and the revolution", () => {
    const across = wishFrame({ id: "across", of: tip, hold: { z: 0.5 } });
    const range = { least: -720, most: 720 };
    // The tip crosses z = 0.5 at 30 and 150 degrees of every revolution.
    near(pose([across, turned(100, 200)], { range }), 150, 1e-9);
    near(pose([across, turned(300, 500)], { range }), 390, 1e-9);
    near(pose([turned(-600, -250), across], { range }), -330, 1e-9);
    near(pose([across, turned(150, 150)], { range }), 150, 1e-5);
    assert.equal(pose([across, turned(40, 140)], { range }).met, false);
  });

  test("the axes of the turning link can measure a frame that stands still", () => {
    // At a turn t the tip sees the point (0, 2, 0) at y = 2 cos t - 1 and z = -2 sin t.
    const solved = (y: number) => pose([wishFrame({
      id: "seen", around: tip, of: onBody("stand"), hold: { y: { type: "bounded", least: y - 1, most: y + 1 }, z: -1 },
    })], { stand: { x: 0, y: 2, z: 0 } });
    near(solved(1), 30, 1e-9);
    near(solved(-2.5), 150, 1e-9);
  });

  test("both bounds of a distance count, whichever end the hinge carries", () => {
    const apart = (least: number, most: number, reverse: boolean) => pose([{
      type: "goal", id: "apart", when: { type: "moment", at: atMoment("start") },
      aim: { type: "measure", within: { least, most }, measure: {
        type: "distance", from: reverse ? tip : onBody("stand"), to: reverse ? onBody("stand") : tip,
      } },
    }], { range: { least: 0, most: 170 }, stand: { x: 0, y: 1, z: 0 } });
    for (const reverse of [false, true]) {
      // The chord of a turn t on the unit circle is 2 sin(t / 2).
      near(apart(1, 1.2, reverse), 60, 1e-9);
      assert.equal(apart(2.1, 2.2, reverse).met, false);
    }
  });
});
