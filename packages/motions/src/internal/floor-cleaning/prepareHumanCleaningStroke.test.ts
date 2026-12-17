import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";
import { prepareHumanCleaningStroke } from "./prepareHumanCleaningStroke";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareHumanCleaningStroke", () => {
  test("refuses non-positive stroke or recovery seconds and missing handle custody", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const origin: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0.4 }, rotation: IDENTITY };
    const params: AutoMovieMotionHumanUtensilTasks.IFloorStroke = {
      tool: "vacuum",
      frame: { type: "world", transform: origin },
      ready: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      far: { position: { x: 0, y: 0, z: 0.25 }, rotation: IDENTITY },
      recovered: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      strokeSeconds: 0.5,
      recoverSeconds: 0.5,
    };

    for (const axis of ["strokeSeconds", "recoverSeconds"] as const) {
      const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(
        prepareHumanCleaningStroke(
          motionActionContext(body, { ...params, [axis]: 0 }),
          "vacuum",
          "forward",
          [{ side: "right", site: "handle" }],
        ),
      );
      assert.deepEqual([finding.kind, finding.axis], ["parameter", axis]);
    }

    const custody: ReturnType<typeof readMotionFinding> = readMotionFinding(
      prepareHumanCleaningStroke(
        motionActionContext(body, params, {
          props: [{ subject: "vacuum", frame: origin, points: {}, affordances: [] }],
        }),
        "vacuum",
        "forward",
        [{ side: "right", site: "handle" }],
      ),
    );
    assert.equal(custody.kind, "affordance");
  });

  test("a compiled stroke reads props only when reached and keeps the direct plan", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const half: number = body.measure.shoulderHalfWidth;
    const affordances: IAutoMovieAffordance[] = (["left", "right"] as const).map(
      (side): IAutoMovieAffordance => ({
        id: side,
        kind: "bar",
        aperture: 0.036,
        symmetry: "round",
        extent: null,
        frame: {
          translation: { x: side === "left" ? half : -half, y: 0, z: 0 },
          rotation: side === "left" ? { x: 0, y: 1, z: 0, w: 0 } : IDENTITY,
          scale: { x: 1, y: 1, z: 1 },
        },
      }),
    );
    const height: number = (body.measure.waistHeight + body.measure.shoulderHeight) / 2;
    const broom: IAutoMovieMotionHumanProp = {
      subject: "broom",
      frame: { position: { x: 0, y: height, z: 0.36 }, rotation: IDENTITY },
      body: { mass: 1, centerOfMass: null },
      affordances,
      // The grasp closes on the shaft joining both grip sites.
      shapes: [{
        kind: "capsule",
        id: "shaft",
        material: "wood",
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } },
        radius: 0.018,
        halfLength: half,
      }],
      points: {},
    };
    const entry: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { props: [broom] });
    let reads: number = 0;
    function occurrence(
      params: AutoMovieMotionHumanUtensilTasks.IFloorStroke,
    ): IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IFloorStroke> {
      return {
        ...entry,
        params,
        prop(subject: string): ReturnType<typeof entry.prop> {
          ++reads;
          return entry.prop(subject);
        },
      };
    }
    const params: AutoMovieMotionHumanUtensilTasks.IFloorStroke = {
      tool: broom.subject,
      frame: { type: "world", transform: { position: { x: 0, y: height, z: 0.36 }, rotation: IDENTITY } },
      ready: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      far: { position: { x: 0, y: 0, z: 0.03 }, rotation: IDENTITY },
      recovered: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      strokeSeconds: 0.5,
      recoverSeconds: 0.5,
    };
    const holders = [
      { side: "left", site: "left" },
      { side: "right", site: "right" },
    ] as const;

    // A refused clock exits before the base and the share observe any prop.
    assert.equal(
      prepareHumanCleaningStroke(occurrence({ ...params, strokeSeconds: -1 }), "sweep", "swept", holders, 0.4).success,
      false,
    );
    assert.equal(reads, 0);

    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IFloorStroke> =
      occurrence(params);
    const compiled: IAutoMovieMotionHumanPrepared = requireMotionValue(
      prepareHumanCleaningStroke(context, "sweep", "swept", holders, 0.4),
    );
    const work: number = reads;
    assert.ok(work > 0);
    reads = 0;
    const phases = requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult(context, { phases: [
      { name: "approach", length: 0.4, fixed: true },
      { name: "stroke", length: 0.5, fixed: true },
      { name: "swept", length: 0.5, fixed: true },
      { name: "recovered", length: 0, fixed: true },
    ] }));
    const base = AutoMovieMotionHumanBase.entered(context, { phases });
    const direct: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base,
      parts: [AutoMovieMotionHumanCustody.share(AutoMovieMotionHumanAuthoring.over(context, [base]), {
        phases,
        prop: broom.subject,
        frame: params.frame,
        approach: "together",
        holders: holders.map((holder) => ({ ...holder, start: "stroke" as const })),
        recourse: ["lean", "lower"],
        path: [
          { time: "stroke", pose: params.ready },
          { time: "swept", pose: params.far },
          { time: "recovered", pose: params.recovered },
        ],
      })],
      decisive: "swept",
      family: "sweep",
      interrupts: prepareRepeatGripCut("sweep"),
    }));
    // The compiled plan does exactly the direct work and publishes the same plan.
    assert.equal(reads, work);
    assert.deepEqual(compiled.events, direct.events);
    assert.deepEqual(compiled.contacts, direct.contacts);
    assert.equal(compiled.holds.length, direct.holds.length);
    assert.equal(compiled.decisive, direct.decisive);
    assert.equal(compiled.end, direct.end);
    assert.deepEqual(compiled.interrupts, direct.interrupts);
  });
});
