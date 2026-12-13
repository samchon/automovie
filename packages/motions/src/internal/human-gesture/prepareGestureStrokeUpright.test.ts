import { nclose } from "@automovie/config";
import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { palmExtent } from "../ball-sport/plan-ball-sport/palmExtent";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareGestureStrokeUpright } from "./prepareGestureStrokeUpright";
import type { IGestureStrokeInput } from "./IGestureStrokeInput";

test("self-touch binds the face landmark once and follows the live posture", async (): Promise<void> => {
  const rig: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const base: IAutoMovieMotionHumanPosture = motionActionContext(rig, {}).entry.posture;
  let reads: number = 0;
  const body: IAutoMovieMotionHumanBody = {
    ...rig,
    surfaces: {
      ...rig.surfaces,
      regions: {
        ...rig.surfaces.regions,
        get forehead(): IAutoMovieHumanoidSurfaces.IFrame {
          ++reads;
          return rig.surfaces.regions.forehead;
        },
      },
    },
  };
  const read: ReturnType<typeof prepareGestureStrokeUpright> =
    prepareGestureStrokeUpright("touchFace", body, "right", 1);
  const input: IGestureStrokeInput = { body, base, side: "right", extent: 1 };
  const initial: number = read(0, input).point.x;
  for (const u of [1, 0.25, 0, 0.5, 0.25]) {
    const moved: IAutoMovieMotionHumanPosture = {
      ...base, root: { ...base.root, x: base.root.x + u },
    };
    assert.ok(nclose(read(u, { ...input, base: moved }).point.x, initial + u, 1e-12));
  }
  assert.equal(reads, 1);
});

test("opposing palms meet without driving the hand solids through each other", async () => {
  for (const name of ["f-small", "m-average", "m-large"] as const) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
    const base = motionActionContext(body, {}).entry.posture;
    const reach: number = palmExtent(body, "left") + palmExtent(body, "right");
    for (const kind of ["clap", "rubHands", "palmsTogether"] as const) {
      const hands = (["left", "right"] as const).map((side) => {
        const read = prepareGestureStrokeUpright(kind, body, side, 1);
        return (u: number): number =>
          read(u, { body, base, side, extent: 1 }).point.x;
      });
      const gap = (u: number): number => hands[0]!(u) - hands[1]!(u);
      const meeting: number = gap(0.5);
      assert.ok(meeting <= 2 * AutoMovieEngineFilmTolerance.SITE, name + " " + kind);
      assert.ok(reach - meeting <= AutoMovieEngineFilmTolerance.SELF, name + " " + kind);
      if (kind === "clap") assert.ok(gap(0) > reach);
      // A slide moves along the fingers and leaves the separation unchanged
      // to roundoff in the two world-space projections, in metres.
      else assert.ok(nclose(gap(0.25), meeting, 1e-12));
    }
  }
});
