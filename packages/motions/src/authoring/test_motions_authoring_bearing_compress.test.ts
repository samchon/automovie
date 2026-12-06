import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBearing,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";

/**
 * `AutoMovieMotionHumanBearing.compress` lets a chest yield under a partner's
 * contact: the posture's `compression` is the contact's penetration along the
 * chest site's −Y, clamped to `[0, depth]`, and nothing else moves.
 *
 * Scenarios:
 *
 * 1. Set a horizontal chest plane at 0.2 m and limit its depth to 0.05 m.
 *    Contacts at heights 0.17 m, 0 m and 0.21 m give yields 0.03 m, 0.05 m
 *    and 0 m respectively. A sideways offset leaves the yield unchanged.
 * 2. Every joint, limb goal, root and heading of the posture is as it was.
 * 3. The part is one compression track that reports `compress.limit`.
 * 4. The resolved pose carries the written compression to the drawing, and a
 *    posture without one resolves to a pose without one.
 * 5. Refusals: a depth of 0 with `parameter` on `depth`; a depth beyond the
 *    `compress.limit` share of the chest depth with `reach` on `depth`, the
 *    feasible maximum being that share; a contact on an unplaced performer
 *    with `participant` on `by`. An empty window is refused on `end`.
 * 6. The opening and closing instants leave the rest posture uncompressed.
 *    Moving the body 0.01 m along the sternum normal increases the yield
 *    from 0.03 m to 0.04 m for a fixed contact. Moving the contact outward
 *    by 0.04 m instead gives full recoil on the same prepared reader.
 *
 * A penetration compares within 1e-12 m for composing world frames. The limit
 * compares within 1e-15 m for a third taken as a share or as a quotient.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the penetration, the clamp, the recoil, the untouched posture, the part's shape and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public owner on a stored body and writes its modifier on the entry posture.
 * @evidence contracts/development/testing.md#independent-expectations The compression is the contact's height below a horizontal surface, min(depth, max(0, 0.2 - y)); the limit is the body's measured chest depth over three, the cited share.
 */
