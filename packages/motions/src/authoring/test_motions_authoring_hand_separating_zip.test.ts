import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanDressing,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { ZERO } from "../internal/reference-frames/ZERO";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const STROKE: number = 0.026;
const WIDTH: number = 0.008;
const FIXTURE: string = "fastener";
const shifted: typeof AutoMovieEngineVector3.addScaled = AutoMovieEngineVector3.addScaled;

/**
 * A separating zipper seats its pin before drawing and docks before release.
 *
 * Scenarios:
 * 1. At a nonzero film offset, both directions keep the inactive slider
 *    still, move the commanded slider through its stop curve and keep the
 *    two displayed pads on the moving or seated faces.
 * 2. A too-narrow mouth or a closing stroke with the slider away from its
 *    open stop refuses before reaching.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two slider orders, the displayed contacts and the guide and state refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the public dressing action and resolves the displayed pads while reading both drive curves independently.
 * @evidence contracts/development/testing.md#independent-expectations YKK's one-way order fixes the two stops. The midpoint of the stop curve gives half travel and the box's diagonal fixes the circular mouth limit.
 */
export async function test_motions_authoring_hand_separating_zip(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    root: ZERO,
    yaw: 0,
    pitch: 0,
    roll: 0,
    limbs: {},
    joints: {
      rightUpperArm: [35, 22, 0],
      rightLowerArm: [75, 0, 0],
      rightIndexProximal: [60, 0, 0],
      rightIndexIntermediate: [70, 0, 0],
      rightIndexDistal: [30, 0, 0],
      rightThumbProximal: [30, 0, 0],
      rightThumbDistal: [25, 0, 0],
      leftUpperArm: [35, 22, 0],
      leftLowerArm: [75, 0, 0],
      leftIndexProximal: [60, 0, 0],
      leftIndexIntermediate: [70, 0, 0],
      leftIndexDistal: [30, 0, 0],
      leftThumbProximal: [30, 0, 0],
      leftThumbDistal: [25, 0, 0],
    },
  };
  const entry = motionActionContext(body, {}, { posture, offset: 4 });
  const pinAt: IPinch = pinch(entry, "left");
  const pullAt: IPinch = pinch(entry, "right");
  const mouth: IAutoMovieVector3 = shifted(pinAt.center, X, -0.009);
  const pinTravel: number = 0.012;
  const inward: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
  const pinBox: IAutoMoviePhysicalShapeBox = box("pinBody", pinAt.center, {
    x: 0.006,
    y: 0.004,
    z: 0.004,
  });
  const trackBox: IAutoMoviePhysicalShapeBox = box("pullBody", pullAt.center, {
    x: 0.004,
    y: 0.004,
    z: 0.004,
  });
  const faces: readonly IAutoMovieAffordance[] = [
    ...pinchSites(pinAt, "pin"),
    ...pinchSites(pullAt, "pull"),
  ];
  const sliders: readonly IAutoMovieAffordance[] = [
    slide("pin", inward, pinTravel, pinBox.id),
    slide("pull", X, STROKE, trackBox.id),
  ];

  function context(
    direction: "close" | "open",
    radius: number,
    state: Readonly<Record<string, number>>,
  ): IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanDressing.ISeparatingZip> {
    const affordances: readonly IAutoMovieAffordance[] = [
      ...sliders,
      ...faces,
      { ...site("mouth", "circular-aperture", mouth, X), radius },
      site("seat", "socket", shifted(mouth, X, -0.009), X),
      site("dock", "socket", mouth, X, "pull"),
    ];
    const shapes: readonly IAutoMoviePhysicalShapeBox[] = [pinBox, trackBox];
    const prop: IAutoMovieMotionHumanProp = {
      subject: FIXTURE,
      frame: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
      points: {},
      fixed: true,
      affordances,
      shapes,
      articulate: (drives): IAutoMovieMotionHumanProp.IPosed => ({
        affordances: affordances.map((affordance): IAutoMovieAffordance => {
          if (affordance.rides === undefined) return affordance;
          const axis: IAutoMovieVector3 = affordance.rides === "pin"
            ? inward
            : X;
          const travel: number = drives[affordance.rides] ?? 0;
          return {
            ...affordance,
            frame: {
              ...affordance.frame,
              translation: shifted(affordance.frame.translation, axis, travel),
            },
          };
        }),
        shapes: shapes.map((shape): IAutoMoviePhysicalShapeBox => {
          const pin: boolean = shape.id === pinBox.id;
          return {
            ...shape,
            transform: {
              ...shape.transform,
              position: shifted(
                shape.transform.position,
                pin ? inward : X,
                drives[pin ? "pin" : "pull"] ?? 0,
              ),
            },
          };
        }),
      }),
    };
    return {
      ...entry,
      params: {
        direction,
        side: "right",
        pin: {
          pull: [target("pinThumb"), target("pinIndex")],
          articulation: "pin",
        },
        pull: {
          pull: [target("pullThumb"), target("pullIndex")],
          articulation: "pull",
        },
        mouth: "mouth",
        seat: "seat",
        dock: "dock",
        approach: 1,
        firstStroke: 1,
        secondStroke: 1,
        settle: 1,
      },
      prop: () => ({ prop, frame: () => prop.frame, state: () => state }),
    };
  }

  const radius: number = Math.hypot(0.004, 0.004);
  for (const direction of ["close", "open"] as const) {
    const close: boolean = direction === "close";
    const placed = context(
      direction,
      radius,
      close ? {} : { pin: pinTravel, pull: STROKE },
    );
    const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanDressing.separatingZip(
      placed,
    );
    const expected: readonly string[] = close
      ? ["pinHeld", "pinSeated", "zipClosed"]
      : ["pullHeld", "pullReturned", "pinRemoved"];
    for (const [i, name] of expected.entries())
      assert.ok(nclose(motion.events.find((event) => event.name === name)!.time, i + 1, 1e-10));
    assert.equal(
      motion.contacts.filter(({ kind }) => kind === "grip").length,
      4,
    );
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const display = AutoMovieMotionHumanPosture.prepareDisplay(
      body,
      placed.entry.pose,
    );
    const thumb = {
      left: AutoMovieMotionHumanHandFrame.prepareOfPose(
        body,
        "left",
        "thumbPad",
      ),
      right: AutoMovieMotionHumanHandFrame.prepareOfPose(
        body,
        "right",
        "thumbPad",
      ),
    };
    const index = {
      left: AutoMovieMotionHumanHandFrame.prepareOfPose(
        body,
        "left",
        "indexPad",
      ),
      right: AutoMovieMotionHumanHandFrame.prepareOfPose(
        body,
        "right",
        "indexPad",
      ),
    };
    const times: readonly number[] = [2.5, 1.5, 3.5, 2, 2.5];
    for (const time of times) {
      const first: number = time === 1.5 ? 0.5 : 1;
      const second: number = time <= 2 ? 0 : time === 2.5 ? 0.5 : 1;
      const pin: number = pinTravel * (close ? first : 1 - second);
      const pull: number = STROKE * (close ? second : 1 - first);
      for (const [id, travel] of [["pin", pin], ["pull", pull]] as const)
        assert.ok(nclose(driveAt(motion.drives.find(({ articulation }) => articulation === id)!.travel, time), travel, 1e-10));
      const material = placed.prop(FIXTURE).prop.articulate!({ pin, pull });
      const pose: IAutoMoviePose = display(
        read(time, [], undefined, placed.entry.posture),
      );
      for (const [side, id] of [
        ["left", "pin"],
        ["right", "pull"],
      ] as const) {
        if (time < 2 && (close ? id === "pull" : id === "pin")) continue;
        for (const [pad, name] of [
          [thumb, "Thumb"],
          [index, "Index"],
        ] as const) {
          const surface: IAutoMovieAffordance = material.affordances.find(
            ({ id: site }) => site === id + name,
          )!;
          const distance: number = AutoMovieEngineVector3.distance(
            pad[side](pose).point,
            surface.frame.translation,
          );
          assert.ok(
            distance <= AutoMovieEngineFilmTolerance.SITE,
            `${direction} ${id}${name} at ${time} s: ${distance} m`,
          );
        }
      }
    }
  }
  assert.deepEqual(
    refusal(() =>
      AutoMovieMotionHumanDressing.separatingZip(
        context(
          "close",
          radius - AutoMovieEngineFilmTolerance.RIGID - 0.0001,
          {},
        ),
      ),
    ),
    ["affordance", "pin"],
  );
  assert.deepEqual(
    refusal(() =>
      AutoMovieMotionHumanDressing.separatingZip(
        context("close", radius, { pull: 0.001 }),
      ),
    ),
    ["affordance", "fastener.state"],
  );
}

