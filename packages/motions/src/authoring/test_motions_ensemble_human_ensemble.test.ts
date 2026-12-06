import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEnsemble,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanGroup,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Check ensemble identities, placements and stable seeded attributes.
 *
 * Scenarios:
 *
 * 1. Generate `cast.0`, `cast.1` and `cast.2` at x = 10, 11 and 12 m. The first
 *    member keeps its place and seeded morale in a one-member cast.
 * 2. Generate `other.0` at x = 30 m. Refuse an empty cast on `cast.count`.
 * 3. Keep indexed places and role picks equivalent across shorthand and tagged
 *    inputs. Read each rule placement once. Refuse a formation and places together.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases specify ensemble names, placement spacing and empty input.
 * @evidence contracts/development/testing.md#behavioral-verification The public group constructor receives a canonical body, authored places and a morale distribution. The repeat changes the count to check the first member's keyed draw.
 * @evidence contracts/development/testing.md#independent-expectations The identity pattern and callback's one-metre indexing determine the expected names and locations.
 */
export async function test_motions_ensemble_human_ensemble(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function build(
    id: string,
    count: number,
    origin: number,
  ): IAutoMovieMotionHumanEnsemble.IEnsemble {
    return AutoMovieMotionHumanGroup.create({
      id,
      count,
      seed: "members",
      bodies: [body],
      attributes: { morale: { mean: 0.5, spread: 0.1, shape: "uniform" } },
      places: (index: number): IAutoMovieMotionHumanEnsemble.IPlace => ({
        at: { x: origin + index, y: 0, z: 0 },
        yaw: 0,
      }),
    });
  }
  const many: IAutoMovieMotionHumanEnsemble.IEnsemble = build("cast", 3, 10);
  const one: IAutoMovieMotionHumanEnsemble.IEnsemble = build("cast", 1, 10);
  const other: IAutoMovieMotionHumanEnsemble.IEnsemble = build("other", 1, 30);
  TestValidator.equals(
    "member identities",
    [...many.members, ...other.members].map((member) => member.subject),
    ["cast.0", "cast.1", "cast.2", "other.0"],
  );
  TestValidator.predicate(
    "member places follow the indexed rules",
    many.members.every((member, index) =>
      nclose(member.place.at.x, 10 + index, 1e-12),
    ) &&
      nclose(other.members[0]!.place.at.x, 30, 1e-12),
  );
  const first: IAutoMovieMotionHumanEnsemble.IMember = many.members[0]!;
  const solo: IAutoMovieMotionHumanEnsemble.IMember = one.members[0]!;
  TestValidator.predicate(
    "the first member keeps its place and seeded morale when the count changes",
    vclose(first.place.at, solo.place.at, 1e-12) &&
      nclose(first.place.yaw, solo.place.yaw, 1e-12) &&
      first.attributes.morale !== undefined &&
      first.attributes.morale === solo.attributes.morale,
  );
  let axis: string | undefined;
  try {
    build("cast", 0, 0);
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) axis = error.axis;
  }
  TestValidator.equals("no members", axis, "cast.count");

  const values: readonly IAutoMovieMotionHumanEnsemble.IPlace[] = [
    { at: { x: 4, y: 0, z: 1 }, yaw: 10 },
    { at: { x: 8, y: 0, z: 2 }, yaw: 20 },
    { at: { x: 12, y: 0, z: 3 }, yaw: 30 },
  ];
  const input: IAutoMovieMotionHumanEnsemble.IInput = {
    id: "cast",
    seed: "members",
    count: 3,
    bodies: [body],
    places: values,
    roles: {
      lead: { count: 1, pick: [1] },
      rear: { count: 1, pick: "rear" },
    },
  };
  const shorthand: IAutoMovieMotionHumanEnsemble.IEnsemble =
    AutoMovieMotionHumanGroup.create(input);
  const tagged: IAutoMovieMotionHumanEnsemble.IEnsemble =
    AutoMovieMotionHumanGroup.create({
      ...input,
      places: { type: "list", values },
      roles: {
        lead: { count: 1, pick: { type: "indices", indices: [1] } },
        rear: { count: 1, pick: { type: "rank", rank: "rear" } },
      },
    });
  TestValidator.predicate(
    "tagged placement and role selection preserve the member order",
    tagged.members.every(
      (member: IAutoMovieMotionHumanEnsemble.IMember, index: number): boolean =>
        nclose(member.place.at.x, values[index]!.at.x, 1e-12) &&
        nclose(member.place.at.x, shorthand.members[index]!.place.at.x, 1e-12) &&
        member.role === shorthand.members[index]!.role,
    ),
  );
  TestValidator.equals(
    "indices and rear select the intended members",
    tagged.members.map(
      (member: IAutoMovieMotionHumanEnsemble.IMember): string | null =>
        member.role,
    ),
    [null, "lead", "rear"],
  );
  const reads: number[] = [];
  const ruled: IAutoMovieMotionHumanEnsemble.IEnsemble =
    AutoMovieMotionHumanGroup.create({
      ...input,
      places: {
        type: "rule",
        read: (index: number): IAutoMovieMotionHumanEnsemble.IPlace => {
          reads.push(index);
          return values[index]!;
        },
      },
    });
  TestValidator.equals("one placement rule read per member", reads, [0, 1, 2]);
  TestValidator.predicate(
    "the tagged rule places the same members",
    ruled.members.every(
      (member: IAutoMovieMotionHumanEnsemble.IMember, index: number): boolean =>
        nclose(member.place.at.x, values[index]!.at.x, 1e-12),
    ),
  );
  const conflict: IAutoMovieMotionHumanEnsemble.IInput = {
    ...input,
    formation: {
      blocks: [
        {
          count: 3,
          layout: {
            kind: "line",
            ranks: 1,
            files: 3,
            spacing: { lateral: 0.6, depth: 0.4 },
          },
        },
      ],
      frame: { kind: "fixed", at: { x: 0, y: 0, z: 0 }, heading: 0 },
    },
  };
  TestValidator.equals(
    "two placement authorities",
    refusal(conflict),
    "cast.places",
  );
}

function refusal(
  input: IAutoMovieMotionHumanEnsemble.IInput,
): string | undefined {
  try {
    AutoMovieMotionHumanGroup.create(input);
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error.axis;
    throw error;
  }
  return undefined;
}
