import type { IAutoMovieResolvedBody, IAutoMovieRig, IAutoMovieStagingRelation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { acceptStaged } from "../test/acceptStaged";
import { partedLoad } from "../test/partedLoad";
import { playStated } from "../test/playStated";
import { atMoment } from "../test/trial/atMoment";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import type { IBearingGroup } from "./IBearingGroup";
import { bearingGroups } from "./bearingGroups";

test("support groups keep a carried rigid body with its bearer when a light channel is added", (): void => {
  const rigs: readonly IAutoMovieResolvedBody[] = partedLoad().staging.bodies;
  const rigid: IAutoMovieRig = rigs[0]!.rig.rig;
  const arm: IAutoMovieRig = rigs[1]!.rig.rig;
  const light: IAutoMovieRig = {
    ...rigid, channels: [{ id: "glow", unit: "1", range: null, rest: 0 }],
  };
  function groups(payload: IAutoMovieRig, fixed: boolean, by: string = "base"): readonly number[][] {
    const carrier: IAutoMovieStagingRelation = {
      type: "relation", id: "carry", meet: "frames", lead: 1, during: spanOf(atMoment("start")),
      a: onBody("bearer", by), b: onBody("lamp", "base"),
    };
    const input: playStated.IPlayed = playStated({
      end: 1, statements: [carrier], bodies: [
        { id: "bearer", rig: arm, fixed },
        { id: "lamp", rig: payload, by: { body: "bearer", relation: "carry" } },
      ],
    });
    return bearingGroups(input.staging, acceptStaged(AutoMovieKinematicsHolderReading.read(input))).map(
      (group: IBearingGroup): number[] => [...group.bodies],
    );
  }
  assert.deepEqual(groups(rigid, false), [[0, 1]]);
  assert.deepEqual(groups(arm, false), [[0, 1], [1]]);
  assert.deepEqual(groups(light, true), [[1]]);
  assert.deepEqual(groups(light, false), groups(rigid, false));
  // What a joint of a standing machine moves is carried by it, as by a body that is free. Its foot only stands under it.
  for (const payload of [rigid, light]) {
    assert.deepEqual(groups(payload, true, "link-2"), []);
    assert.deepEqual(groups(payload, false, "link-2"), [[0, 1]]);
  }
  assert.deepEqual(groups(rigid, true), [[1]]);
  assert.deepEqual(groups(arm, true, "link-2"), [[1]]);
});
