import type { IAutoMovieMotionHumanLook, IAutoMovieMotionHumanPhases, IAutoMovieMotionInfluence } from "@automovie/interface";

import { motionHumanBody } from "../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { quietLook } from "./quietLook";

type Instant = "opens" | "decisive";

describe("quietLook", () => {
  const context = motionActionContext(motionHumanBody("m-average"), {}, {});
  const instants: Record<Instant, number> = { opens: 2, decisive: 3 };
  const phases = { end: 4, time: (instant: Instant): number => instants[instant] } as unknown as IAutoMovieMotionHumanPhases<Instant>;
  const window: IAutoMovieMotionInfluence = { start: 1.9, end: 2.5, rise: 0.2, fall: 0.3, peak: 1 };
  const look = (quiet?: IAutoMovieMotionHumanLook.IQuietEye<Instant>): IAutoMovieMotionHumanLook.IAt<Instant> =>
    ({ phases, ...(quiet === undefined ? {} : { quiet }) }) as unknown as IAutoMovieMotionHumanLook.IAt<Instant>;

  test("keeps the window as given and reads nothing without a quiet eye", () => {
    assert.deepEqual(quietLook(context, look(), window, 0.1), { window, variations: [] });
  });

  test("opens the eyes' turn the quiet-eye lead before the movement and holds past the decisive instant's fall", () => {
    const lead = AutoMovieMotionHumanVariation.anticipation(context, {});
    const eyes: number = 0.1;
    const quieted = quietLook(context, look({ opens: "opens", decisive: "decisive" }), window, eyes);
    assert.equal(quieted.window.start, Math.max(0, Math.min(window.start, instants.opens - lead.gaze - eyes)));
    assert.equal(quieted.window.end, Math.min(phases.end, Math.max(window.end, instants.decisive + window.fall)));
    assert.equal(quieted.window.rise, window.rise);
    assert.deepEqual(quieted.variations, lead.uses.slice(1, 2));
  });

  test("never opens before the act nor closes past its end", () => {
    const quieted = quietLook(context, look({ opens: "opens", decisive: "decisive" }), { ...window, end: 10 }, 5);
    assert.equal(quieted.window.start, 0);
    assert.equal(quieted.window.end, phases.end);
  });
});
