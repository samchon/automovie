import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeQuadruped } from "../AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedBody } from "../AutoMovieArchetypeQuadrupedBody";
import type { QuadrupedHoofTrack } from "../quadruped/QuadrupedHoofTrack";

/*
 * Lateral dressage figures: the body heading turned away from the travel
 * heading on one trajectory leg, entered from and recovered to straight travel.
 *
 * The figures follow the USEF Dressage Rules DR111 and DR112 (2023,
 * https://www.usdf.org/EduDocs/Training/2023%20Work%20on%20Two%20Tracks,%20Lateral%20Movements.pdf),
 * which follow the FEI's. In shoulder-in the inside hind steps in the track of
 * the outside fore while the inside fore crosses in front of the outside fore.
 * In leg-yielding and half-pass the legs on the side away from the movement
 * cross in front of the others; leg-yielding along the wall is ridden at about
 * 35 degrees to the direction of movement, and the half-pass keeps the body
 * nearly parallel to the long side while it travels the diagonal. In the
 * pirouette the forehand moves round the haunches on a circle whose radius is
 * the horse's length, the inside hind foot forming the pivot and the outside
 * hind moving round it.
 *
 * The trunk is one rigid body, so the bend and the poll flexion that tell
 * leg-yielding from half-pass are not represented; both are the same heading
 * offset with crossing legs. Shoulder-in's 30 degrees in DR111 includes the
 * bend; a rigid trunk puts its inside hind in its outside fore's track at the
 * angle the two stance centres set, which is used instead.
 */
export namespace EquineLateral {
  /*
   * The largest heading offset admitted for leg-yielding and half-pass: the
   * "about 35 degrees" of DR111.2.b, the largest angle the lateral movements
   * prescribe.
   */
  export const MAXIMUM: number = 35;

  /** The side the horse moves toward, relative to its own body. */
  export type Side = "left" | "right";

  /** The two figures whose angle the author states. */
  export type TwoTrackKind = "leg-yield" | "half-pass";

  /**
   * Shoulder-in on a straight leg: the forehand brought in so three tracks
   * show.
   */
  export interface IShoulderIn {
    /** Selects this figure: shoulder-in. */
    kind: "shoulder-in";
    /**
     * The side the horse moves toward relative to its body; the bend, and so
     * the inside, is the other side.
     */
    toward: Side;
    /**
     * Seconds of the entry from straight travel at the leg's start and of the
     * recovery at its end, positive.
     */
    blend: number;
  }

  /** Leg-yielding or half-pass on a straight leg at an authored angle. */
  export interface ITwoTrack {
    /** Selects this figure and names it: `leg-yield` or `half-pass`. */
    kind: TwoTrackKind;
    /** The side the horse moves toward relative to its body. */
    toward: Side;
    /**
     * Degrees between the body heading and the travel heading, above 0 and at
     * most `MAXIMUM`.
     */
    angle: number;
    /** Seconds of the entry and of the recovery, positive. */
    blend: number;
  }

  /** A pirouette on a turn leg about the inside hind hoof. */
  export interface IPirouette {
    /** Selects this figure: a pirouette. */
    kind: "pirouette";
    /** Seconds of the entry and of the recovery, positive. */
    blend: number;
  }

  /** A lateral figure on one trajectory leg. */
  export type Technique = IShoulderIn | ITwoTrack | IPirouette;

  /*
   * One admitted figure on the film clock.
   */
  export interface IWindow {
    /*
     * The figure's name, for its instants.
     */
    kind: Technique["kind"];
    /*
     * Film second the leg begins.
     */
    from: number;
    /*
     * Film second the leg ends.
     */
    to: number;
    /*
     * Seconds of each ramp.
     */
    blend: number;
    /*
     * Full heading offset of the body from the travel heading, degrees,
     * positive to the left.
     */
    yaw: number;
  }

