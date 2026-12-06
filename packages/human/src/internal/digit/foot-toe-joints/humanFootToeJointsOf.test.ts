import type { AutoMovieVector3Tuple, IAutoMovieHumanFootToeLines } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanFootToeJointsOf } from "./humanFootToeJointsOf";

const TOLERANCE: number = 1e-9;

describe("humanFootToeJointsOf", () => {
  const lines: IAutoMovieHumanFootToeLines.ILine[] = [0, 1, 2, 3, 4].map(
    (k: number): IAutoMovieHumanFootToeLines.ILine => ({
      head: [150, 20, 10 * k],
      tip: [210 - 5 * k, 6, 12 * k],
    }),
  );
  const joints: AutoMovieVector3Tuple[][] = humanFootToeJointsOf(lines);

  test("runs each toe from its metatarsal head to its tip, the hallux with one interphalangeal joint", () => {
    assert.deepEqual(
      joints.map((toe: AutoMovieVector3Tuple[]): number => toe.length),
      [3, 4, 4, 4, 4],
    );
    lines.forEach((line: IAutoMovieHumanFootToeLines.ILine, k: number): void => {
      const toe: AutoMovieVector3Tuple[] | undefined = joints[k];
      assert.ok(toe !== undefined);
      assert.deepEqual(toe[0], line.head);
      assert.deepEqual(toe[toe.length - 1], line.tip);
    });
  });

  test("places the joints on the head-to-tip line in order", () => {
    lines.forEach((line: IAutoMovieHumanFootToeLines.ILine, k: number): void => {
      const toe: AutoMovieVector3Tuple[] | undefined = joints[k];
      assert.ok(toe !== undefined);
      const span: AutoMovieVector3Tuple = sub(line.tip, line.head);
      let last: number = 0;
      for (const joint of toe.slice(1, -1)) {
        const off: AutoMovieVector3Tuple = sub(joint, line.head);
        const share: number = dot(off, span) / dot(span, span);
        // On the line: the offset is its share of the span.
        assert.ok(Math.abs(off[0] - share * span[0]) <= TOLERANCE);
        assert.ok(Math.abs(off[1] - share * span[1]) <= TOLERANCE);
        assert.ok(Math.abs(off[2] - share * span[2]) <= TOLERANCE);
        assert.ok(share > last && share < 1, `${k}: ${share}`);
        last = share;
      }
    });
  });
});

function sub(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
