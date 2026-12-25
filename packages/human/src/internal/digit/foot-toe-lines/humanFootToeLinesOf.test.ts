import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanFootFrame } from "../../body-anatomy/IHumanFootFrame";
import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { humanFootFrameOf } from "../../foot/foot-frame/humanFootFrameOf";
import { humanFootHeadsOf } from "../../foot/foot-heads/humanFootHeadsOf";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanFootToeLines } from "../IHumanFootToeLines";
import { humanFootToeLinesOf } from "./humanFootToeLinesOf";

test.each(Object.entries(HUMAN_TEST_PEOPLE))("each toe of the %s runs from its head through its pad's middle to its apex", (_name, { params }): void => {
  const { limbs: { feet } } = humanBodyLawPrepareSources(params);
  for (const side of ["left", "right"] as const) {
    const frame: IHumanFootFrame.IFrame = humanFootFrameOf(feet[side]);
    const { heads } = humanFootHeadsOf(frame);
    // Raising a head turns the line about the pad's middle, which keeps its height.
    const raised: AutoMovieVector3Tuple[] = heads.map(([x, y, z]): AutoMovieVector3Tuple => [x, 1.5 * y, z]);
    for (const lifted of [heads, raised]) {
      const lines: IHumanFootToeLines.ILine[] = humanFootToeLinesOf(frame, lifted);
      assert.equal(lines.length, HUMAN_FOOT_PRIOR_PRIOR.toes.length);
      lines.forEach(({ head, tip }: IHumanFootToeLines.ILine, k: number): void => {
        assert.deepEqual(head, lifted[k]);
        const toe = HUMAN_FOOT_PRIOR_PRIOR.toes[k]!;
        const apex: AutoMovieVector3Tuple = frame.at(toe.tip[0], toe.tip[1], 0);
        assert.ok(nclose(tip[0], apex[0], 1e-9) && nclose(tip[2], apex[2], 1e-9), `${side} ${k} apex`);
        const pad: AutoMovieVector3Tuple = frame.at(toe.pad[0], toe.pad[1], 0);
        const [dx, dz]: [number, number] = [tip[0] - head[0], tip[2] - head[2]];
        const share: number = ((pad[0] - head[0]) * dx + (pad[2] - head[2]) * dz) / (dx * dx + dz * dz);
        assert.ok(nclose(head[1] + share * (tip[1] - head[1]), toe.pad[2] * frame.L, 1e-9), `${side} ${k} pad`);
      });
    }
  }
});
