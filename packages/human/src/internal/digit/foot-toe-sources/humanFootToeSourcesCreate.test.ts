import assert from "node:assert/strict";

import {
  AutoMovieCoreConstruction,
  AutoMovieCoreSolidVector,
} from "@automovie/core";
import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanBodyLane,
  IAutoMovieHumanLimbSources,
  IAutoMovieViewPart,
} from "@automovie/interface";
import { test } from "vitest";

import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { humanBodyTreeJoin } from "../../body-anatomy/body-tree/humanBodyTreeJoin";
import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";

test.each([
  ["m-average", M_AVERAGE],
  ["f-average", F_AVERAGE],
])("%s toe roots merge into both forefeet", (_, person): void => {
  const limbs: IAutoMovieHumanLimbSources.IOutput =
    humanBodyLawPrepareSources(person.params).limbSources();
  for (const side of ["left", "right"] as const) {
    const leg: ReturnType<typeof limbs.leg> = limbs.leg(side);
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
          AutoMovieCoreSolidVector.distance(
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
      );
    }
    const result: IAutoMovieConstructionRealization.IWithoutSkin =
      AutoMovieCoreConstruction.realize(
        { name: foot.name, root },
        { sources, skin: false, chord: 0.004 },
      );
    assert.deepEqual(result.diagnostics, []);
    assert.equal(result.joins.length, 5);
  }
});
