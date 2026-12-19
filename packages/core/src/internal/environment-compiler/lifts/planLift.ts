import type {
  IAutoMovieAffordance,
  IAutoMovieEnvironmentLift,
  IAutoMovieErrorRange,
  IAutoMoviePlanarPoint,
  IAutoMovieSubjectBox,
  IAutoMovieTransform,
} from "@automovie/interface";

import { compose } from "../../rigid-transforms/transform/compose";
import { of } from "../../rigid-transforms/transform/of";
import { identity } from "../../rotation/quaternion/identity";
import { unionSubjectBoxes } from "../../shot-framing/unionSubjectBoxes";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentModel } from "../IEnvironmentModel";
import { admitEnvironmentFinish } from "../admitEnvironmentFinish";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import type { IBuildingFill } from "../buildings/IBuildingFill";
import { passBuildingFill } from "../buildings/passBuildingFill";
import { measureEnvironmentGap } from "../measureEnvironmentGap";
import type { ILiftCar } from "./ILiftCar";
import type { ILiftLevel } from "./ILiftLevel";
import type { ILiftPlan } from "./ILiftPlan";
import { boxLiftParts } from "./boxLiftParts";
import { readLiftCar } from "./readLiftCar";

/**
 * Size a lift from its car, its landing doors and the stated distances.
 *
 * Ports the order of `buildLiftEnvironment` of automovie `aae68a6b2c`
 * (`lift-construction/buildLiftEnvironment.ts`): car, gap, landing doors in the
 * shaft, wall, landing. That one read a single car family by the names of its
 * parts; here every size is a stated number or the extent of a model.
 *
 * @param content The lift.
 * @param level What it builds at every stop, or `null` after its findings; the
 *   car and the gap are still checked then.
 * @param context Reads the models and takes the findings.
 * @returns The plan, or `null` after its findings.
 */
