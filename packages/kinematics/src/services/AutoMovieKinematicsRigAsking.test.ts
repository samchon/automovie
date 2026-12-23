import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRelation,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsRigAsking } from "./AutoMovieKinematicsRigAsking";

describe("What parts of a rig keep to each other", (): void => {
  const read = (declared: IAutoMovieStaging, body: string): IAutoMovieResolvedRig => {
    const found = acceptStaged(readStaged(declared)).bodies.find((one) => one.id === body);
    assert.ok(found);
    return found.rig;
  };
  const crane = (): IAutoMovieResolvedRig => read(EXCAVATOR_DIGS_STAGING, "excavator");
  const apart = (a: string, b: string, gap: number): IAutoMovieRigRelation => ({ type: "apart", id: `${a}-${b}`, a: [a], b: [b], gap, tolerance: 0.001 });

  test("parts between which nothing turns are answered with one pose", (): void => {
    const [answer] = acceptStaged(AutoMovieKinematicsRigAsking.ask({ rig: crane(), relations: [apart("base", "base", -10)], most: 1 }));
    assert.equal(answer?.outcome.type, "met");
  });

  test("a proven range is no wider than the one in which it holds", (): void => {
    const rig: IAutoMovieResolvedRig = crane();
    const joint: number = rig.coordinates.findIndex((one) => one.of === "bucket");
    const [answer] = acceptStaged(AutoMovieKinematicsRigAsking.ask({ rig, relations: [apart("boom", "bucket", 0.2)], most: 100000 }));
    assert.ok(answer);
    if (answer.proven === null) {
      assert.ok(answer.worst && answer.worst.distance < 0.2);
      return;
    }
    // What was proven holds when it is asked again alone.
    assert.equal(answer.proven.coordinate, joint);
    const [again] = acceptStaged(AutoMovieKinematicsRigAsking.ask({ rig, relations: [apart("boom", "bucket", 0.2)], within: [answer.proven], most: 100000 }));
    assert.equal(again?.outcome.type, "met");
  });

  test("too few poses give no answer that sounds like one", (): void => {
    const rig: IAutoMovieResolvedRig = read(HORSE_TROTS_STAGING, "horse");
    const [first, second] = rig.ends;
    assert.ok(first && second);
    const [a, b] = [first, second].map((end) => rig.links[rig.sites[end.site]?.link ?? 0]?.id ?? "");
    const [answer] = acceptStaged(AutoMovieKinematicsRigAsking.ask({ rig, relations: [apart(a ?? "", b ?? "", 0.01)], most: 2 }));
    assert.notEqual(answer?.outcome.type, "met");
  });
});
