import type { IAutoMovieShotContractSubjectReader, IAutoMovieShotPredicate, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareMeasure } from "./prepareMeasure";

const reader = {
  prepareSpatial: (subject: string) => (t: number): IAutoMovieVector3 => ({ x: t, y: subject.length, z: -t }),
  prepareSpatialPair: () => (t: number): [IAutoMovieVector3, IAutoMovieVector3] => [
    { x: 0, y: 0, z: 0 },
    { x: 3 * t, y: 4 * t, z: 0 },
  ],
  prepareJointAngle: (actor: string, bone: string, axis: string) => (t: number): number => t + actor.length + bone.length + axis.length,
} as unknown as IAutoMovieShotContractSubjectReader;

describe("prepareMeasure", (): void => {
  test("a position predicate reads its axis", (): void => {
    const measure = prepareMeasure(reader, { kind: "position", subject: "ab", axis: "y" } as unknown as IAutoMovieShotPredicate);
    assert.equal(measure(5), 2);
    assert.equal(prepareMeasure(reader, { kind: "position", subject: "ab", axis: "z" } as unknown as IAutoMovieShotPredicate)(5), -5);
  });

  test("a distance predicate is the Euclidean distance of the pair", (): void => {
    const measure = prepareMeasure(reader, { kind: "distance", from: "a", to: "b" } as unknown as IAutoMovieShotPredicate);
    assert.equal(measure(2), 10);
  });

  test("a joint predicate reads the prepared joint angle", (): void => {
    const measure = prepareMeasure(reader, { kind: "joint", actor: "ada", bone: "head", axis: "twist" } as unknown as IAutoMovieShotPredicate);
    assert.equal(measure(1), 1 + 3 + 4 + 5);
  });
});