export function planLift(
  content: IAutoMovieEnvironmentLift,
  level: ILiftLevel | null,
  context: IEnvironmentDraftContext,
): ILiftPlan | null {
  let refused: boolean = false;
  const report = (finding: IEnvironmentFinding): void => {
    refused = true;
    context.report(finding);
  };
  const { landing, shaft, wall } = content;
  if (landing !== undefined) {
    for (const name of ["width", "depth"] as const) {
      const value: number | undefined = landing[name];
      if (value !== undefined)
        admitEnvironmentNumber(
          `landing.${name}`,
          value,
          { ...LENGTH, open: "minimum" },
          report,
        );
    }
    admitEnvironmentFinish(landing.finish, "landing.finish", report);
  }
  if (shaft !== undefined) {
    for (const name of ["clearance", "pit", "overhead"] as const)
      admitEnvironmentNumber(`shaft.${name}`, shaft[name], LENGTH, report);
    admitEnvironmentFinish(shaft.finish, "shaft.finish", report);
  }
  const car: ILiftCar | null = readLiftCar(content.car, {
    model: context.model,
    report,
  });
  admitGap();
  if (refused || car === null || level === null) return null;
  const { doors, spacing } = level;
  if (doors.frame === null || doors.clear === null) return null;

  const { clear } = doors;
  const boxes: IAutoMovieSubjectBox[] = boxLiftParts(
    doors.frame,
    doors.leaves,
    doors.states,
  );
  // How far the doors reach behind the wall's inner face.
  const whole: IAutoMovieSubjectBox = unionSubjectBoxes(boxes)!;
  admitDoors(doors, clear, whole);
  const deep: number = -wall / 2 - whole.min.z;
  const reach: number = deep > ENVIRONMENT_TOUCH ? deep : 0;
  const inner: number = content.gap + reach;
  const outer: number = inner + wall;
  const way: IBuildingFill.IClear | null = admitWay(car, clear);
  const housed: ILiftPlan.IShaft | null = planShaft(
    car,
    doors,
    boxes.filter(({ min }): boolean => min.z < -wall / 2 - ENVIRONMENT_TOUCH),
    reach,
  );
  const across: number | null = planLanding(clear, housed);
  const call: ILiftPlan.ICall | null = planCall(doors, outer, housed);
  return refused || way === null
    ? null
    : {
        content,
        car,
        doors,
        clear,
        way,
        inner,
        middle: inner + wall / 2,
        outer,
        end: landing === undefined ? outer : content.gap + landing.depth,
        across,
        spacing,
        shaft: housed,
        call,
      };

  /** The gap holds what the car reaches past its sill. */
  function admitGap(): void {
    const least: number = car === null ? 0 : car.box.max.z;
    admitEnvironmentNumber(
      "gap",
      content.gap,
      least > 0
        ? { ...LENGTH, minimum: least - ENVIRONMENT_TOUCH }
        : { ...LENGTH, open: "minimum" },
      report,
    );
  }

  /** The landing doors open leave their whole depth free, also in the shaft. */
  function admitDoors(
    { leaves, states }: IBuildingFill,
    way: IBuildingFill.IClear,
    { min, max }: IAutoMovieSubjectBox,
  ): void {
    const open = states.find(({ id }): boolean => id === "open");
    if (
      open === undefined ||
      passBuildingFill(
        leaves,
        open.panels,
        way,
        2 * Math.max(wall / 2, -min.z, max.z),
      )
    )
      return;
    report({
      kind: "parameter",
      axis: "doors.joints",
      value: content.doors.joints,
      reason: "a leaf still stands in the clear passage with every joint open",
      fix: "let the joints travel until the passage is free, or state a narrower aperture",
    });
  }

  /**
   * The landing's width: the stated one, or one that covers the shaft and its
   * walls as the landing of `buildLiftEnvironment` of automovie `aae68a6b2c` was
   * as wide as its shaft. Its depth reaches past the front wall.
   */
  function planLanding(
    { center, width }: IBuildingFill.IClear,
    housing: ILiftPlan.IShaft | null,
  ): number | null {
    if (landing === undefined) return null;
    admitEnvironmentNumber(
      "landing.depth",
      landing.depth,
      { ...LENGTH, minimum: outer - content.gap, open: "minimum" },
      report,
    );
    const across: number | undefined =
      landing.width ??
      (housing === null
        ? undefined
        : 2 * Math.max(wall - housing.left, housing.right + wall));
    if (across === undefined) {
      report({
        kind: "parameter",
        axis: "landing.width",
        value: null,
        reason: "a lift with no shaft has nothing to size its landing by",
        fix: "state the landing's width",
      });
      return null;
    }
    admitEnvironmentNumber(
      "landing.width",
      across,
      {
        ...LENGTH,
        minimum: 2 * Math.abs(center) + width - ENVIRONMENT_TOUCH,
      },
      report,
    );
    return across;
  }

  /** What the doorways of the car and the landing leave free together. */
  function admitWay(
    { clear: entrance, leaves, states, box }: ILiftCar,
    landed: IBuildingFill.IClear,
  ): IBuildingFill.IClear | null {
    if (
      !passBuildingFill(
        leaves,
        states.open.panels,
        entrance,
        2 * Math.max(-box.min.z, box.max.z, 0),
      )
    )
      report({
        kind: "parameter",
        axis: "car.joints",
        value: content.car.joints,
        reason:
          "a leaf of the car still stands in its clear passage with every joint open",
        fix: "let the joints travel until the passage is free, or state a narrower aperture",
      });
    const left: number = Math.max(
      landed.center - landed.width / 2,
      -entrance.width / 2,
    );
    const right: number = Math.min(
      landed.center + landed.width / 2,
      entrance.width / 2,
    );
    const foot: number = Math.max(landed.foot, entrance.foot);
    const head: number = Math.min(
      landed.foot + landed.height,
      entrance.foot + entrance.height,
    );
    if (right > left && head > foot)
      return {
        center: (left + right) / 2,
        foot,
        width: right - left,
        height: head - foot,
      };
    report({
      kind: "affordance",
      axis: "doors.aperture",
      value: content.doors.aperture,
      reason: "the landing doors' clear passage lies beside the car's",
      fix: "put both passages before each other",
    });
    return null;
  }

  function planShaft(
    { box }: ILiftCar,
    { width, height }: IBuildingFill,
    behind: readonly IAutoMovieSubjectBox[],
    nosing: number,
  ): ILiftPlan.IShaft | null {
    if (shaft === undefined) return null;
    const { clearance, pit, overhead } = shaft;
    // What hangs into the shaft below a stop, and what stands in it above one.
    const below: number = Math.max(
      -box.min.y,
      nosing > 0 ? (landing?.thickness ?? 0) : 0,
    );
    const above: number = Math.max(
      height,
      ...behind.map(({ max }): number => max.y),
    );
    admitEnvironmentNumber(
      "shaft.pit",
      pit,
      { ...LENGTH, minimum: Math.max(0, below - ENVIRONMENT_TOUCH) },
      report,
    );
    admitEnvironmentNumber(
      "shaft.overhead",
      overhead,
      {
        ...LENGTH,
        minimum: Math.max(0, above - box.max.y - ENVIRONMENT_TOUCH),
      },
      report,
    );
    return {
      left: Math.min(
        box.min.x - clearance,
        -width / 2,
        ...behind.map(({ min }): number => min.x),
      ),
      right: Math.max(
        box.max.x + clearance,
        width / 2,
        ...behind.map(({ max }): number => max.x),
      ),
      back: box.min.z - clearance,
      bottom: -pit,
      top: box.max.y + overhead,
    };
  }

  function planCall(
    { width, height }: IBuildingFill,
    face: number,
    housing: ILiftPlan.IShaft | null,
  ): ILiftPlan.ICall | null {
    if (content.call === undefined) return null;
    const { y, press } = content.call;
    const stated: Record<string, number> =
      content.call.x === undefined ? { y } : { x: content.call.x, y };
    const placed: boolean[] = Object.entries(stated).map(
      ([name, value]): boolean =>
        admitEnvironmentNumber(
          `call.${name}`,
          value,
          { minimum: null, maximum: null, unit: "m" },
          report,
        ),
    );
    if (content.call.x === undefined && housing === null)
      report({
        kind: "parameter",
        axis: "call.x",
        value: null,
        reason: "a lift with no shaft has no front wall to place the plate on",
        fix: "state where the plate stands along +X",
      });
    const read: IEnvironmentModel | null = context.model(
      content.call.model,
      "call.model",
    );
    if (read === null) {
      refused = true;
      return null;
    }
    const { model, bounds } = read;
    const site: IAutoMovieAffordance | undefined = model.affordances?.find(
      ({ id }): boolean => id === press,
    );
    if (site === undefined)
      report({
        kind: "affordance",
        axis: "call.press",
        value: press,
        reason: `the call plate has no joint or site "${press}"`,
        fix: "name what a finger presses",
        feasible: {
          kind: "alternatives",
          values: (model.affordances ?? []).map(({ id }): string => id),
        },
      });
    if (bounds === null) {
      report({
        kind: "parameter",
        axis: "call.model",
        value: model.id,
        reason: "the call plate has no measured part",
        fix: "give it parts or a proxy",
      });
      return null;
    }
    if (bounds.min.z < -ENVIRONMENT_TOUCH)
      report({
        kind: "parameter",
        axis: "call.model",
        value: -bounds.min.z,
        reason: `the plate reaches ${-bounds.min.z} m behind its origin, into the wall`,
        fix: "put the model's origin at the middle of the plate's back",
      });
    if (site === undefined || placed.includes(false)) return null;
    // Midway between the doors and the front wall's end, as `landingPanelX =
    // (shaftWidth + doorWidth) / 4` of pascalorg/editor `d1a23f1`
    // (`packages/nodes/src/elevator/renderer.tsx`, MIT, Copyright (c) 2026
    // Pascal Group Inc.) centres the landing call panel on the jamb between
    // `doorWidth / 2` and `shaftWidth / 2`, the front wall's end there.
    const x: number | undefined =
      content.call.x ??
      (housing === null
        ? undefined
        : (width / 2 + housing.right + wall) / 2 -
          (bounds.min.x + bounds.max.x) / 2);
    if (x === undefined) return null;
    const plate: IAutoMoviePlanarPoint[] = rectangle(
      x + bounds.min.x,
      x + bounds.max.x,
      y + bounds.min.y,
      y + bounds.max.y,
    );
    const gap: number = measureEnvironmentGap(
      plate,
      rectangle(-width / 2, width / 2, 0, height),
    );
    if (gap < -ENVIRONMENT_TOUCH)
      report({
        kind: "parameter",
        axis: "call.x",
        value: x,
        reason: `the plate overlaps the hole of the landing doors by ${-gap} m`,
        fix: "move the plate beside the doors",
      });
    if (housing !== null) {
      const over: number = Math.max(
        housing.left - wall - (x + bounds.min.x),
        x + bounds.max.x - (housing.right + wall),
      );
      if (over > ENVIRONMENT_TOUCH)
        report({
          kind: "parameter",
          axis: "call.x",
          value: x,
          reason: `the plate reaches ${over} m past the front wall`,
          fix: "move the plate onto the wall",
        });
    }
    const frame: IAutoMovieTransform = of({ x, y, z: face }, identity());
    return { model, frame, press: compose(frame, site.frame) };
  }
}

/** A length that is zero or more. */
const LENGTH: Omit<IAutoMovieErrorRange, "kind"> = {
  minimum: 0,
  maximum: null,
  unit: "m",
};

function rectangle(
  left: number,
  right: number,
  bottom: number,
  top: number,
): IAutoMoviePlanarPoint[] {
  return [
    { x: left, y: bottom },
    { x: right, y: bottom },
    { x: right, y: top },
    { x: left, y: top },
  ];
}
