import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeRefusal } from "../../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeTrajectory } from "../../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadruped } from "../../../animals/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";

import type { Technique } from "./Technique";
import type { IWindow } from "./IWindow";
import { DEGREE } from "./DEGREE";
import { MAXIMUM } from "./MAXIMUM";

/**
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
