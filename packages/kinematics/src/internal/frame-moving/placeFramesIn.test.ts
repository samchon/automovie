import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { wishFrame } from "../test/wishFrame";
import { placeFramesIn } from "./placeFramesIn";

test("a moving body carries no mass from a fixed support on either side of a relation", (): void => {
  const rig = createBlockRig({
    id: "block", half: { x: 1, y: 1, z: 1 }, mass: 2, sites: [],
  });
  const support = offsetFrom(onBody("support"), { x: 2, y: 0, z: 0 });
  const load = onBody("load");
  for (const [a, b] of [[support, load], [load, support]] as const) {
    const { staging, pose, numbers } = stateBodies({
      bodies: [
        { id: "support", rig, fixed: true },
        { id: "load", rig, place: { ...TRIAL_ORIGIN, position: { x: 2, y: 0, z: 0 } } },
      ],
      statements: [
        meetAt("touch", spanOf(atMoment("start"), atMoment("last")), a, b),
        wishFrame({ id: "centre", of: { type: "mass", bodies: ["load"] }, hold: { x: 2 } }),
      ],
    });
    const [centre] = acceptStaged(placeFramesIn({
      passes: bindPasses(), staging, pose, relations: [numbers.get("touch")!],
      frames: [staging.statements[numbers.get("centre")!]!.frames[1]!],
    }));
    near(centre!.at.position.x, 2, 1e-12, "centre of the load");
  }
});
