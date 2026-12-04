import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  captureRefusal,
} from "../../../../test/src/features/internal/captureRefusal";
import { nclose } from "../../../../test/src/features/internal/nclose";

test(
  "measures slider travel from the staged frame and refuses invalid affordances",
  () => {
    const frame: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const slider: IAutoMovieAffordance = {
      id: "slider",
      kind: "slider",
      extent: null,
      travel: 0.12,
      parts: ["pull"],
      frame: {
        translation: frame.position,
        rotation: frame.rotation,
        scale: { x: 1, y: 1, z: 1 },
      },
    };
    const follower: IAutoMovieAffordance = {
      ...slider,
      id: "follower",
      travel: 0.24,
      parts: [],
      follows: { type: "ratio", id: slider.id, ratio: 2, reversible: true },
    };
    const prop: IAutoMovieMotionHumanProp = {
      subject: "fixture",
      frame,
      points: {},
      affordances: [slider, follower],
      articulate: () => ({ affordances: [slider, follower] }),
    };
    const context: Pick<IAutoMovieMotionHumanActionContext, "prop" | "offset"> = {
      offset: 3,
      prop: () => ({
        prop,
        frame: () => frame,
        state: (film) => ({ follower: film === 3 ? 0.1 : 0.24 }),
      }),
    };
    const forward: IAutoMovieMotionHumanGrip.IMeasureSlide = {
      prop: prop.subject,
      site: slider.id,
      to: "forwardStop",
      axis: "opening",
    };
    const close: IAutoMovieMotionHumanGrip.ISlideMeasurement =
      AutoMovieMotionHumanGrip.measureSlide(context, forward);
    assert.ok(nclose(close.travel, 0.07, 1e-12));
    assert.ok(nclose(close.distance, 0.07, 1e-12));
    const open: IAutoMovieMotionHumanGrip.ISlideMeasurement =
      AutoMovieMotionHumanGrip.measureSlide(context, { ...forward, to: "rest" });
    assert.ok(nclose(open.travel, -0.05, 1e-12));
    assert.ok(nclose(open.distance, 0.05, 1e-12));
    const stopped: IAutoMovieMotionHumanGrip.ISlideMeasurement =
      AutoMovieMotionHumanGrip.measureSlide({ ...context, offset: 4 }, forward);
    assert.ok(nclose(stopped.travel, 0, 1e-12));
    assert.ok(nclose(stopped.distance, 0, 1e-12));

    const empty: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanGrip.measureSlide(context, {
          ...forward,
          site: follower.id,
        }),
    );
    assert.equal(empty?.kind, "affordance");
    assert.equal(empty?.axis, "opening");
    const ambiguous: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanGrip.measureSlide(
          {
            ...context,
            prop: () => ({
              ...context.prop(prop.subject),
              state: () => ({ slider: 0.05, follower: 0.1 }),
            }),
          },
          forward,
        ),
    );
    assert.equal(ambiguous?.kind, "parameter");
    assert.equal(ambiguous?.axis, "kind");
  },
);