interface IPinch {
  center: IAutoMovieVector3;
  axis: IAutoMovieVector3;
}

function pinch(context: IAutoMovieMotionHumanActionContext, side: AutoMovieHumanSide): IPinch {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const thumb: IAutoMovieMotionHumanHand.IFrame = AutoMovieMotionHumanHandFrame.prepareOfPose(body, side, "thumbPad")(
    entry.pose,
  );
  const index: IAutoMovieMotionHumanHand.IFrame = AutoMovieMotionHumanHandFrame.prepareOfPose(body, side, "indexPad")(
    entry.pose,
  );
  return {
    center: AutoMovieEngineVector3.prepareLerp(thumb.point, index.point)(0.5),
    axis: AutoMovieEngineVector3.normalize(index.normal),
  };
}

function pinchSites({ center, axis }: IPinch, slider: string): readonly IAutoMovieAffordance[] {
  return [
    site(
      `${slider}Thumb`,
      "surface",
      shifted(center, axis, WIDTH / 2),
      axis,
      slider,
    ),
    site(
      `${slider}Index`,
      "surface",
      shifted(center, axis, -WIDTH / 2),
      AutoMovieEngineVector3.scale(axis, -1),
      slider,
    ),
  ];
}

function slide(id: string, axis: IAutoMovieVector3, travel: number, part: string): IAutoMovieAffordance {
  const base: IAutoMovieAffordance = site(
    id,
    "slider",
    { x: 0, y: 0, z: 0 },
    UP,
  );
  return {
    ...base,
    frame: {
      ...base.frame,
      rotation: AutoMovieEngineMath.rotationBetween(X, axis),
    },
    travel,
    parts: [part],
  };
}