  /*
   * Admit one figure on its leg and fix its heading offset.
   * Parameter archetype: The source archetype name.
   * Parameter index: The leg's zero-based index.
   * Parameter leg: The leg.
   * Parameter technique: The figure.
   * Parameter plan: The admitted trajectory plan.
   * Parameter hooves: The neutral hoof endpoints in model metres.
   * Parameter centred: The stance centres of a moving limb: each neutral hoof
   * brought fore and aft under its attachment, in model metres.
   * Returns: The admitted window.
   * For a leg of the wrong shape, a
   * reversed or graded leg, an angle outside (0, `MAXIMUM`], a blend that
   * does not fit twice in the leg, or a pirouette radius the pivot cannot
   * hold.
   */
  export function admit(
    archetype: string,
    index: number,
    leg: AutoMovieArchetypeQuadruped.IRideLeg,
    technique: Technique,
    plan: AutoMovieArchetypeTrajectory.IPlan,
    hooves: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, IAutoMovieVector3>
    >,
    centred: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, IAutoMovieVector3>
    >,
  ): IWindow {
    const span: AutoMovieArchetypeTrajectory.ILegSpan = plan.legSpans[index]!;
    const from: number = plan.when(span.from);
    const to: number = plan.when(span.from + span.span);
    if (leg.reverse === true || (leg.rise ?? 0) !== 0)
      refuse("A lateral figure needs a level forward leg");
    if (technique.blend <= 0 || 2 * technique.blend > to - from)
      refuse("The entry and the recovery must fit inside the leg");
    let yaw: number;
    if (technique.kind === "pirouette") {
      if (leg.kind !== "turn")
        refuse("A pirouette needs a turn leg about the haunches");
      const left: boolean = leg.angle > 0;
      const pivot: IAutoMovieVector3 = left
        ? hooves.leftHind
        : hooves.rightHind;
      const reach: number = Math.hypot(pivot.x, pivot.z);
      const width: number = Math.abs(hooves.leftHind.x - hooves.rightHind.x);
      if (leg.radius < reach || leg.radius - reach > width)
        refuse(
          `A pirouette radius must lie between the pivot hoof's ${reach} m and that plus the ${width} m hind track width`,
        );
      const bearing: number = Math.atan2(pivot.x, pivot.z) * DEGREE;
      yaw = (left ? 90 : -90) - bearing;
    } else {
      if (leg.kind !== "straight")
        refuse("Shoulder-in, leg-yielding and half-pass need a straight leg");
      if (technique.toward !== "left" && technique.toward !== "right")
        refuse("Name the side the horse moves toward");
      const sign: number = technique.toward === "left" ? -1 : 1;
      if (technique.kind === "shoulder-in") {
        const fore: IAutoMovieVector3 =
          technique.toward === "left" ? centred.leftFore : centred.rightFore;
        const hind: IAutoMovieVector3 =
          technique.toward === "left" ? centred.rightHind : centred.leftHind;
        yaw = -Math.atan2(fore.x - hind.x, fore.z - hind.z) * DEGREE;
      } else {
        if (technique.angle <= 0 || technique.angle > MAXIMUM)
          refuse(`The angle must lie above 0 and at most ${MAXIMUM} degrees`);
        yaw = sign * technique.angle;
      }
    }
    return { kind: technique.kind, from, to, blend: technique.blend, yaw };

    /*
     * Report the leg that cannot carry the figure.
     */
    function refuse(reason: string): never {
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype,
        axis: `legs[${index}].equineFootwork`,
        value: technique,
        feasible: null,
        reason,
        fix: "Choose a leg and angle the figure admits.",
      });
    }
  }

  /*
   * The body's heading offset from the travel heading at a film second.
   * Parameter windows: The admitted figures.
   * Returns: The reader of the film second: degrees, positive to the left;
   * zero outside every figure.
   */
  export function prepareHeading(
    windows: readonly IWindow[],
  ): (t: number) => number {
    const entered: (window: IWindow, t: number) => number = prepareEntered();
    const holding: (t: number) => ISpan | undefined =
      AutoMovieEngineKeyframeSearch.prepareFirstContaining(spansOf(windows));
    return (t: number): number => {
      // A figure holds the seconds strictly inside both of its ends.
      const span: ISpan | undefined = holding(t);
      if (span === undefined || t <= span.start) return 0;
      return span.window.yaw * entered(span.window, t);
    };
  }

  /*
   * The crossover of leg-yielding and half-pass: the stances of the legs away
   * from the movement, shifted toward it in the body frame so each lands across
   * its partner's track.
   *
   * DR111.2.b and DR112.2.b have the outside legs cross in front of the inside
   * legs. A rigid trunk carries each hoof sideways in the body frame by D =
   * travel · sin|ψ| over one stance, ψ the heading offset, so a footprint
   * centred under its neutral point lands D/2 toward the movement and leaves
   * D/2 away from it. The crossing hoof's stance is therefore shifted toward
   * the movement by Δ = max(0, W − D + 2r), W the pair's neutral track width
   * and r its pastern's radius, so it lands at least one hoof breadth beyond
   * the point its partner leaves from; a figure's entry and recovery scale Δ by
   * the same minimum-jerk share as the heading. The shift is taken up by limb
   * adduction of about asin(Δ / L), L the attachment-to-hoof length. That
   * adduction is authored and provisional: a search for "horse forelimb
   * adduction abduction angle degrees shoulder half-pass leg-yield kinematics
   * range of motion hip adduction equine" found no measured equine shoulder or
   * hip adduction range, only fetlock adduction-abduction of 13 ± 7 degrees at
   * walk and 18 ± 7 at trot and a passive stifle adduction of 6 ± 2.7 degrees,
   * neither of which bounds the shoulder or hip.
   * `AutoMovieArchetypeEquineJointLimits` therefore holds no such bound; the
   * limb reach and the ride's pose fit refuse a shift they cannot take.
   * Parameter windows: The admitted figures.
   * Parameter limbs: The neutral limb points in model metres, the hoof endpoint
   * last.
   * Parameter parts: The neutral model parts, read for each pastern's radius.
   * Returns: The stance shift of a two-track figure's crossing legs, or
   * undefined when the ride has no leg-yield or half-pass.
   */
  export function crossing(
    windows: readonly IWindow[],
    limbs: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
    >,
    parts: readonly IAutoMovieModelPart[],
  ): QuadrupedHoofTrack.Crossing | undefined {
    const crossed: readonly IWindow[] = windows.filter(
      (window: IWindow): boolean =>
        window.kind === "leg-yield" || window.kind === "half-pass",
    );
    if (crossed.length === 0) return undefined;
    const entered: (window: IWindow, t: number) => number = prepareEntered();
    const holding: (t: number) => ISpan | undefined =
      AutoMovieEngineKeyframeSearch.prepareFirstContaining(spansOf(crossed));

    /*
     * The pastern radius, metres, of one limb.
     */
    function radius(limb: AutoMovieArchetypeQuadrupedBody.Limb): number {
      const part: IAutoMovieModelPart | undefined = parts.find(
        (candidate: IAutoMovieModelPart): boolean =>
          candidate.id === AutoMovieArchetypeQuadrupedBody.BONES[limb][3],
      );
      if (
        part?.geometry.type !== "primitive" ||
        part.geometry.shape.type === "box" ||
        part.geometry.shape.type === "plane"
      )
        throw new RangeError(`The ${limb} pastern has no radius`);
      return part.geometry.shape.radius;
    }
    const fore: IPair = {
      width: Math.abs(limbs.leftFore[4]!.x - limbs.rightFore[4]!.x),
      radius: Math.max(radius("leftFore"), radius("rightFore")),
    };
    const hind: IPair = {
      width: Math.abs(limbs.leftHind[4]!.x - limbs.rightHind[4]!.x),
      radius: Math.max(radius("leftHind"), radius("rightHind")),
    };
    return (
      start: number,
      end: number,
      travel: number,
      front: boolean,
    ): QuadrupedHoofTrack.ICross | undefined => {
      const middle: number = (start + end) / 2;
      // A figure holds the seconds strictly inside both of its ends.
      const span: ISpan | undefined = holding(middle);
      if (span === undefined || middle <= span.start) return undefined;
      const window: IWindow = span.window;
      const share: number = entered(window, middle);
      const pair: IPair = front ? fore : hind;
      const lateral: number =
        Math.abs(travel) * Math.sin(Math.abs(window.yaw * share) / DEGREE);
      return {
        toward: window.yaw < 0 ? 1 : -1,
        shift: share * Math.max(0, pair.width - lateral + 2 * pair.radius),
      };
    };
  }

  /*
   * One pair's neutral track width and largest pastern radius, metres.
   */
  interface IPair {
    /*
     * Lateral distance between the pair's neutral hoof endpoints.
     */
    width: number;
    /*
     * The larger pastern radius of the pair.
     */
    radius: number;
  }

  /*
   * The minimum-jerk share of a figure at a second inside its leg: zero at the
   * leg's ends, one between its ramps.
   */
  function prepareEntered(): (window: IWindow, t: number) => number {
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (window: IWindow, t: number): number =>
      share(
        Math.min(1, (t - window.from) / window.blend, (window.to - t) / window.blend),
      );
  }

  /*
   * A figure's span on the film clock.
   */
  interface ISpan extends AutoMovieEngineKeyframeSearch.IInterval {
    window: IWindow;
  }

  /*
   * The spans of the figures, in their listed order.
   */
  function spansOf(windows: readonly IWindow[]): ISpan[] {
    return windows.map(
      (window: IWindow): ISpan => ({
        start: window.from,
        end: window.to,
        window,
      }),
    );
  }
}

/*
 * Degrees per radian.
 */
const DEGREE: number = 180 / Math.PI;
