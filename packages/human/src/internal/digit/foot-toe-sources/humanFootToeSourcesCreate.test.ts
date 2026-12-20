import {
  AutoMovieGeometryConstruction,
  AutoMovieGeometryMeshCrossingQuery,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanBodyLane,
  IAutoMovieHumanLimbSources,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyTreeJoin } from "../../body-anatomy/body-tree/humanBodyTreeJoin";
import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { humanFootBreadthMeasure } from "../../foot/foot-breadth/humanFootBreadthMeasure";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";

test("the five original toe surfaces clear one another at the measured foot breadth", (): void => {
  for (const person of [F_AVERAGE, M_AVERAGE]) {
    const limbs = AutoMovieHumanBodyLaw.prepareSources(person.params).limbSources();
    for (const side of ["left", "right"] as const) {
      const leg = limbs.leg(side);
      const foot = leg.foot();
      const toes = leg.toes();
      assert.equal(toes.length, 5);
      assert.ok(foot.metatarsal);
      const support = humanFootBreadthMeasure(
        foot, toes.map(({ toe }) => toe), leg.definition(),
      );
      assert.ok(support.success);
      assert.ok(Math.abs(support.value.breadth - foot.metatarsal.breadth) < 1e-9);

      // Check the entire shaft and rounded tip independently of web joins.
      // The projected centre distances and endpoint widths alone miss the
      // overlap between intermediate sections on converging rays.
      const previous: AutoMovieGeometryMeshCrossingQuery[] = [];
      for (const { definition } of toes) {
        const part = definition.part;
        assert.ok(part);
        const result = AutoMovieGeometryConstruction.realize({
          name: part.name,
          root: { type: "source", name: part.name, source: part.name },
        }, { chord: 0.004, skin: true, sources: new Map([[part.name, part]]) });
        assert.deepEqual(result.diagnostics, []);
        const { positions, indices } = result.mesh;
        assert.ok(indices.length > 0);
        const geometry = { positions, indices, normals: null, uvs: null, skin: null };
        for (const other of previous)
          assert.ok(!other.crosses(geometry), part.name);
        previous.push(AutoMovieGeometryMeshCrossingQuery.prepare(geometry));
      }
    }
  }
});

const edited: typeof F_AVERAGE = structuredClone(F_AVERAGE);
edited.params.extremities = {
  feet: {
    left: { footLength: 233, footBreadth: 90, ankleHeight: 59 },
    right: { footLength: 251, footBreadth: 97, ankleHeight: 68 },
  },
};

test.each([
  ["edited", edited],
  ["m-average", M_AVERAGE],
  ["f-average", F_AVERAGE],
])("%s toe roots merge into both forefeet", (_, person): void => {
  const limbs: IAutoMovieHumanLimbSources.IOutput =
    AutoMovieHumanBodyLaw.prepareSources(person.params).limbSources();
  for (const side of ["left", "right"] as const) {
    const leg: ReturnType<typeof limbs.leg> = limbs.leg(side);
    const source = leg.foot();
    const first = source.metatarsal!.span[1] / source.length;
    assert.equal(source.sites.at(-1)!.site, "ball");
    const web = (source.poles[1] - first) / (1 - first);
    assert.ok(Math.abs(web - HUMAN_FOOT_PRIOR_PRIOR.toes[0]!.joints[0]! / 2) < 1e-12);
    const foot: IAutoMovieViewPart | null = leg.definition().part;
    assert.ok(foot);
    const sources: Map<string, IAutoMovieViewPart> = new Map([[foot.name, foot]]);
    let root: IAutoMovieConstructionNode = {
      type: "source",
      name: foot.name,
      source: foot.name,
    };
    const toes: readonly IAutoMovieHumanBodyLane.IToe[] = leg.toes();
    for (const branch of toes) {
      const part: IAutoMovieViewPart | null = branch.definition.part;
      assert.ok(part);
      sources.set(part.name, part);
      const { search, radius }: IAutoMovieHumanBodyLane.IFold = branch.fold;
      const cap: number = branch.fold.cap ?? Math.min(
        ...toes.filter((other) => other !== branch).map((other) =>
          AutoMovieGeometrySolidVector.distance(
            branch.toe.centres[0]!,
            other.toe.centres[0]!,
          ) / 2,
        ),
      );
      root = humanBodyTreeJoin(
        root,
        {
          part: { type: "source", name: part.name, source: part.name },
          partFace: part.name,
          hostFace: foot.name,
          search: { phase: search.phi, from: search.from, to: search.to },
          radius,
          cap,
        },
        { count: 64, gap: 4, tolerance: 1e-6, grazing: Math.asin(0.01) },
        { type: "arc" },
      );
    }
    const result: IAutoMovieConstructionRealization.IRealization =
      AutoMovieGeometryConstruction.realize(
        { name: foot.name, root },
        { sources, skin: true, chord: 0.004 },
      );
    assert.deepEqual(result.diagnostics, []);
    assert.equal(result.joins.length, 5);
    const { positions, indices } = result.mesh;
    const query = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
      positions, indices, normals: null, uvs: null, skin: null,
    });
    assert.equal(query(positions).crossings.length, 0);
  }
});
