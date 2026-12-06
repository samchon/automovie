import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { EQUINE_SWIM_STROKE_EVENTS } from "./EQUINE_SWIM_STROKE_EVENTS";
import { prepareEquineSwimStroke } from "./prepareEquineSwimStroke";

describe("prepareEquineSwimStroke", (): void => {
  for (const end of ["fore", "hind"] as const) {
    const stroke = prepareEquineSwimStroke(end);
    const events = EQUINE_SWIM_STROKE_EVENTS[end];

    test(`reaches each ${end} joint's measured extremes at its events`, (): void => {
      for (const key of ["swing", "upper", "middle", "lower"] as const) {
        const joint = events[key];
        assert.ok(nclose(stroke(joint.extended)[key], joint.extension, 1e-9), `${key} extension`);
        assert.ok(nclose(stroke(joint.flexed)[key], joint.flexion, 1e-9), `${key} flexion`);
      }
    });

    test(`repeats the ${end} stroke every cycle and stays within each joint's range`, (): void => {
      for (let k = 0; k <= 40; k++) {
        const phase = k / 40;
        const now = stroke(phase);
        const later = stroke(phase + 2);
        for (const key of ["swing", "upper", "middle", "lower"] as const) {
          assert.ok(nclose(now[key], later[key], 1e-9));
          const joint = events[key];
          const low = Math.min(joint.flexion, joint.extension);
          const high = Math.max(joint.flexion, joint.extension);
          assert.ok(now[key] >= low - 1e-9 && now[key] <= high + 1e-9, `${key} at ${phase}`);
        }
      }
    });
  }
});