function box(id: string, position: IAutoMovieVector3, halfExtents: IAutoMovieVector3): IAutoMoviePhysicalShapeBox {
  return {
    id,
    kind: "box",
    material: "metal",
    halfExtents,
    transform: { position, rotation: AutoMovieEngineQuaternion.identity() },
  };
}

function site(
  id: string,
  kind: IAutoMovieAffordance["kind"],
  translation: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  rides?: string,
): IAutoMovieAffordance {
  return {
    id,
    kind,
    extent: null,
    frame: {
      translation,
      rotation: AutoMovieEngineMath.rotationBetween(UP, normal),
      scale: { x: 1, y: 1, z: 1 },
    },
    ...(rides === undefined ? {} : { rides }),
  };
}

function target(site: string): IAutoMovieMotionFrameTargetSite {
  return { type: "site", entity: FIXTURE, site };
}

function driveAt(curve: IAutoMovieMotionHumanPreparedCurve, time: number): number {
  const seconds: number =
    Math.max(0, Math.min(time, curve.times[1]!) - curve.times[0]!);
  return curve.coefficients.reduce(
    (sum: number, value: number, degree: number): number => sum + value * seconds ** degree,
    0,
  );
}

function refusal(run: () => unknown): readonly [string, string] | null {
  const error: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    run,
  );
  return error === null ? null : [error.kind, error.axis];
}
