import type { IAutoMovieResolvedStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPasses } from "../leg-solving/IPasses";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { bindStarts } from "./bindStarts";
import { placeStarts } from "./placeStarts";

test("where the bodies of a staging begin is found once for all who ask, and anew for another staging", (): void => {
  const { staging, passes } = timeStaging({
    ...TRIAL_SETTING, id: "arms", end: atMoment("end"),
    bodies: [
      placeBody("arm", createReachRig("arm", ["y"], 1, 0), {}, true),
      placeBody("other", createReachRig("other", ["y"], 1, 0), { in: onBody("arm", "tip") }),
    ],
    statements: [momentAt("start", 0), momentAt("end", 1)],
  });
  let sweeps: number = 0;
  const bare: Pick<IPasses, "sweepTree" | "placeFrames"> = {
    placeFrames: passes.placeFrames,
    sweepTree: (props) => { ++sweeps; return passes.sweepTree(props); },
  };
  const bound: Pick<IPasses, "sweepTree" | "placeFrames" | "startsOf"> = { ...bare, ...bindStarts(bare) };
  const first = placeStarts({ passes: bound, staging });
  const once: number = sweeps;
  assert.ok(once > 0, "a start on another body needs its links");
  assert.equal(placeStarts({ passes: bound, staging }), first);
  assert.equal(sweeps, once);
  assert.deepEqual(first, placeStarts({ passes: bare, staging }));

  const moved: IAutoMovieResolvedStaging = {
    ...staging,
    bodies: staging.bodies.map((body, index) => index === 0
      ? { ...body, start: { ...body.start!, place: { ...TRIAL_ORIGIN, position: { x: 3, y: 0, z: 0 } } } }
      : body),
  };
  const [was, is] = [first, placeStarts({ passes: bound, staging: moved })].map((one) => acceptStaged(one).bodies);
  for (const index of [0, 1])
    assert.ok(Math.abs(is![index]!.root.position.x - was![index]!.root.position.x - 3) < 1e-12, `body ${index}`);
});
