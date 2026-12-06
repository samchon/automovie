import type { IAutoMovieSolidMesh, IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISolidMeshMembershipLoop } from "./ISolidMeshMembershipLoop";
import { solidMeshMembership } from "./solidMeshMembership";

const PLANE: IAutoMovieSolidSurface = {
  name: "plane",
  orientation: 1,
  jet: (u: number, v: number): IAutoMovieSolidSurface.IJet => ({
    p: [u, v, 0], u: [1, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0],
  }),
};

const FACE: IAutoMovieSolidMesh.IFace = {
  surface: PLANE,
  stations: [0, 1.5, 3],
  phases: [0, 4],
  loops: [{ kind: "hole", vertices: [0, 1, 2, 3], chart: [[1, 1], [2, 1], [2, 2], [1, 2]] }],
};

interface IExplained {
  query: [number, number];
  source: boolean;
  residual: boolean;
  stationDomain: [number, number];
  phaseDomain: [number, number];
  period?: number;
  loops: ISolidMeshMembershipLoop[];
}

describe("solidMeshMembership", (): void => {
  test("explains the query, its source reading and the face domain", (): void => {
    const asked: [number, number][] = [];
    const text: string = solidMeshMembership(FACE, (u: number, v: number): boolean => {
      asked.push([u, v]);
      return u > v;
    }, 2.5, 0.5);
    const explained: IExplained = JSON.parse(text);
    assert.deepEqual(asked, [[2.5, 0.5]]);
    assert.deepEqual(explained.query, [2.5, 0.5]);
    assert.equal(explained.source, true);
    assert.equal(explained.residual, false);
    assert.deepEqual(explained.stationDomain, [0, 3]);
    assert.deepEqual(explained.phaseDomain, [0, 4]);
    assert.equal("period" in explained, false);
    assert.equal(explained.loops.length, 1);
    assert.deepEqual(explained.loops[0]!.centre, [1.5, 1.5]);
    assert.equal(explained.loops[0]!.kind, "hole");
  });

  test("a loop that refuses the point names its foot segment", (): void => {
    const inside: ISolidMeshMembershipLoop = (JSON.parse(solidMeshMembership(FACE, (): boolean => false, 1.5, 1.2)) as IExplained).loops[0]!;
    const outside: ISolidMeshMembershipLoop = (JSON.parse(solidMeshMembership(FACE, (): boolean => false, 2.5, 2.5)) as IExplained).loops[0]!;
    assert.notEqual(inside.kept, outside.kept);
    for (const loop of [inside, outside])
      if (loop.kept) {
        assert.equal(loop.foot, null);
        assert.deepEqual(loop.edge, []);
      } else {
        assert.ok(loop.foot !== null);
        const chart: [number, number][] = FACE.loops[0]!.chart;
        assert.deepEqual(loop.edge, [chart[loop.foot.segment]!, chart[(loop.foot.segment + 1) % chart.length]!]);
      }
    // The refused point (1.5, 1.2) inside the hole is nearest the bottom edge.
    const refused: ISolidMeshMembershipLoop = inside.kept ? outside : inside;
    if (refused === inside) assert.deepEqual(refused.edge, [[1, 1], [2, 1]]);
  });
});
