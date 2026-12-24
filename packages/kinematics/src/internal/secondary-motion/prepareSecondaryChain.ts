import {
  AutoMovieGeometryKeyframeSearch,
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieError,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieSecondaryChain,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsSecondary } from "../../kinematics/AutoMovieKinematicsSecondary";
import type { ProjectSecondaryCollider } from "./prepare-project-secondary-collider/ProjectSecondaryCollider";
import { prepareProjectSecondaryCollider } from "./prepareProjectSecondaryCollider";
import type { ICentre } from "./secondary-chain/ICentre";
import type { IJoint } from "./secondary-chain/IJoint";
import type { IKnot } from "./secondary-chain/IKnot";
import type { IKnotStep } from "./secondary-chain/IKnotStep";
import { INTERVALS } from "./secondary-chain/INTERVALS";
import { prepareAcceleration } from "./secondary-chain/prepareAcceleration";
import { prepareDisplacement } from "./secondary-chain/prepareDisplacement";
import { prepareOffset } from "./secondary-chain/prepareOffset";
import { preparePlace } from "./secondary-chain/preparePlace";
import { refuse } from "./secondary-chain/refuse";

const shortestArcBetween = AutoMovieGeometryRotationOperations.shortestArcBetween;
const ZERO = AutoMovieGeometryKinematicsOperations.ZERO;

/**
 * Prepare a dangling chain's response to its anchor once, then read its pose
 * at any second.
 *
 * Each segment's tip is a mass on an isotropic spring to its rigid carriage on
 * the anchor, expressed in the centre space: its displacement `e` from that
 * carriage obeys `e'' + 2ζω e' + ω² e = g - a`, where `a` is the carriage's
 * acceleration in the centre space and `g` the segment's extra gravity there,
 * the frame's own motion ignored as Godot's spring-bone centre space does
 * (`_process_joints`, Godot 7c97c297793ce4711679491d34693a5719a79ebe,
 * scene/3d/spring_bone_simulator_3d.cpp, MIT). Every segment is driven by its
 * own carriage on the anchor, so each is one linear oscillator with an exact
 * solution. Wind adds `2ζω u`, where `u` is air velocity at the carried tip
 * expressed in the centre's axes. This is the increment over still air in
 * the linear viscous drag law `−c(v − u)`. The existing damping supplies
 * `c` per unit mass.
 * See https://mujoco.readthedocs.io/en/3.6.0/computation/fluid.html#inertia-based-model.
 *
 * The carriage is read at evenly spaced knots, at least four, and its
 * acceleration taken from them by second differences, central inside and
 * four-point one-sided at the two ends; both are exact for a cubic path. The
 * combined drive is linear between knots. Each interval's response is exact
 * (`dampedOscillator`), and the knot states are propagated once here. A read
 * evaluates only the interval it falls in from its knot state, so the pose is a
 * function of the second alone, the same for any read rate or order. The chain
 * starts at rest at `start`, settled under its gravity alone as if its anchor
 * had been still before, so a standing start swings from its carriage; before
 * `start` it holds that state, and after `end` it settles under its gravity
 * alone, as if the anchor and wind had stopped there.
 *
 * A read lays each tip at its carriage plus the displacement, puts it back at
 * the segment's length from the segment's base, which is the previous
 * segment's displayed tip, and resolves the colliders in order on that length
 * sphere (`projectSecondaryCollider`). A later collider can push a tip back
 * into an earlier one where both reach the same segment; each single collider
 * is cleared.
 */
