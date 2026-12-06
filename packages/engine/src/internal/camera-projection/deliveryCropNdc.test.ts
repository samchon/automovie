import type { IAutoMovieDeliveryCropNdc } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { deliveryCropNdc } from "./deliveryCropNdc";

describe("deliveryCropNdc", (): void => {
  test("maps the whole gate and a top-left crop to device coordinates", (): void => {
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
        deliveryCropNdc(undefined),
        deliveryCropNdc({ left: 0.25, top: 0.125, right: 0.75, bottom: 0.875 }),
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
    );
  });

  test("refuses an unordered crop", (): void => {
    assert.throws(
      (): IAutoMovieDeliveryCropNdc =>
        deliveryCropNdc({ left: 0.75, top: 0, right: 0.25, bottom: 1 }),
      RangeError,
    );
  });
});
