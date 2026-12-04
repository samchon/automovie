import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { assert } from "../../../../test/src/support/unit";

import { AutoMovieMotionHumanHand } from "./AutoMovieMotionHumanHand";
import { captureRefusal } from "../../../../test/src/features/internal/captureRefusal";
import { vclose } from "../../../../test/src/features/internal/vclose";

export function test_motions_authoring_hand_facing(): void {
  for (const side of ["left", "right"] as const) {
    const fingers: IAutoMovieVector3 = {
      x: side === "left" ? 1 : -1,
      y: 0,
      z: 0,
    };
    const palm: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
    const down: IAutoMovieQuaternion = AutoMovieMotionHumanHand.facing({
      side,
      facing: { fingers: "forward", palm: "down" },
    });
    assert.ok(
      vclose(turn(down, fingers), { x: 0, y: 0, z: 1 }, EPSILON) &&
    vclose(turn(down, palm), { x: 0, y: -1, z: 0 }, EPSILON),
      `${side}: fingers forward, palm down`,
    );
    const out: IAutoMovieQuaternion = AutoMovieMotionHumanHand.facing({
      side,
      facing: { fingers: "out", palm: "forward" },
    });
    assert.ok(
      vclose(turn(out, fingers), fingers, EPSILON) &&
    vclose(turn(out, palm), { x: 0, y: 0, z: 1 }, EPSILON),
      `${side}: fingers out, palm forward`,
    );
    const rough: IAutoMovieMotionHumanHand.IFacing = {
      fingers: "forward",
      palm: { type: "between", between: ["forward", "down"], share: 0.75 },
    };
    assert.ok(
      vclose(turn(AutoMovieMotionHumanHand.facing({ side, facing: rough }), palm), { x: 0, y: -1, z: 0 }, EPSILON),
      `${side}: a palm named roughly across the fingers is squared against them`,
    );
    const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      (): unknown =>
        AutoMovieMotionHumanHand.facing({
          side,
          facing: { fingers: "up", palm: "down" },
        }),
    );
    assert.deepEqual(
      refused === null ? null : [refused.kind, refused.axis],
      ["parameter", "facing"],
      `${side}: fingers and palm along one line refuse on the facing`,
    );
  }
}

function turn(
  rotation: IAutoMovieQuaternion,
  v: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(rotation, v);
}

/* Rounding of a unit rotation, unitless. */
const EPSILON: number = 1e-9;
