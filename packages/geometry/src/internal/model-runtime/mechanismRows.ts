import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceCoupling,
  IAutoMovieModelCoupling,
  IAutoMovieModelCouplingPickup,
  IAutoMovieModelCouplingStroke,
  IAutoMovieModelLine,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IJointTraits } from "../affordance-admission/IJointTraits";
import { affordanceTravelRange } from "../affordance-admission/affordanceTravelRange";
import { jointTraits } from "../affordance-admission/jointTraits";
import { prepareCrankSliderTravel } from "../articulated-rig/prepareCrankSliderTravel";
import { axis } from "../rigid-transforms/transform";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { dot, subtract } from "../vectors/vector3";
import type { ILineDrive } from "./ILineDrive";
import { lineTransmission } from "./lineTransmission";
import { modelPartName } from "./modelPartName";
import type { placeModel } from "./placeModel";

/** Measure the travel on the side whose range the mechanism determines. */
export function mechanismRows(
  spec: Exclude<IAutoMovieModelCoupling,
    IAutoMovieAffordanceCoupling | IAutoMovieModelCouplingStroke | IAutoMovieModelCouplingPickup>,
  leader: IAutoMovieAffordance, follower: IAutoMovieAffordance, layout: ReturnType<typeof placeModel>,
  owners: ReadonlyMap<string, string>, drives: Map<string, ILineDrive>,
): IAutoMovieAffordanceCoupling.IPoint[] {
  const { anchor } = layout;
  const leading: IJointTraits | undefined = jointTraits(leader.kind);
  const driven: IJointTraits | undefined = jointTraits(follower.kind);
  if (!leading || leading.turns !== (spec.type === "ackermann"))
    throw new RangeError(`A ${spec.type === "ackermann" ? "turning" : "sliding"} leader is required at ${spec.id}`);
  if (!driven?.turns)
    throw new RangeError(`A turning follower is required at ${follower.id}`);
  const direction = rotateVector(leader.frame.rotation, leading.way);
  const hinge = rotateVector(follower.frame.rotation, driven.way);
  const pivot = follower.frame.translation;
  switch (spec.type) {
    case "ackermann": {
      // PhysX f87feb8a733d VhSteeringFunctions.cpp. Measure signed offset from
      // the axle centre and eliminate the division by tan at straight ahead.
      const { wheelbase, offset, ratio, step } = spec;
      if (ratio <= 0 || wheelbase <= 0 || step <= 0 ||
        leader.travel === undefined || Math.max(leader.travel, leader.reverse ?? 0) / ratio >= 90)
        throw new RangeError("Invalid range of the steering joint or axle geometry");
      return samples(leader, step * ratio).map((value) => {
        const a = value / ratio * (Math.PI / 180);
        const dx = wheelbase * Math.cos(a) - offset * Math.sin(a);
        if (dx <= 0)
          throw new RangeError("The steering centre would cross a road wheel");
        return {
          leader: value,
          follower: Math.atan2(wheelbase * Math.sin(a), dx) * (180 / Math.PI),
        };
      });
    }
    case "slider-crank": {
      // MuJoCo 8de9b4e4e3 engine_core_smooth.c slidercrank transmission.
      // Rationalize both displacements near zero to preserve small opening steps.
      const { crank, rod } = spec;
      if (crank <= 0 || rod <= 0 || follower.reverse || !follower.travel || follower.travel > 180 ||
        (follower.travel >= 90 &&
          crank >= rod)) throw new RangeError("Invalid crank or rod travel");
      const slide = prepareCrankSliderTravel(crank, rod, 0);
      return samples(follower, spec.step).map((angle) => ({
        leader: 0 - slide(angle * (Math.PI / 180)),
        follower: angle,
      }));
    }
    case "level": {
      if (owners.get(modelPartName(spec.point.part)!) !== follower.id ||
        owners.get(modelPartName(spec.against.part)!) !== leader.id)
        throw new RangeError("The resting points must ride the hinge and its slider");
      const point = anchor(spec.point).translation;
      const against = anchor(spec.against).translation;
      const arm = subtract(point, pivot);
      const turn = prepareAxisAngle(hinge);
      // The rest equality can lose one rounding at each transform and subtraction.
      const scale = Math.max(
        Math.abs(point.y),
        Math.abs(against.y),
        Math.abs(pivot.y),
        Math.abs(arm.y),
      );
      if (
        Math.abs(point.y - against.y) > 8 * Number.EPSILON * scale ||
        !direction.y
      )
        throw new RangeError("The two points must rest at one height on a rising drive");
      const rows = samples(follower, spec.step).map((angle) => ({
        leader: angle === 0
          ? 0
          : (rotateVector(turn(angle), arm).y - arm.y) / direction.y,
        follower: angle,
      }));
      return rows[0]!.leader > rows.at(-1)!.leader ? rows.reverse() : rows;
    }
    case "passing": {
      if (owners.get(modelPartName(spec.point.part)!) !== leader.id)
        throw new RangeError("The passing point must ride the slider");
      const plane = anchor(spec.plane);
      const normal = axis(plane, "y");
      const point = anchor(spec.point).translation;
      const start = dot(normal, subtract(plane.translation, point)) /
        dot(normal, direction);
      const end = leader.travel;
      const full = follower.travel;
      if (spec.over <= 0 || !end || !full || full <= 0 || start < 0 || start >= end ||
        leader.reverse || follower.reverse) throw new RangeError("A passing drive must cross the plane within its stroke");
      const finish = Math.min(end, start + spec.over);
      const rows = [{ leader: 0, follower: 0 }];
      if (start > 0) rows.push({ leader: start, follower: 0 });
      rows.push({ leader: finish, follower: full });
      if (finish < end) rows.push({ leader: end, follower: full });
      return rows;
    }
    case "line": {
      const line = layout.input.lines.find((x) => x.id === spec.line);
      // The table may miss the line's length by half of what it measures across.
      const reach = line?.section ? line.section.thickness / 2 : line?.radius;
      if (
        !line ||
        leader.reverse ||
        !leader.travel ||
        reach === undefined ||
        reach <= 0
      )
        throw new RangeError(`Missing line or incompatible stroke at ${spec.line}`);
      const tips = [line.from, line.to];
      const { rows, drive } = lineTransmission(
        hinge,
        subtract(end(follower.id), pivot),
        subtract(end(leader.id), pivot),
        direction,
        leader.travel,
        reach,
        line.length,
      );
      // The reversible table must remain its own inverse in both directions.
      if (!spec.reversible) drives.set(follower.id, drive);
      return rows;

      function end(id: string): IAutoMovieVector3 {
        const at = tips.find(
          (e: IAutoMovieModelLine.IEnd) => owners.get(modelPartName(e.part)!) === id,
        );
        if (!at || at.overhang)
          throw new RangeError(`Line endpoint must ride ${id}`);
        return anchor(at).translation;
      }
    }
  }

  function samples(joint: IAutoMovieAffordance, step: number): number[] {
    const end = joint.travel;
    const reverse = 0 - (affordanceTravelRange(joint).minimum ?? 0);
    if (end === undefined || step <= 0 ||
      Math.ceil(end / step) + Math.ceil(reverse / step) + 1 > 0xffffffff)
      throw new RangeError(`Missing or unrepresentable steps at ${joint.id}`);
    const values: number[] = [];
    if (reverse > 0) values.push(-reverse);
    for (let i = Math.ceil(reverse / step) -
      1; i > 0; --i)
      if (
      i * step <
      reverse
    )
      values.push(-i * step);
    values.push(0);
    for (let i = 1; i * step < end; ++i) values.push(i * step);
    if (end > 0) values.push(end);
    return values;
  }
}
