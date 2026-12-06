import type { IAutoMovieAffordanceTravelRange } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IArticulationInputLink } from "./IArticulationInputLink";
import { prepareArticulationInputPath } from "./prepareArticulationInputPath";

const range = (minimum: number | null, maximum: number | null): IAutoMovieAffordanceTravelRange.IResult =>
  ({ minimum, maximum }) as IAutoMovieAffordanceTravelRange.IResult;

const free: IArticulationInputLink = { id: "door", range: range(0, 90), leader: undefined, inverse: undefined };

describe("prepareArticulationInputPath", (): void => {
  test("a free degree takes the requested travel inside its range", (): void => {
    const read = prepareArticulationInputPath([free], "door");
    assert.deepEqual(read(45), { success: true, id: "door", travel: 45 });
    assert.deepEqual(read(91), { success: false, kind: "range", id: "door", travel: 91 });
  });

  test("an open bound admits any travel on its side", (): void => {
    const open: IArticulationInputLink = { ...free, range: range(null, null) };
    assert.deepEqual(prepareArticulationInputPath([open], "door")(-1e9), { success: true, id: "door", travel: -1e9 });
  });

  test("a reversible follower inverts to its leader's travel", (): void => {
    const handle: IArticulationInputLink = { id: "handle", range: range(0, 1), leader: "door", inverse: (travel) => travel * 90 };
    const read = prepareArticulationInputPath([handle, free], "handle");
    assert.deepEqual(read(0.5), { success: true, id: "door", travel: 45 });
    assert.deepEqual(read(1), { success: true, id: "door", travel: 90 });
  });

  test("a follower without an inverse, or whose inverse fails, is refused", (): void => {
    const oneWay: IArticulationInputLink = { id: "handle", range: range(0, 1), leader: "door", inverse: undefined };
    assert.deepEqual(prepareArticulationInputPath([oneWay, free], "handle")(0.5), { success: false, kind: "follower", id: "handle", travel: 0.5, leader: "door" });
    const singular: IArticulationInputLink = { ...oneWay, inverse: () => null };
    assert.deepEqual(prepareArticulationInputPath([singular, free], "handle")(0.5), { success: false, kind: "inverse", id: "handle", travel: 0.5, leader: "door" });
  });

  test("an inverted travel outside the leader's range names the leader", (): void => {
    const handle: IArticulationInputLink = { id: "handle", range: range(0, 1), leader: "door", inverse: (travel) => travel * 180 };
    assert.deepEqual(prepareArticulationInputPath([handle, free], "handle")(1), { success: false, kind: "range", id: "door", travel: 180 });
  });

  test("a path that ends on a follower is only a reference", (): void => {
    const handle: IArticulationInputLink = { id: "handle", range: range(0, 1), leader: "door", inverse: (travel) => travel };
    assert.deepEqual(prepareArticulationInputPath([handle], "handle")(0.5), { success: false, kind: "reference", id: "handle", travel: 0.5 });
  });
});
