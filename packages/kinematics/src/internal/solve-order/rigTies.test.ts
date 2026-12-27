import type { IAutoMovieResolvedRig, IAutoMovieResolvedStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { findReads } from "../staging-reading/findReads";
import { numberUnknowns } from "../staging-reading/numberUnknowns";
import { EXCAVATOR_RIG } from "../test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { drawChain } from "../test/drawChain";
import { relateBodies } from "../test/relateBodies";
import { prepareChainTies } from "./prepareChainTies";
import { rigTies } from "./rigTies";

test("a sum ties the coordinate that multiplies a term to the one that it multiplies", (): void => {
  const hinges = drawChain("hinges", [{ length: 1 }, { length: 1 }]);
  for (const rig of [EXCAVATOR_RIG, FOUR_LEGGED_RIG, hinges]) {
    const { staging }: relateBodies.IRelated = relateBodies({ end: 1, bodies: [{ rig }], relations: [] });
    const body = staging.bodies[0]!;
    const [first, second] = body.rig.coordinates.flatMap(({ least, most }, number): readonly number[] => (least === most ? [] : [number]));
    const sum: IAutoMovieResolvedRig.ISum = {
      type: "sum",
      coordinates: Int32Array.of(first!),
      factors: Float64Array.of(1),
      times: Int32Array.of(second!),
      least: 0,
      most: 0,
    };
    const tied: IAutoMovieResolvedStaging = {
      ...staging,
      bodies: [{ ...body, rig: { ...body.rig, couplings: [sum] } }],
    };
    const roots: Int32Array = numberUnknowns(tied);
    assert.deepEqual(rigTies(tied, roots, 0)[0], {
      by: "coupling",
      reads: [first! + 1, second! + 1],
      unknowns: [first! + 1, second! + 1],
      moves: true,
    });
    if (rig !== hinges) continue;
    const chainTies = prepareChainTies();
    const reads = findReads(staging);
    const chain = new Set([first!]);
    const open = new Set([first!, second!]);
    const rigs = [body.rig];
    chainTies({ staging: tied, reads, rigs }, 0, open, chain);
    assert.deepEqual(chain, open);
    const rebound = { ...tied, bodies: [{ ...body, rig: { ...body.rig, couplings: [] } }] };
    const released = new Set([first!]);
    chainTies({ staging: rebound, reads, rigs }, 0, open, released);
    assert.deepEqual(released, new Set([first!]));
  }
});

test("a sum ties an attachment through only open ends and indexes unrelated bodies once", () => {
  const { staging } = relateBodies({
    end: 1, relations: [],
    bodies: ["first", "second"].map((id) => ({
      rig: drawChain(id, [{ length: 1 }, { length: 1 }, { length: 1 }]),
    })),
  });
  const observed: number[] = [];
  const ties = [[1, 2], [2, 3], [5, 6], [6, 7]].map((pair, index) => {
    const row = Int32Array.from(pair);
    return {
      by: "coupling" as const, reads: row, moves: false,
      get unknowns() {
        observed.push(index);
        return row;
      },
    };
  });
  const reads = { ...findReads(staging), ties };
  const expand = prepareChainTies();
  const take = (body: number, open: number[]) => {
    const chain = new Set([0]);
    expand({ staging, reads }, body, new Set(open), chain);
    return [...chain];
  };
  assert.deepEqual(take(0, [0, 1, 2]), [0, 1, 2]);
  assert.deepEqual(observed, [0, 1, 2, 3, 0, 1]);
  observed.length = 0;
  assert.deepEqual(take(1, [0, 2]), [0]);
  assert.deepEqual(observed, [2]);
  observed.length = 0;
  assert.deepEqual(take(1, [0, 1, 2]), [0, 1, 2]);
  assert.deepEqual(observed, [2, 3]);
  const chain = new Set([0]);
  expand({ staging, reads: { ...reads, ties: [] } }, 1, new Set([0, 1, 2]), chain);
  assert.deepEqual([...chain], [0]);
});

test("parts that stay apart or inside each other tie nothing, and a surface on another one does", (): void => {
  for (const rig of [EXCAVATOR_RIG, FOUR_LEGGED_RIG]) {
    const { staging }: relateBodies.IRelated = relateBodies({ end: 1, bodies: [{ rig }], relations: [] });
    const body = staging.bodies[0]!;
    const roots: Int32Array = numberUnknowns(staging);
    const [near, far] = [body.rig.links[0]!.id, body.rig.links.at(-1)!.id];
    const read = (
      relations: NonNullable<IAutoMovieResolvedRig["rig"]["relations"]>,
      sites: IAutoMovieResolvedRig["sites"] = body.rig.sites,
    ) => rigTies(
      { ...staging, bodies: [{ ...body, rig: { ...body.rig, sites, rig: { ...body.rig.rig, relations } } }] },
      roots,
      0,
    );
    const plain = read([]);
    assert.deepEqual(read([
      { type: "apart", id: "clear", a: [near], b: [far], gap: 0, tolerance: 0.001 },
      { type: "inside", id: "room", group: [far], volume: [near], gap: 0, tolerance: 0.001 },
    ]), plain);

    const site = body.rig.sites[0]!;
    const covered = read(
      [{ type: "covered", id: "lies", of: "upper", on: "lower", tolerance: 0.001 }],
      [{ ...site, id: "lower", link: 0 }, { ...site, id: "upper", link: body.rig.links.length - 1 }],
    );
    assert.equal(covered.length, plain.length + 1);
    assert.equal(covered.at(-1)!.by, "surface");
    assert.equal(covered.at(-1)!.moves, false);
  }
});
