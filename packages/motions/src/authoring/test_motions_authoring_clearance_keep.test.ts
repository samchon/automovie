import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanClearance,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanVariation,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { resolve as humanSkillResolve } from "../internal/striking-timing/human-skill/resolve";

/**
 * A prepared head clearance keeps its margin by turning free joints.
 *
 * The average man stands upright facing +Z; a wall rises from the floor 0.15 m
 * ahead of his head's joint. Fixed phases `a` (0.5 s), `b` (1 s) and `c`
 * (0.5 s) give the half-open window [0.5, 1.5) s.
 *
 * Scenarios:
 *
 * 1. The displayed head stays 30 mm farther from the wall within the
 *    shortfall, including at the first key. The joint tracks are confined to
 *    the trunk and head, and the root stays fixed.
 * 2. At the end of the window and outside it the composed posture is the base's.
 * 3. A margin smaller than the gap he stands at leaves the posture as it is.
 * 4. Refusals: an arm's bone on `parts` (`parameter`), the hips on `parts`
 *    (`parameter`), and a margin of 2 m, beyond any reach of the spine, on
 *    `parts` (`reach`) during preparation.
 * 5. The same act composed twice reads the same posture at every sampled
 *    second, read forward and backward.
 * 6. A margin given as a skill range (8 cm for a novice, 2 cm for an elite)
 *    draws more for a novice than an elite, reports the reading under its
 *    key in the part's variations, and the same seed replays it.
 * 7. A draw below the nominal margin keeps the nominal distance. A reachable
 *    increase opens the gap further and an increase beyond the spine's reach
 *    leaves the nominal posture in place.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the kept margin, the handoff to the base, the untouched clear posture, each refusal and deterministic reads.
 * @evidence contracts/development/testing.md#behavioral-verification Composes the part into an act on a stored body with a scene obstacle and measures the evaluator's posture with the public clearance query.
 * @evidence contracts/development/testing.md#independent-expectations The margin is the measured gap plus 30 mm, the window's seconds are the fixed phase sums, and at the end the base posture is the oracle.
 */