export async function test_motions_authoring_bearing_compress(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const rest: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.5, hold: 2, release: 0.5 },
  );
  function world(x: number, y: number): IAutoMovieMotionFrameTarget {
    return {
      type: "world",
      transform: {
        position: { x, y, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
  }
  function props(
    by: IAutoMovieMotionFrameTarget,
    depth: number = 0.05,
  ): IAutoMovieMotionHumanBearing.ICompress {
    return {
      phases,
      site: world(0, 0.2),
      by,
      depth,
      start: "contact",
      end: "end",
    };
  }
  const at: number = phases.time("contact") + 1;
  function compressed(
    by: IAutoMovieMotionFrameTarget,
    site: IAutoMovieMotionFrameTarget = world(0, 0.2),
  ): ICompressed {
    const part: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBearing.compress(context, { ...props(by), site });
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: preparedMotion.part(),
      parts: [part],
    });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const inputs = motion.inputs.map(({ target }) =>
      AutoMovieMotionHumanFrame.prepareSample(context, { target }),
    );
    return {
      part,
      read: (t, posture, contact): IAutoMovieMotionHumanPosture =>
        read(
          t,
          inputs.map((input) => {
            const sampled = input(t);
            return contact === undefined
              ? sampled
              : { ...sampled, transform: contact };
          }),
          undefined,
          posture === undefined ? rest : posture,
        ),
    };
  }
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);

  // 1. Penetration, clamp and recoil.
  const pressed: ICompressed = compressed(world(0.04, 0.17));
  const written: IAutoMovieMotionHumanPosture = pressed.read(at);
  const values: readonly (number | undefined)[] = [
    written.compression,
    compressed(world(0, 0)).read(at).compression,
    compressed(world(0, 0.21)).read(at).compression,
  ];
  TestValidator.predicate(
    `a contact 0.03 m in, 0.2 m in and above (${values.join(", ")})`,
    values[0] !== undefined &&
      nclose(values[0], 0.03, 1e-12) &&
      values[1] !== undefined &&
      nclose(values[1], 0.05, 1e-12) &&
      values[2] === 0,
  );

  // 2. Nothing else moves.
  const baseline = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: preparedMotion.part(),
      parts: [],
    }),
  )(at, [], undefined, rest);
  TestValidator.equals(
    "the posture is unchanged but for the compression",
    { ...display(written), compression: undefined },
    { ...display(baseline), compression: undefined },
  );

  // 3. The part.
  TestValidator.predicate(
    "one compression track reporting compress.limit",
    pressed.part.tracks.length === 1 &&
      pressed.part.tracks[0]!.type === "compression" &&
      pressed.part.defaults
        .map(
          (
            use: IAutoMovieMotionHumanPreparedPart["defaults"][number],
          ): string => use.key,
        )
        .join() === "compress.limit",
  );

  // 4. The resolved pose carries the compression to the drawing.
  const drawn: number | undefined = display(written).compression;
  TestValidator.predicate(
    "the resolved pose carries the posture's compression",
    drawn !== undefined &&
      nclose(drawn, 0.03, 1e-12) &&
      display(baseline).compression === undefined,
  );

  // 5. Refusals.
  const most: number = body.measure.chestDepth / 3;
  const zero: AutoMovieMotionHumanRefusal | undefined = refusal((): unknown =>
    AutoMovieMotionHumanBearing.compress(context, props(world(0, 0.17), 0)),
  );
  const deep: AutoMovieMotionHumanRefusal | undefined = refusal((): unknown =>
    AutoMovieMotionHumanBearing.compress(
      context,
      props(world(0, 0.17), most + 0.01),
    ),
  );
  const ghost: AutoMovieMotionHumanRefusal | undefined = refusal((): unknown =>
    AutoMovieMotionHumanBearing.compress(
      context,
      props({ type: "root", entity: "ghost" }),
    ),
  );
  const empty: AutoMovieMotionHumanRefusal | undefined = refusal((): unknown =>
    AutoMovieMotionHumanBearing.compress(context, {
      ...props(world(0, 0.17)),
      end: "contact",
    }),
  );
  TestValidator.predicate(
    "a zero depth, excessive depth, unplaced contact and empty window are refused",
    zero?.kind === "parameter" &&
      zero.axis === "depth" &&
      deep?.kind === "reach" &&
      deep.axis === "depth" &&
      deep.feasible?.kind === "range" &&
      deep.feasible.maximum !== null &&
      nclose(deep.feasible.maximum, most, 1e-15) &&
      ghost?.kind === "participant" &&
      ghost.axis === "by" &&
      empty?.kind === "parameter" &&
      empty.axis === "end",
  );

  // 6. Window membership and live placement of both sides of the contact.
  const opening: number = phases.time("contact");
  const closing: number = phases.time("end");
  TestValidator.predicate(
    "the chest has fully recoiled at either edge of the compression window",
    nclose(pressed.read(opening).compression ?? 0, 0, 1e-12) &&
      nclose(pressed.read(closing).compression ?? 0, 0, 1e-12),
  );

  const sternum: IAutoMovieMotionFrameTarget = {
    type: "site",
    site: "sternum",
  };
  const frame: IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, { target: sternum })(at);
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const contact: IAutoMovieRigidTransform = {
    ...frame,
    position: AutoMovieEngineVector3.subtract(
      frame.position,
      AutoMovieEngineVector3.scale(normal, 0.03),
    ),
  };
  const bound: ICompressed = compressed(
    { type: "world", transform: contact },
    sternum,
  );
  const translated: IAutoMovieMotionHumanPosture = {
    ...rest,
    root: AutoMovieEngineVector3.add(
      rest.root,
      AutoMovieEngineVector3.scale(normal, 0.01),
    ),
  };
  const away: IAutoMovieRigidTransform = {
    ...contact,
    position: AutoMovieEngineVector3.add(
      contact.position,
      AutoMovieEngineVector3.scale(normal, 0.04),
    ),
  };
  TestValidator.predicate(
    "the bound sternum follows the body and the pressing frame stays live",
    nclose(bound.read(at).compression ?? 0, 0.03, 1e-12) &&
      nclose(bound.read(at, translated).compression ?? 0, 0.04, 1e-12) &&
      bound.read(at, rest, away).compression === 0,
  );
}

/** A compression part and its prepared posture reader. */
interface ICompressed {
  part: IAutoMovieMotionHumanPreparedPart;

  read: (
    t: number,
    posture?: IAutoMovieMotionHumanPosture,
    contact?: IAutoMovieRigidTransform,
  ) => IAutoMovieMotionHumanPosture;
}

/*
 * The refusal a call throws, if any.
 */
function refusal(call: () => unknown): AutoMovieMotionHumanRefusal | undefined {
  try {
    call();
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return undefined;
}
