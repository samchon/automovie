import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSoftTextile,
} from "@automovie/interface";

import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { planMaterialGrip } from "./planMaterialGrip";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("planMaterialGrip particle admission", () => {
  let body: IAutoMovieMotionHumanBody;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
  });
  function run(
    soft: IAutoMovieMotionHumanProp.ISoftDomain,
    particle: number,
    anchored?: boolean,
  ) {
    const prop: IAutoMovieMotionHumanProp = {
      subject: "soft",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      points: {},
      soft,
    };
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      { props: [prop] },
    );
    const phases: IAutoMovieMotionHumanPhases<string> = requireMotionValue(
      prepareAuthoredHumanPhaseSequenceResult(context, {
        phases: [{ name: "held", length: 1, fixed: true, event: false }],
      }),
    );
    return planMaterialGrip(context, {
      phases,
      side: "right",
      time: "start",
      target: {
        type: "material",
        entity: "soft",
        particle,
        ...(anchored === undefined ? {} : { anchored }),
      },
    });
  }
  const domains: readonly [string, IAutoMovieMotionHumanProp.ISoftDomain, number][] = [
    [
      "textile",
      { type: "textile", columns: 3, rows: 5 } as IAutoMovieMotionHumanProp.ISoftDomain,
      15,
    ],
    [
      "compiled lattice",
      { lattice: { columns: 2, rows: 3 } } as IAutoMovieMotionHumanProp.ISoftDomain,
      6,
    ],
    [
      "indexed cloth",
      {
        type: "indexed-cloth",
        rest: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        mass: [1, 1, 1],
      } as IAutoMovieMotionHumanProp.ISoftDomain,
      3,
    ],
    [
      "cord",
      { type: "cord", links: 4 } as IAutoMovieMotionHumanProp.ISoftDomain,
      5,
    ],
  ];
  for (const [name, soft, count] of domains)
    test(`refuses a particle outside the ${name} domain and admits its last one`, () => {
      const refused = readMotionFinding(run(soft, 999999));
      assert.equal(refused.kind, "parameter");
      assert.equal(refused.axis, "target.particle");
      const admitted = readMotionFinding(run(soft, count - 1));
      assert.equal(admitted.axis, "stages");
    });

  test("an anchored grip refuses loose material and admits a fixed eyelet or a hung cord", () => {
    const loose = {
      type: "textile",
      columns: 1,
      rows: 3,
    } as IAutoMovieMotionHumanProp.ISoftDomain;
    const refused = readMotionFinding(run(loose, 2, true));
    assert.equal(refused.kind, "affordance");
    assert.equal(refused.axis, "target.anchored");
    assert.equal(readMotionFinding(run(loose, 2)).axis, "stages");
    const eyelet: Pick<
      IAutoMovieMotionHumanSoftTextile,
      "type" | "columns" | "rows" | "anchors"
    > = {
      type: "textile",
      columns: 1,
      rows: 3,
      anchors: [{ id: "eye", particle: 0, position: null }],
    };
    assert.equal(
      readMotionFinding(
        run(eyelet as IAutoMovieMotionHumanProp.ISoftDomain, 2, true),
      ).axis,
      "stages",
    );
    const cord = { type: "cord", links: 4 } as IAutoMovieMotionHumanProp.ISoftDomain;
    assert.equal(readMotionFinding(run(cord, 2, true)).axis, "stages");
  });
});
