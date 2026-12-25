import type {
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBarLink } from "../test/trial/createBarLink";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { bearingWeights } from "./bearingWeights";

function blockRig(id: string, mass: number): IAutoMovieRig {
  const link = createBarLink({
    id: "body",
    from: { x: 0, y: 0, z: 0 },
    to: { x: 0, y: 0.4, z: 0 },
    radius: 0.1,
    material: "mat",
    mass,
    centre: 0.5,
    gyration: 0.2,
  });
  return {
    type: "rig",
    id,
    materials: [{ id: "mat", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [link],
    sites: [
      { id: "base", material: "mat", on: { type: "link", id: "body", frame: TRIAL_ORIGIN }, surface: { type: "point" } },
      { id: "top", material: "mat", on: { type: "link", id: "body", frame: { position: { x: 0, y: 0.4, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, surface: { type: "point" } },
      { id: "side", material: "mat", on: { type: "link", id: "body", frame: { position: { x: 0.1, y: 0.2, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, surface: { type: "point" } },
    ],
  };
}

describe("bearingWeights", (): void => {
  test("equal-step touching peers and stacked bodies terminate without recursing into peers or bearers", (): void => {
    const { x: gx, y: gy, z: gz } = TRIAL_SETTING.gravity;
    const g: number = Math.sqrt(gx * gx + gy * gy + gz * gz);
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "peers-and-stack",
      end: atMoment("end"),
      bodies: [
        placeGround(),
        placeBody("a", blockRig("a", 10)),
        placeBody("b", blockRig("b", 20)),
        placeBody("c", blockRig("c", 5)),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        // Both `a` and `b` stand on fixed `ground` (step 1) and also touch each other as peers.
        meetAt("a-ground", spanOf(atMoment("begin")), onBody("ground", "floor"), onBody("a", "base")),
        meetAt("b-ground", spanOf(atMoment("begin")), onBody("ground", "floor"), onBody("b", "base")),
        meetAt("a-b-peer", spanOf(atMoment("begin")), onBody("a", "side"), onBody("b", "side")),
        // `c` stands on `a` (step 2 -> step 1), adding its weight to `a-ground`.
        meetAt("c-on-a", spanOf(atMoment("begin")), onBody("a", "top"), onBody("c", "base")),
      ],
    };
    const resolved = acceptStaged(readStaged(staging));
    const relationIndices: readonly number[] = resolved.statements.flatMap(({ statement }, index) =>
      statement.type === "relation" ? [index] : [],
    );
    const weights = bearingWeights(resolved, relationIndices);
    const weightOf = (id: string): number | undefined => {
      const idx: number = resolved.statements.findIndex(({ address }) => address.path[0] === id);
      return weights.find(({ relation }) => relation === idx)?.weight ?? undefined;
    };
    // Equal-step peer contact carries no weight.
    assert.equal(weightOf("a-b-peer"), undefined);
    // `c` rests on `a` (5g), `a` carries itself + `c` (15g) onto `ground`, `b` carries itself (20g).
    near(weightOf("c-on-a")!, 5 * g, 1e-9, "c on a");
    near(weightOf("a-ground")!, 15 * g, 1e-9, "a + c on ground");
    near(weightOf("b-ground")!, 20 * g, 1e-9, "b on ground");
  });
});
