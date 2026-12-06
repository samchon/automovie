import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanVariation,
  AutoMovieMotionHumanWardrobe,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { wardrobeTemplatePlanFixtures } from "../../../../tooling/test-runner/src/support/motions/dressing/wardrobeTemplatePlanFixtures";

const { CLOCK_ERROR, ONE, ZERO, eventTime } = wardrobeTemplatePlanFixtures;

/**
 * Pin both zip directions from a partially closed slider.
 *
 * Scenarios:
 *
 * 1. A slider at 0.05 m opens to zero with the left hand and closes to its
 *    0.12 m stop with the right hand, using the same entry slider state.
 * 2. The drive begins at `zipHeld`, ends at `strokeEnd`, and the return
 *    ends at the `relax` cut.
 * 3. An occupied or supporting hand and an undeclared zip are refused
 *    alongside the admitted free-hand plan.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names both slider directions, the cue windows and the entry refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public wardrobe template and reads its plan, drive keys and claims.
 * @evidence contracts/development/testing.md#independent-expectations Uses the declared stops and entry coordinate to set each expected displacement, and the shared transport primitive to verify the phase lengths.
 *
 */
export async function test_motions_dressing_wardrobe_template_plan_zip(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rows: readonly IZipRow[] = [
    { kind: "openZip", side: "left", endpoint: 0, distance: 0.05 },
    { kind: "closeZip", side: "right", endpoint: 0.12, distance: 0.07 },
  ];
  for (const { kind, side, endpoint, distance } of rows) {
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IZip> =
      zipContext(body, kind, side);
    const motion: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanWardrobe.wardrobe(context);
    assert.equal(motion.family, "wardrobe");
    assert.equal(motion.decisive, "strokeEnd");
    const grip: number = eventTime(motion, "zipHeld");
    const release: number = eventTime(motion, "strokeEnd");
    assert.ok(grip > 0 && grip < release && release < motion.end);
    const stroke: number = AutoMovieMotionHumanVariation.transport(context, {
      distance,
      target: 0,
    }).duration;
    assert.ok(nclose(release - grip, stroke, CLOCK_ERROR));
    assert.ok(nclose(eventTime(motion, "drive"), grip, CLOCK_ERROR));
    assert.ok(nclose(eventTime(motion, "driven"), release, CLOCK_ERROR));
    assert.ok(nclose(eventTime(motion, "relax"), motion.end, CLOCK_ERROR));
    assert.deepEqual(motion.interrupts.any?.[0]?.window, {
      start: "relax",
      end: 1,
    });
    assert.equal(motion.drives.length, 1);
    const [drive] = motion.drives;
    assert.ok(drive);
    assert.equal(drive.prop, "jacket");
    assert.equal(drive.articulation, "zip");
    assert.ok(nclose(drive.travel.times[0]!, grip, CLOCK_ERROR));
    assert.ok(nclose(drive.travel.times[1]!, release, CLOCK_ERROR));
    assert.ok(nclose(curveValue(drive.travel, 0), 0.05, CLOCK_ERROR));
    assert.ok(
      nclose(curveValue(drive.travel, release - grip), endpoint, CLOCK_ERROR),
    );
    const claim: IAutoMovieMotionHumanPrepared["claims"][number] | undefined =
      motion.claims.find((candidate) => candidate.site === "zip");
    assert.ok(claim);
    assert.equal(claim.holder.effector, `${side}Hand`);
    assert.equal(claim.role, "grip");
    assert.ok(nclose(claim.start, grip, CLOCK_ERROR));
    assert.ok(nclose(claim.end, release, CLOCK_ERROR));
    const occupied: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanWardrobe.wardrobe({
          ...context,
          entry: { ...context.entry, holds: { [side]: "other" } },
        }),
    );
    assert.equal(occupied?.kind, "affordance");
    assert.equal(occupied?.axis, "side");
    const supporting: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanWardrobe.wardrobe({
          ...context,
          entry: {
            ...context.entry,
            supports: [
              ...context.entry.supports,
              {
                part: `${side}Hand`,
                kind: "bear",
                support: { kind: "ground" },
              },
            ],
          },
        }),
    );
    assert.equal(supporting?.kind, "affordance");
    assert.equal(supporting?.axis, "side");
    const missing: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanWardrobe.wardrobe({
          ...context,
          prop: (subject: string): IAutoMovieMotionHumanPropReader => {
            const reader: IAutoMovieMotionHumanPropReader = context.prop(
              subject,
            );
            return { ...reader, prop: { ...reader.prop, affordances: [] } };
          },
        }),
    );
    assert.equal(missing?.kind, "affordance");
    assert.equal(missing?.axis, "opening");
  }
}

/** Staged side and independent stop for each zip direction. */
interface IZipRow {
  kind: AutoMovieMotionHumanWardrobe.IZip["kind"];
  side: AutoMovieHumanSide;
  endpoint: number;
  distance: number;
}

/** Stage the same partially closed pull in front of either working hand. */
function zipContext(
  body: IAutoMovieMotionHumanBody,
  kind: AutoMovieMotionHumanWardrobe.IZip["kind"],
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IZip> {
  const position: IAutoMovieVector3 = {
    x: side === "left" ? 0.3 : -0.3,
    y: 1.1,
    z: 0.35,
  };
  const slider: IAutoMovieAffordance = {
    id: "zip",
    kind: "slider",
    extent: null,
    parts: ["pull"],
    travel: 0.12,
    frame: {
      translation: position,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: ONE,
    },
  };
  const pull: IAutoMoviePhysicalShape = {
    id: "pull",
    kind: "box",
    material: "steel",
    transform: { position, rotation: slider.frame.rotation },
    halfExtents: { x: 0.008, y: 0.012, z: 0.002 },
  };
  const prop: IAutoMovieMotionHumanProp = {
    subject: "jacket",
    frame: { position: ZERO, rotation: slider.frame.rotation },
    points: {
      zip: {
        point: { ...position, y: position.y + 0.05 },
        normal: { x: 0, y: 1, z: 0 },
      },
    },
    affordances: [slider],
    shapes: [pull],
    articulate: ({ zip = 0 }): IAutoMovieMotionHumanProp.IPosed => {
      const translation: IAutoMovieVector3 = {
        ...position,
        y: position.y + zip,
      };
      return {
        affordances: [{ ...slider, frame: { ...slider.frame, translation } }],
        shapes: [
          { ...pull, transform: { ...pull.transform, position: translation } },
        ],
      };
    },
  };
  const neutral: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IZip> =
    motionActionContext(
      body,
      { kind, prop: prop.subject, side },
      { props: [prop] },
    );
  const reader: IAutoMovieMotionHumanPropReader = {
    ...neutral.prop(prop.subject),
    state: () => ({ zip: 0.05 }),
  };
  return {
    ...neutral,
    prop: (subject: string): IAutoMovieMotionHumanPropReader =>
      subject === prop.subject ? reader : neutral.prop(subject),
  };
}

/** Evaluate the sole interval at an authored boundary. */
function curveValue(
  curve: IAutoMovieMotionHumanPreparedCurve,
  elapsed: number,
): number {
  return curve.coefficients.reduce(
    (sum, coefficient, power) => sum + coefficient * elapsed ** power,
    0,
  );
}
