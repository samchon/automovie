import {
  AutoMovieArchetypeDie,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSwim,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSelectiveSetDown } from "../../next/AutoMovieMotionHumanSelectiveSetDown";
import { AutoMovieMotionHumanSwim } from "../../next/AutoMovieMotionHumanSwim";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";

/*
 * Capture cases of the stock scene templates, each the runnable example a
 * production review starts from, staged with stock props and the public
 * owners only:
 *
 * - `scene-selective-set-down`: one hand gathers two dice, sets the selected
 *   die on its mark and keeps the other while the left hand holds a third;
 *   verdicts read the retained die's grip and the deposited die's rest.
 * - `scene-surface-recovery`: a dog paddle falters and recovers into a float;
 *   its metrics are the waterline review samples at the falter's `dip` and
 *   `breath`, both sides of the join and the settle.
 * Parameter bodies: The sweep bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function sceneTemplateCases(
  bodies: readonly string[] = ["m-average"],
): IMotionCaptureCase[] {
  return bodies.flatMap((id: string): IMotionCaptureCase[] => {
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    return [
      attempt(
        `scene-selective-set-down${suffix}`,
        (): IMotionCaptureCase =>
          selectiveSetDown(id, `scene-selective-set-down${suffix}`),
      ),
      attempt(
        `scene-surface-recovery${suffix}`,
        (): IMotionCaptureCase =>
          surfaceRecovery(id, `scene-surface-recovery${suffix}`),
      ),
    ];
  });
}

const WATER: number = 0.8;
const STEP: number = 1 / 240;

// A case that refuses is reported as its refusal, not dropped.
function attempt(
  name: string,
  build: () => IMotionCaptureCase,
): IMotionCaptureCase {
  try {
    return build();
  } catch (error: unknown) {
    return FamilyCaseKit.refused(name, error);
  }
}

function selectiveSetDown(id: string, name: string): IMotionCaptureCase {
  const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
  const board: ReturnType<typeof AutoMovieArchetypeTable.create> =
    AutoMovieArchetypeTable.create({ kind: "workbench" });
  const at: IAutoMovieVector3 = { x: 0, y: 0, z: 0.72 };
  const top: number =
    at.y +
    board.affordances.find(
      (site: IAutoMovieAffordance): boolean => site.id === "top",
    )!.frame.translation.y;
  function die(
    subject: string,
    x: number,
    z: number,
  ): IAutoMovieMotionHumanProp {
    return AutoMovieMotionHumanObject.prop(
      subject,
      AutoMovieArchetypeDie.create({ id: subject }),
      { at: { x, y: top, z }, yaw: 0 },
    );
  }
  const props: IAutoMovieMotionHumanProp[] = [
    AutoMovieMotionHumanObject.prop("bench", board, {
      at,
      yaw: 0,
      fixed: true,
    }),
    die("chosen", -0.28, 0.48),
    die("keeper", -0.18, 0.49),
    die("other", 0.26, 0.47),
  ];
  const staged: ReturnType<typeof AutoMovieMotionHumanSelectiveSetDown.stage> =
    AutoMovieMotionHumanSelectiveSetDown.stage({
      id: "dice",
      performer: "a",
      hand: "right",
      selected: { prop: "chosen", grip: "grip" },
      retained: { prop: "keeper", grip: "grip" },
      table: { prop: "bench", face: "top", mark: { x: -0.29, y: 0, z: -0.12 } },
    });
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: name,
      performers: [
        {
          subject: "a",
          body: who.body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { level: "trained" },
        },
      ],
      props,
      laws: [staged.law],
      composition: {
        type: "sequence",
        parts: [
          AutoMovieMotionHumanChain.subject("a")
            .stand({ hold: 0.3, sway: 0 })
            .pickUp({ prop: "other", hand: "left", handle: "grip", lift: 0.06 })
            .node,
          staged.chain.node,
          AutoMovieMotionHumanChain.subject("a").stand({ hold: 0.4, sway: 0 })
            .node,
        ],
      },
    });
  const release: number = performance.instant({ of: "dice", event: "release" });
  const settled: number = performance.instant({ of: "dice", event: "settled" });
  const end: number = performance.duration;
  const rest: IAutoMovieVector3 = performance.prop("chosen", settled).position;
  function wristToKeeper(seconds: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      performance.prop("keeper", seconds).position,
      performance.bones("a", seconds).get("rightHand")!.worldPosition,
    );
  }
  const kept: number = AutoMovieEngineVector3.distance(
    wristToKeeper(release - STEP),
    wristToKeeper(end),
  );
  const moved: number = AutoMovieEngineVector3.distance(
    rest,
    performance.prop("chosen", end).position,
  );
  return {
    name,
    times: FamilyCaseKit.times(performance, 0.25, [
      [
        performance.instant({ of: "dice", event: "selectedGrip" }),
        "selectedGrip",
      ],
      [
        performance.instant({ of: "dice", event: "retainedGrip" }),
        "retainedGrip",
      ],
      [settled, "settled"],
      [release, "release"],
    ]),
    performers: [FamilyCaseKit.figure(performance, who.man, "a")],
    verdicts: [
      {
        name: "retained die stays in the hand after the selective release",
        passed: kept <= 0.005,
        detail: `${(kept * 1000).toFixed(2)} mm of hand-relative drift, bound 5 mm`,
      },
      {
        name: "selected die rests where it settled",
        passed: moved <= 0.001,
        detail: `${(moved * 1000).toFixed(2)} mm after settling, bound 1 mm`,
      },
    ],
  };
}

function surfaceRecovery(id: string, name: string): IMotionCaptureCase {
  const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: name,
      performers: [
        {
          subject: "a",
          body: who.body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("a")
        .swim({ kind: "dogPaddle", count: 1, water: WATER }, "paddle")
        .swim({ kind: "falter", water: WATER }, "slip")
        .swim({ kind: "float", count: 1, water: WATER }, "recovery").node,
    });
  const dip: number = performance.instant({ of: "slip", event: "dip" });
  const breath: number = performance.instant({ of: "slip", event: "breath" });
  const join: number = performance.instant({ of: "recovery", event: "start" });
  const samples: IAutoMovieMotionHumanSwim.IWaterline[] =
    AutoMovieMotionHumanSwim.waterline(
      who.body,
      (seconds: number): ReturnType<AutoMovieMotionHumanPerformance["bones"]> =>
        performance.bones("a", seconds),
      WATER,
      [dip, breath, join - STEP, join + STEP, performance.duration - STEP],
    );
  const [atDip, atBreath, before, after, settle]: readonly (
    | IAutoMovieMotionHumanSwim.IWaterline
    | undefined
  )[] = samples;
  return {
    name,
    times: FamilyCaseKit.times(performance, 0.25, [
      [dip, "dip"],
      [breath, "breath"],
      [join, "join"],
    ]),
    performers: [FamilyCaseKit.figure(performance, who.man, "a")],
    metrics: { waterline: samples },
    verdicts: [
      {
        name: "the falter dips the mouth and breathes above the water",
        passed: atDip!.mouth < 0 && atBreath!.mouth > 0.015,
        detail: `mouth ${(atDip!.mouth * 1000).toFixed(1)} mm at dip, ${(atBreath!.mouth * 1000).toFixed(1)} mm at breath`,
      },
      {
        name: "the join keeps the pelvis and mouth continuous",
        passed:
          Math.abs(before!.pelvis - after!.pelvis) < 0.018 &&
          Math.abs(before!.mouth - after!.mouth) < 0.018,
        detail: `pelvis ${(Math.abs(before!.pelvis - after!.pelvis) * 1000).toFixed(1)} mm, mouth ${(Math.abs(before!.mouth - after!.mouth) * 1000).toFixed(1)} mm across the join`,
      },
      {
        name: "the float settles supine with the mouth clear",
        passed: Math.abs(settle!.pitch) < 25 && settle!.mouth > 0.015,
        detail: `pitch ${settle!.pitch.toFixed(1)} degrees, mouth ${(settle!.mouth * 1000).toFixed(1)} mm`,
      },
    ],
  };
}