export async function test_motions_authoring_clearance_keep(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const head = body.poseResolution.prepareBones(["head"]).map(
    AutoMovieMotionHumanPosture.prepareDisplay(body)(standing),
  )[AutoMovieEngineBoneIndex.head]!.worldPosition.z;
  const near: number = head + 0.15;
  const wall: IAutoMovieMotionHumanObstacle = {
    subject: "wall",
    footprint: [
      { x: -1, y: 0, z: near },
      { x: 1, y: 0, z: near },
      { x: 1, y: 0, z: near + 0.2 },
      { x: -1, y: 0, z: near + 0.2 },
    ],
    bottom: 0,
    top: 3,
  };
  const context: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(body, {}, { posture: standing }),
    obstacles: (): readonly IAutoMovieMotionHumanObstacle[] => [wall],
  };
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [
        { name: "a", length: 0.5, fixed: true, event: false },
        { name: "b", length: 1, fixed: true, event: false },
        { name: "c", length: 0.5, fixed: true, event: false },
      ],
    },
  );
  const base = preparedMotion.part();
  const subjects: readonly IAutoMovieMotionHumanClearance.ISubject[] = [
    { type: "obstacles" },
  ];
  const query = AutoMovieMotionHumanClearance.prepareQuery(context, {
    parts: ["head"],
    subjects,
  });
  const gap = (posture: IAutoMovieMotionHumanPosture, time: number) =>
    query(posture, time)[0]!.distance;
  const standingGap: number = gap(standing, 1);
  const keep = (
    props: Partial<IAutoMovieMotionHumanClearance.IKeep<string>>,
  ): IAutoMovieMotionHumanPreparedPart =>
    AutoMovieMotionHumanClearance.keep(context, {
      phases,
      parts: ["head"],
      subjects,
      start: "b",
      end: "c",
      ...props,
    });
  function act(part: IAutoMovieMotionHumanPreparedPart, owner = context) {
    const motion = AutoMovieMotionHumanAuthoring.prepare(owner, {
      phases,
      base,
      parts: [part],
    });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    return (time: number) => read(time, [], undefined, standing);
  }
  const unchanged = act(base);

  // 1. The margin is kept inside the window.
  const margin: number = standingGap + 0.03;
  const part: IAutoMovieMotionHumanPreparedPart = keep({ margin });
  const plan = act(part);
  const inside: number[] = [0.5, 1, 1.5 - 1 / 30];
  TestValidator.predicate(
    "the clearance writes only trunk and head joints",
    part.tracks.length > 0 &&
      part.tracks.every(
        (track): boolean =>
          track.type === "joint" &&
          ["spine", "chest", "upperChest", "neck", "head"].includes(track.bone),
      ),
  );
  TestValidator.predicate(
    "the standing head starts clear of the wall",
    standingGap > 0,
  );
  for (const s of inside) {
    const posture: IAutoMovieMotionHumanPosture = plan(s);
    TestValidator.predicate(
      `the head keeps its margin with a fixed root at ${s} s`,
      gap(posture, s) >= margin - SHORTFALL &&
        vclose(posture.root, standing.root, 0) &&
        posture.yaw === standing.yaw &&
        posture.pitch === standing.pitch &&
        posture.roll === standing.roll,
    );
  }

  // 2. Hand back to the base at the end of the window.
  TestValidator.predicate(
    "the end of the window and the seconds outside it show the base posture",
    [0, 0.25, 1.5, 1.75, 2].every(
      (s: number): boolean =>
        JSON.stringify(plan(s)) === JSON.stringify(unchanged(s)),
    ),
  );

  // 3. Already clear.
  const clear = act(keep({ margin: standingGap / 2 }));
  TestValidator.predicate(
    "a posture already clear is left as it is",
    JSON.stringify(clear(1)) === JSON.stringify(unchanged(1)),
  );

  // 4. Refusals.
  const refused = (task: () => unknown): AutoMovieMotionHumanRefusal | null =>
    captureRefusal(AutoMovieMotionHumanRefusal, task);
  const arm: AutoMovieMotionHumanRefusal | null = refused(() =>
    keep({ parts: ["leftLowerArm"] }),
  );
  const hips: AutoMovieMotionHumanRefusal | null = refused(() =>
    keep({ parts: ["hips"] }),
  );
  const unreachable = refused(() => keep({ margin: 2 }));
  TestValidator.predicate(
    "an arm and the hips are refused on parts",
    arm?.kind === "parameter" &&
      arm.axis === "parts" &&
      hips?.kind === "parameter" &&
      hips.axis === "parts",
  );
  TestValidator.predicate(
    "a margin beyond the spine's reach is refused on parts during preparation",
    unreachable?.kind === "reach" && unreachable.axis === "parts",
  );

  // 6. A skill range: a novice keeps more than an elite, the reading is
  // reported, and the same seed replays it.
  const range: IAutoMovieMotionHumanVariation.IRange = {
    key: "clearance.test",
    novice: 0.08,
    elite: 0.02,
    unit: "m",
    source: { type: "provisional", missing: "a test's own range" },
    scatter: [0.2, 0.05],
  };
  const at = (level: "novice" | "elite"): IAutoMovieMotionHumanPreparedPart =>
    AutoMovieMotionHumanClearance.keep(
      {
        ...context,
        skill: humanSkillResolve({ type: "level", level }, "unit"),
      },
      { phases, parts: ["head"], subjects, start: "b", end: "c", margin: range },
    );
  const novice: number | undefined = at("novice").variations?.[0]?.value;
  const elite: number | undefined = at("elite").variations?.[0]?.value;
  TestValidator.predicate(
    "a novice's drawn margin exceeds an elite's, reported and replayed",
    novice !== undefined &&
      elite !== undefined &&
      novice > elite &&
      at("novice").variations?.[0]?.key === "clearance.test" &&
      at("novice").variations?.[0]?.value === novice,
  );

  function sampled(
    minimum: number,
    spread: number,
    select: (value: number) => boolean,
  ): {
    context: IAutoMovieMotionHumanActionContext;
    range: IAutoMovieMotionHumanVariation.IRange;
    draw: number;
  } {
    const varied: IAutoMovieMotionHumanVariation.IRange = {
      ...range,
      novice: minimum,
      elite: minimum,
      scatter: [spread, spread],
      style: 0,
    };
    for (const seed of ["a", "b", "c", "d", "e", "f", "g", "h"]) {
      const trial: IAutoMovieMotionHumanActionContext = {
        ...motionActionContext(body, {}, { seed, posture: standing }),
        obstacles: context.obstacles,
      };
      const draw: number = AutoMovieMotionHumanVariation.quantity(trial, {
        range: varied,
      }).value;
      if (select(draw)) return { context: trial, range: varied, draw };
    }
    throw new Error("The fixture needs a seed with the requested margin draw");
  }
  function variedPosture(trial: ReturnType<typeof sampled>): IAutoMovieMotionHumanPosture {
    const part = AutoMovieMotionHumanClearance.keep(trial.context, {
      phases,
      parts: ["head"],
      subjects,
      start: "b",
      end: "c",
      margin: trial.range,
    });
    return act(part, trial.context)(1);
  }
  const below = sampled(
    margin,
    0.35,
    (value: number): boolean => value < margin - 0.01,
  );
  TestValidator.predicate(
    "downward scatter leaves the authored minimum in force",
    gap(variedPosture(below), 1) >= margin - SHORTFALL,
  );
  const above = sampled(margin, 0.15, (value: number): boolean =>
    value > margin + 0.002 && value < margin + 0.025,
  );
  TestValidator.predicate(
    "reachable upward scatter opens the gap beyond its fixed minimum",
    gap(variedPosture(above), 1) >= above.draw - SHORTFALL,
  );
  const excessive = sampled(margin, 100, (value: number): boolean => value > 2);
  TestValidator.equals(
    "an unreachable extra margin returns the minimum-clearance posture",
    JSON.stringify(variedPosture(excessive)),
    JSON.stringify(plan(1)),
  );

  // 5. Determinism and sample order.
  const again = act(keep({ margin }));
  const forward: string[] = inside.map((s: number): string =>
    JSON.stringify(plan(s)),
  );
  const backward: string[] = [...inside]
    .reverse()
    .map((s: number): string => JSON.stringify(again(s)))
    .reverse();
  TestValidator.predicate(
    "the same act reads the same postures in either order",
    forward.every((text: string, i: number): boolean => text === backward[i]),
  );
}

/**
 * The shortfall `keep` leaves, metres: it restores until the worst pair lies
 * within the 0.1 mm shift its gradient is read over.
 */
const SHORTFALL: number = 1e-4;
