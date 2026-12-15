import { test } from "vitest";
import type {
  IAutoMovieHumanCanonicalBody,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanFixture } from "../../internal/test/engine/fixtures/IHumanFixture";
import { humanFixture } from "../../internal/test/human/fixtures/humanFixture";
import type { IMotionCaptureCase } from "./IMotionCaptureCase";
import type { IMotionCaptureProps } from "./IMotionCaptureProps";
import { planMotionCaptureProps } from "./planMotionCaptureProps";
import { assertDeepClose } from "../../internal/test/motions/assertDeepClose";

/**
 * Plan a case's playback props: its drawn instants, then the 32 Hz grid up to
 * the last, with its ghost styling kept.
 */
test("plans the drawn instants, the 32 Hz grid and the ghost", async () => {
  const fixture: IHumanFixture = await humanFixture("m-average");
  const body: IAutoMovieHumanCanonicalBody.IBody = {
    skeleton: fixture.skeleton,
    profile: fixture.profile,
    anthropometry: fixture.anthropometry,
    joints: [],
  };
  const pose = (): IAutoMoviePose => ({
    skeleton: fixture.skeleton.id,
    root: null,
    joints: [],
  });
  const capture: IMotionCaptureCase = {
    name: "probe",
    times: [
      { time: 0.1, label: "a" },
      { time: 0.05, label: "b" },
    ],
    performers: [{ id: "a", body, pose }],
    ghosts: [{ id: "g", body, pose, opacity: 0.4, color: 0xff0000 }],
  };
  const props: IMotionCaptureProps = planMotionCaptureProps(capture, {
    width: 720,
    height: 720,
  });
  assertDeepClose(props.times, [0.1, 0.05, 0, 1 / 32, 2 / 32, 3 / 32]);
  assertDeepClose(props.end, 4 / 32);
  assertDeepClose(props.ghosts[0]!.opacity, 0.4);
});
