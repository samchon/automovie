import type { IAutoMovieMotionFixture } from "@automovie/interface";

/*
 * The refusals the fixture laws owe before they plan: EN 115-1's conveyor
 * bounds, a value outside its range, a landing outside the landings, and a
 * link the rig lacks or of the wrong joint type.
 */
export namespace fixtureAdmission {
  /*
   * EN 115-1's bounds on a conveyor's incline and rated speed.
   */
  export function rated<Link extends string>(
    props: IAutoMovieMotionFixture.IConveyorProps<Link>,
  ): IAutoMovieMotionFixture.IFailure | null {
    const steepest: number = props.kind === "escalator" ? 35 : 12;
    const incline: IAutoMovieMotionFixture.IFailure | null = range(
      "incline",
      props.incline,
      0,
      steepest,
      "degrees",
      props.incline >= 0 && props.incline <= steepest,
    );
    if (incline !== null) return incline;
    const fastest: number =
      props.kind === "escalator" && props.incline > 30 ? 0.5 : 0.75;
    return (
      range(
        "speed",
        props.speed,
        0,
        fastest,
        "m/s",
        props.speed > 0 && props.speed <= fastest,
      ) ?? range("pitch", props.pitch, 0, null, "m", props.pitch > 0)
    );
  }

  /*
   * A refusal of a value outside its feasible range, or null when it lies in it.
   */
  export function range(
    axis: string,
    value: number,
    minimum: number | null,
    maximum: number | null,
    unit: string,
    admitted: boolean,
  ): IAutoMovieMotionFixture.IFailure | null {
    if (admitted) return null;
    return {
      success: false,
      axis,
      value,
      feasible: {
        type: "range",
        minimum: minimum === -Infinity ? null : minimum,
        maximum,
        unit,
      },
      reason: `${axis} ${value} ${unit} lies outside its feasible range`,
      fix: `give ${axis} within its feasible range`,
    };
  }

  /*
   * A landing index outside the landings.
   */
  export function landing(
    axis: string,
    index: number,
    count: number,
  ): IAutoMovieMotionFixture.IFailure | null {
    return range(
      axis,
      index,
      0,
      count - 1,
      "",
      Number.isInteger(index) && index >= 0 && index < count,
    );
  }

  /*
   * A link the rig lacks, or whose joint is not one of the types its role takes.
   */
  export function joint<Link extends string>(
    entity: IAutoMovieMotionFixture.IConveyorProps<Link>["entity"],
    link: Link,
    axis: string,
    types: readonly string[],
  ): IAutoMovieMotionFixture.IFailure | null {
    const type: string | undefined = entity.rig.bones.find(
      (bone: (typeof entity.rig.bones)[number]): boolean => bone.bone === link,
    )?.joint.type;
    if (type !== undefined && types.includes(type)) return null;
    return {
      success: false,
      axis,
      value: link,
      feasible: null,
      reason:
        type === undefined
          ? `the fixture's rig has no link ${link}`
          : `the link ${link} is a ${type} joint, not ${types.join(" or ")}`,
      fix: `name a ${types.join(" or ")} link of the fixture's rig`,
    };
  }

  export function prismatic<Link extends string>(
    entity: IAutoMovieMotionFixture.IConveyorProps<Link>["entity"],
    link: Link,
    axis: string,
  ): IAutoMovieMotionFixture.IFailure | null {
    return joint(entity, link, axis, ["prismatic"]);
  }

  export function revolute<Link extends string>(
    entity: IAutoMovieMotionFixture.IConveyorProps<Link>["entity"],
    link: Link,
    axis: string,
  ): IAutoMovieMotionFixture.IFailure | null {
    return joint(entity, link, axis, ["revolute"]);
  }

  export function slide<Link extends string>(
    entity: IAutoMovieMotionFixture.IConveyorProps<Link>["entity"],
    link: Link,
    axis: string,
  ): IAutoMovieMotionFixture.IFailure | null {
    return joint(entity, link, axis, ["prismatic", "revolute"]);
  }
}
