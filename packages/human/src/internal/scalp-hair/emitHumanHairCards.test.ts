import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairCard } from "./IHumanHairCard";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { emitHumanHairCards } from "./emitHumanHairCards";

test("each rail takes the light of the hairs beside it and not the leader's alone", (): void => {
  // Three hairs of two points lie across one strip, and only the last leans forward.
  const strands = { count: 3, points: 2 } as unknown as IHumanHairStrands;
  const tilts: Float32Array = new Float32Array(18);
  for (const at of [12, 15]) tilts[at] = 1;
  const card: IHumanHairCard = {
    group: { leader: 0, members: [0, 1, 2] }, columns: 3, rows: [0, 1], length: 0.1, width: 0.02,
    rails: Float64Array.of(-0.01, 0, 0.1, 0, 0, 0.1, 0.01, 0, 0.1, -0.01, -0.1, 0.1, 0, -0.1, 0.1, 0.01, -0.1, 0.1),
    along: Float64Array.of(0, 1),
    paths: Float64Array.of(-1, 0, 0, -1, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0),
  };
  const { normals } = emitHumanHairCards(strands, { tilts }, [0, 0, 0], [card], {
    size: 64, tiles: [{ x: 0, y: 0, width: 32, height: 32 }],
  });
  for (const row of [0, 9]) {
    const [left, middle, right]: number[] = [normals![row]!, normals![row + 3]!, normals![row + 6]!];
    assert.ok(left! < middle! && middle! < right!, `${left} ${middle} ${right}`);
    // The far rail hardly feels it: without a lean its normal is its direction from the axis.
    assert.ok(Math.abs(left! + 0.01 / Math.hypot(0.01, 0.1)) < 0.03, String(left));
  }
});
