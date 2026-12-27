import type { IAutoMovieResolvedRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { TWO_LEGGED_RIG } from "../test/TWO_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { weighLinks } from "../tree-sweep/weighLinks";
import { restedCoordinates } from "./restedCoordinates";

test("what hangs behind a joint is weighed once for all of its coordinates", (): void => {
  const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: TWO_LEGGED_RIG }));
  const { masses } = weighLinks(rig);
  let reads: number = 0;
  restedCoordinates(rig, masses.map((one) => ({ ...one, get centre() {
    ++reads;
    return one.centre;
  } })), 1e-3);
  const heavyBehind = (link: number): number =>
    masses.slice(link, rig.links[link]!.last + 1).filter(({ mass }) => mass > 0).length;
  const moved: ReadonlySet<number> = new Set(
    rig.coordinates.filter(({ least, most, link }) => link >= 0 && least < most).map(({ link }) => link),
  );
  // The hips and shoulders of the person have three coordinates each.
  assert.ok(rig.coordinates.length > moved.size);
  assert.equal(reads, [...moved].reduce((sum, link) => sum + heavyBehind(link), 0));
});
