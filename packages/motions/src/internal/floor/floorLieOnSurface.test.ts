import { AutoMovieArchetypeBed } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLieOnSurface,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFloor,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanSeatedTransitions,
} from "../../index";
import { PLANNED_EVENTS_ON_REFUSAL } from "../part-composition/PLANNED_EVENTS_ON_REFUSAL";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";

describe("floorLieOnSurface", (): void => {
  const hold: number = 0.5;
  const names: readonly string[] = ["lowering", "lateral", "supine", "settled"];

  /** Sit on a single bed's right edge, then lie supine on it from that seat. */
  async function lie(): Promise<IAutoMovieMotionHumanPrepared> {
    return requireMotionValue(await lieResult({}, (bed: IAutoMovieMotionHumanProp): IAutoMovieMotionHumanProp => bed));
  }

  /**
   * Sit on a single bed's right edge, then lie on the lying surface of `reshape(bed)`
   * from that seat with `params` over the stock supine request.
   */
  async function lieResult(
    params: Partial<IAutoMovieMotionHumanLieOnSurface>,
    reshape: (bed: IAutoMovieMotionHumanProp) => IAutoMovieMotionHumanProp,
  ): Promise<ReturnType<typeof AutoMovieMotionHumanFloor.lieOnSurface>> {
    const { body, seated, bed, edge }: ISeated = await seat();
    const surface: IAutoMovieMotionHumanProp = reshape(bed);
    return AutoMovieMotionHumanFloor.lieOnSurface(
      motionActionContext<IAutoMovieMotionHumanLieOnSurface>(
        body,
        { prop: bed.subject, edge, hold, ...params },
        {
          posture: seated,
          base: { kind: "seated" },
          props: [surface],
          supports: [{ part: "seat", kind: "seat", support: { kind: "prop", subject: bed.subject, point: edge } }],
          seed: "lie-on-bed",
        },
      ),
    );
  }

  interface ISeated {
    body: IAutoMovieMotionHumanBody;
    seated: IAutoMovieMotionHumanPosture;
    bed: IAutoMovieMotionHumanProp;
    edge: string;
  }

  /** Sit on a single bed's right edge and read the seated end posture. */
  async function seat(): Promise<ISeated> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const model: Extract<ReturnType<typeof AutoMovieArchetypeBed.create>, { success: true }>["value"] =
      requireArchetypeFixture(AutoMovieArchetypeBed.create({ kind: "single" }));
    const bed: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "bed",
      model,
      { at: { x: 0.8, y: 0, z: 0 }, yaw: 0, fixed: true },
    );
    const edge: ReturnType<typeof model.affordance> = model.affordance("rightSide");
    const world: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareCompose(bed.frame)({
      position: edge.frame.translation,
      rotation: edge.frame.rotation,
    });
    const outward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(world.rotation, { x: 0, y: 0, z: 1 });
    const yaw: number = (Math.atan2(outward.x, outward.z) * 180) / Math.PI;
    const at: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      world.position,
      AutoMovieCoreVector3.scale(outward, body.measure.ankleHeight),
    );
    const sit: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanSeatedTransitions.sit(motionActionContext(
        body,
        {
          seat: {
            at: world.position,
            yaw,
            carrier: bed.subject,
            point: edge.id,
            workingSeat: true,
            ...(edge.depth === undefined ? {} : { depth: edge.depth }),
          },
          hold: 0,
        },
        { at: { ...at, y: 0 }, yaw, props: [bed] },
      )),
    );
    const seated: IAutoMovieMotionHumanPosture =
      AutoMovieMotionHumanEvaluator.prepareRead(body, sit)(sit.end, []);
    return { body, seated, bed, edge: edge.id };
  }

  /** The bed with its lying surface clipped to a strip nearer the left side than the seated right edge. */
  function clip(bed: IAutoMovieMotionHumanProp): IAutoMovieMotionHumanProp {
    return {
      ...bed,
      affordances: bed.affordances!.map((a: IAutoMovieAffordance): IAutoMovieAffordance =>
        a.id !== "surface" ? a : {
          ...a,
          outline: [
            { x: -0.45, y: 0, z: 0.04 },
            { x: -0.05, y: 0, z: 0.04 },
            { x: -0.05, y: 0, z: 0.95 },
            { x: -0.45, y: 0, z: 0.95 },
          ],
        }),
    };
  }

  test("refuses supine past an unreachable clipped surface, keeping the lateral prefix on the edge seat", async (): Promise<void> => {
    const stock: IAutoMovieMotionHumanPrepared = requireMotionValue(
      await lieResult({}, (bed: IAutoMovieMotionHumanProp): IAutoMovieMotionHumanProp => bed),
    );
    const supine: IAutoMovieMotionEvent = stock.events.find(({ name }: IAutoMovieMotionEvent): boolean => name === "supine")!;
    const result: ReturnType<typeof AutoMovieMotionHumanFloor.lieOnSurface> = await lieResult({}, clip);
    assert.equal(result.success, false);
    const error: IAutoMovieMotionError | undefined = result.errors.find((e: IAutoMovieMotionError): boolean =>
      e.kind === "reach" && e.axis === "surface");
    assert.ok(error !== undefined, "the clipped surface is refused as out of reach");
    assert.ok(nclose(error.location!.filmTime!, supine.time), "at the stock supine cue");
    const motion: IAutoMovieMotionHumanPrepared | null = result.value;
    assert.ok(motion !== null);
    assert.deepEqual(motion.events, []);
    const planned: readonly IAutoMovieMotionEvent[] = (
      motion as IAutoMovieMotionHumanPrepared & {
        readonly [PLANNED_EVENTS_ON_REFUSAL]: readonly IAutoMovieMotionEvent[];
      }
    )[PLANNED_EVENTS_ON_REFUSAL];
    assert.ok(PLANNED_EVENTS_ON_REFUSAL in motion);
    assert.equal(Object.getOwnPropertyDescriptor(motion, PLANNED_EVENTS_ON_REFUSAL)!.enumerable, false);
    assert.ok(!Object.hasOwn({ ...motion }, PLANNED_EVENTS_ON_REFUSAL));
    assert.deepEqual(planned.map(({ name }: IAutoMovieMotionEvent): string => name), ["lowering", "lateral"]);
    const [lowering, lateral]: readonly IAutoMovieMotionEvent[] = planned;
    assert.ok(nclose(lowering!.time, 0));
    assert.ok(nclose(motion.end, lateral!.time), "the partial ends at the lateral cue, inclusive");
    assert.deepEqual(motion.interrupts, {});
    assert.equal(motion.decisive, undefined);
    assert.ok(motion.contacts.some((contact: IAutoMovieMotionHumanPreparedContact): boolean =>
      contact.part === "seat" && contact.kind === "seat" &&
      contact.support.kind === "prop" && contact.support.subject === "bed" &&
      contact.support.point === "rightSide" &&
      nclose(contact.start, 0) && nclose(contact.end, 1),
    ), "the edge seat bears through the whole partial");
    assert.ok(!motion.contacts.some(({ kind }: IAutoMovieMotionHumanPreparedContact): boolean => kind === "lie"));

    const { body }: ISeated = await seat();
    const side: IAutoMovieMotionHumanPrepared = requireMotionValue(await lieResult({ position: "lateral", hold: 0 }, clip));
    const reached: IAutoMovieMotionHumanPosture =
      AutoMovieMotionHumanEvaluator.prepareRead(body, motion)(motion.end, []);
    const expected: IAutoMovieMotionHumanPosture =
      AutoMovieMotionHumanEvaluator.prepareRead(body, side)(side.end, []);
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(nclose(reached.root[axis] - expected.root[axis], 0), `root.${axis}`);
    for (const angle of ["yaw", "pitch", "roll"] as const)
      assert.ok(nclose(reached[angle] - expected[angle], 0), angle);
    assert.deepEqual(Object.keys(reached.joints).sort(), Object.keys(expected.joints).sort());
    for (const [bone, value] of Object.entries(reached.joints) as [AutoMovieHumanoidBone, readonly [number, number, number]][])
      value.forEach((component: number, i: number): void =>
        assert.ok(nclose(component - expected.joints[bone]![i]!, 0), `${bone}[${i}]`));
  });

  test("lies supine on the bed through the side, leaving the edge seat at the side cue", async (): Promise<void> => {
    const motion: IAutoMovieMotionHumanPrepared = await lie();
    const cues: IAutoMovieMotionEvent[] = motion.events.filter(({ name }: IAutoMovieMotionEvent): boolean => names.includes(name));
    assert.deepEqual(cues.map(({ name }: IAutoMovieMotionEvent): string => name), names);
    const [lowering, lateral, supine, settled]: IAutoMovieMotionEvent[] = cues;
    assert.ok(nclose(lowering!.time, 0));
    assert.ok(lowering!.time < lateral!.time && lateral!.time < supine!.time);
    assert.ok(nclose(supine!.time, settled!.time));
    assert.ok(nclose(motion.end - settled!.time, hold));
    assert.equal(motion.ends?.kind, "lying");
    assert.equal(motion.decisive, "settled");
    assert.deepEqual(motion.interrupts.any?.[0]?.window, { start: "settled", end: 1 });
    assert.ok(motion.contacts.some((contact: IAutoMovieMotionHumanPreparedContact): boolean =>
      contact.part === "seat" && contact.kind === "seat" &&
      contact.support.kind === "prop" && contact.support.subject === "bed" &&
      contact.support.point === "rightSide" &&
      nclose(contact.start, 0) && nclose(contact.end * motion.end, lateral!.time),
    ), "the edge seat bears until the side arrival");
    assert.ok(motion.contacts.some((contact: IAutoMovieMotionHumanPreparedContact): boolean =>
      contact.part === "back" && contact.kind === "lie" &&
      contact.support.kind === "prop" && contact.support.subject === "bed" &&
      nclose(contact.start * motion.end, supine!.time) && nclose(contact.end, 1),
    ), "the back bears on the bed from the supine arrival through the hold");
  });
});
