import type { IAutoMovieResolvedRig, IAutoMovieResolvedStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { numberUnknowns } from "../staging-reading/numberUnknowns";
import { EXCAVATOR_RIG } from "../test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { relateBodies } from "../test/relateBodies";
import { rigTies } from "./rigTies";

test("a sum ties the coordinate that multiplies a term to the one that it multiplies", (): void => {
  for (const rig of [EXCAVATOR_RIG, FOUR_LEGGED_RIG]) {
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
  }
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
