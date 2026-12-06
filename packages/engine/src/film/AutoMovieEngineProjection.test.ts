import type { IAutoMovieDeliveryCropNdc } from "@automovie/interface";

import {
  throwsError,
} from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineProjection } from "../index";

test("maps a top-left delivery crop to normalized device coordinates", (): void => {
  const whole: IAutoMovieDeliveryCropNdc = {
    left: -1,
    right: 1,
    top: 1,
    bottom: -1,
    width: 1,
    height: 1,
    whole: true,
  };
  assert.deepEqual(
    [
      AutoMovieEngineProjection.deliveryCropNdc(undefined),
      AutoMovieEngineProjection.deliveryCropNdc({
        left: 0.25,
        top: 0.125,
        right: 0.75,
        bottom: 0.875,
      }),
    ],
    [
      whole,
      {
        left: -0.5,
        right: 0.5,
        top: 0.75,
        bottom: -0.75,
        width: 0.5,
        height: 0.75,
        whole: false,
      },
    ],
    "each crop in device coordinates",
  );
  assert.equal(
    throwsError(
      () =>
        AutoMovieEngineProjection.deliveryCropNdc({
          left: 0.75,
          top: 0,
          right: 0.25,
          bottom: 1,
        }),
      "ordered",
    ),
    true,
    "an unordered crop is refused",
  );
});