export function prepareSecondaryChain(
  props: IAutoMovieSecondaryChain.IProps,
  step: number,
): IAutoMovieSecondaryChain.IResult;
export function prepareSecondaryChain<Finding extends IAutoMovieError>(
  props: AutoMovieKinematicsSecondary.IObservedProps<Finding>,
  step: number,
): AutoMovieKinematicsSecondary.IObservedResult<Finding>;
export function prepareSecondaryChain<Finding extends IAutoMovieError>(
  props: IAutoMovieSecondaryChain.IProps | AutoMovieKinematicsSecondary.IObservedProps<Finding>,
  step: number,
): IAutoMovieSecondaryChain.IResult | AutoMovieKinematicsSecondary.IObservedResult<Finding> {
  const errors: IAutoMovieConstraintError[] = [];
  const duration: number = props.end - props.start;
  if (!(duration > 0 && Number.isFinite(duration)))
    errors.push(refuse("$input.end", props.end, "a second after start",
      "the interval must end after it starts", "give the chain an end later than its start", "temporal"));
  if (!(step > 0 && Number.isFinite(step)))
    errors.push(refuse("$input.step", step, "positive seconds",
      "the knot step must be positive", "give a positive knot spacing"));
  let previous: IAutoMovieVector3 = props.root;
  const offsets: IAutoMovieVector3[] = [];
  for (let index: number = 0; index < props.joints.length; ++index) {
    const joint: IAutoMovieSecondaryChain.IJoint = props.joints[index]!;
    const path: string = `$input.joints[${index}]`;
    const omega: number = 2 * Math.PI * joint.frequency;
    if (
      !(omega > 0 &&
      Number.isFinite(omega * omega) &&
      Number.isFinite(1 / (omega * omega)))
    )
      errors.push(refuse(`${path}.frequency`, joint.frequency, "positive hertz",
        `joint ${index} needs a positive natural frequency`, "give the joint a positive frequency"));
    if (!(joint.damping >= 0 && Number.isFinite(joint.damping)))
      errors.push(refuse(`${path}.damping`, joint.damping, "a nonnegative ratio",
        `joint ${index} needs a nonnegative damping ratio`, "give the joint a nonnegative damping ratio"));
    if (!Number.isFinite(joint.gravity))
      errors.push(refuse(`${path}.gravity`, joint.gravity, "finite acceleration",
        "gravity must be finite", "give a finite acceleration in metres per second squared"));
    if (!(joint.radius >= 0 && Number.isFinite(joint.radius)))
      errors.push(refuse(`${path}.radius`, joint.radius, "a nonnegative radius",
        "the collision radius must be finite and nonnegative", "give a nonnegative radius in metres"));
    const offset: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      joint.tip,
      previous,
    );
    const length: number = AutoMovieGeometryVector3.length(offset);
    if (!(length > 0 && Number.isFinite(length)))
      errors.push(refuse(`${path}.tip`, joint.tip, "a point apart from the segment's base",
        `joint ${index} needs a positive length`, "move the joint tip away from its base"));
    offsets.push(offset);
    previous = joint.tip;
  }
  if (errors.length !== 0) return { success: false, value: null, errors };

  const requested: number = Math.max(INTERVALS, Math.ceil(duration / step));
  const spacing: number = duration / requested;
  // The knot array needs both endpoints. The second difference needs a
  // representable inverse square and distinct times even at the largest clock.
  if (requested + 1 > 0xffffffff || !Number.isFinite(1 / (spacing * spacing)) ||
      !Number.isFinite(spacing * spacing) ||
      spacing <= Number.EPSILON * Math.max(duration, Math.abs(props.start), Math.abs(props.end)))
    return { success: false, value: null, errors: [
      refuse("$input.step", step, "distinct representable knots",
        "the knot clock exceeds array or time resolution", "shorten the interval or increase the step", "temporal"),
    ] };
  const { centre: centreAt, colliders: collidersAt } = props;
  const worldRotation: IAutoMovieQuaternion =
    AutoMovieGeometryQuaternion.identity();
  const world: ICentre = { translation: ZERO, inverse: worldRotation };
  const knotCentreAt: (t: number) => ICentre =
    centreAt === undefined
      ? (): ICentre => world
      : (t: number): ICentre => {
          const { translation, rotation } = centreAt(t);
          return {
            translation,
            inverse: AutoMovieGeometryQuaternion.inverse(rotation),
          };
        };
  const rotationAt: (t: number) => IAutoMovieQuaternion =
    centreAt === undefined
      ? (): IAutoMovieQuaternion => worldRotation
      : (t: number): IAutoMovieQuaternion => centreAt(t).rotation;
  const times: number[] = [];
  const knots: IKnot[] = [];
  const warnings: Finding[] = [];
  let interruption: IAutoMovieResult.IFailure<null, Finding> | undefined;
  for (let knot: number = 0; knot <= requested; ++knot) {
    const time: number =
      knot === requested ? props.end : props.start + knot * spacing;
    let anchor: IAutoMovieTransform;
    if ("observeAnchor" in props) {
      const observed: IAutoMovieResult<IAutoMovieTransform, Finding, null> = props.observeAnchor(
        time,
      );
      warnings.push(...(observed.warnings ?? []));
      if (!observed.success) {
        interruption = observed;
        break;
      }
      anchor = observed.value;
    } else anchor = props.anchor(time);
    times.push(time);
    knots.push({ time, anchor, centre: knotCentreAt(time) });
  }
  const count: number = times.length - 1;
  if (interruption !== undefined && count < INTERVALS)
    return { ...interruption, warnings };
  const last: number = times[count]!;
  const first: number = times[0]!;
  const locate: (t: number) => number =
    AutoMovieGeometryKeyframeSearch.prepareSegment(
      times.length,
      (index: number): number => times[index]!,
      "next",
    );
  const spans: IKnotStep[] = times
    .slice(1)
    .map((time: number, index: number): IKnotStep => {
      const duration: number = time - times[index]!;
      return { duration, inverse: 1 / duration };
    });
  const acceleration: ReturnType<typeof prepareAcceleration> =
    prepareAcceleration(count, spans[0]!.duration);
  const placeRoot: (frame: IAutoMovieTransform) => IAutoMovieVector3 =
    preparePlace(props.root);
  const joints: readonly IJoint[] = props.joints.map(
    (joint: IAutoMovieSecondaryChain.IJoint, index: number): IJoint => {
      return {
        rest: prepareOffset(offsets[index]!),
        displacement: prepareDisplacement(
          joint,
          preparePlace(joint.tip),
          knots,
          spans,
          acceleration,
          props.wind,
        ),
        radius: joint.radius,
      };
    },
  );

  function sample(
    t: number,
    anchor: IAutoMovieTransform,
  ): IAutoMovieSecondaryChain.IPose {
    const centre: IAutoMovieQuaternion = rotationAt(t);
    const colliders: readonly ProjectSecondaryCollider[] =
      collidersAt?.(t, anchor).map(prepareProjectSecondaryCollider) ?? [];
    const index: number = t <= first ? -1 : t >= last ? count : locate(t);
    const local: number = index < 0 ? 0 : t - times[index]!;
    const segments: IAutoMovieSecondaryChain.ISegment[] = [];
    let base: IAutoMovieVector3 = placeRoot(anchor);
    let carried: IAutoMovieVector3 = base;
    for (const { rest, displacement, radius } of joints) {
      const offset: IAutoMovieVector3 = rest(anchor);
      carried = AutoMovieGeometryVector3.add(carried, offset);
      const length: number = AutoMovieGeometryVector3.length(offset);
      const toward: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        AutoMovieGeometryVector3.add(
          carried,
          AutoMovieGeometryQuaternion.rotateVector(
            centre,
            displacement(index, local),
          ),
        ),
        base,
      );
      // A free tip exactly on its base names no direction; the carriage's is kept.
      let tip: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
        base,
        AutoMovieGeometryVector3.normalize(
          AutoMovieGeometryVector3.length(toward) === 0 ? offset : toward,
        ),
        length,
      );
      for (const project of colliders) tip = project(radius, base, length, tip);
      segments.push({
        base,
        tip,
        swing: shortestArcBetween(
          offset,
          AutoMovieGeometryVector3.subtract(tip, base),
        ),
      });
      base = tip;
    }
    return { segments };
  }

  if ("observeAnchor" in props) {
    const value: AutoMovieKinematicsSecondary.IObservedPrepared = {
      end: last,
      sample,
    };
    return interruption === undefined
      ? { success: true, value, warnings }
      : { ...interruption, value, warnings };
  }
  const anchorAt: IAutoMovieSecondaryChain.IProps["anchor"] = props.anchor;
  return {
    success: true,
    value: {
      sample: (
        t: number,
        anchor: IAutoMovieTransform = anchorAt(t),
      ): IAutoMovieSecondaryChain.IPose =>
        sample(t, anchor),
    },
  };
}
