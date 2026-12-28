import type {
  IAutoMovieModelProducts,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { compose } from "../rigid-transforms/transform/compose";
import { rotateVector } from "../rotation/quaternion";
import { cross, length, normalize, subtract } from "../vectors/vector3";
import type { ContentDemand } from "./ContentDemand";
import type { IContentAsk } from "./IContentAsk";
import type { IModelRecord } from "./IModelRecord";
import type { ModelIssues } from "./ModelIssues";
import { modelDrivers } from "./modelDrivers";
import { restExtent } from "./restExtent";

/** Compute a product that reads no id, name or look of the model. A direction of another length than one is told and read as a direction. */
export function contentProduct(
  ask: IContentAsk, issues: ModelIssues,
): IAutoMovieModelProducts[ContentDemand["type"]] {
  switch (ask.type) {
    case "restExtent":
      return restExtent(ask.content.parts);
    case "restLinks":
      return ask.content.root && Object.fromEntries([
        [ask.content.root.id, ask.content.root.frame],
        ...[...placed(ask.content.joints)].map((
          [id, { translation, rotation }],
        ) =>
          [id, { position: translation, rotation }]),
      ]);
    case "drivenParts":
      return modelDrivers(ask.content);
    case "moment": {
      const size: number = length(ask.demand.direction);
      if (!(Math.abs(size - 1) <= UNIT_TOLERANCE)) issues.warnings.push({
        ...familyFinding("model.product", "range", ["direction"], size,
          "The direction of an axis has length one, so this one is taken at that length.", "Give a direction of length one."),
        severity: "warning",
      });
      return moment(
        ask.content.moments,
        Object.keys(ask.content.moments),
        ask.demand.point,
        ask.demand.direction,
      );
    }
    case "jointMoment":
    case "jointResistance": {
      const { content, demand } = ask;
      const joint = content.joints.find((j) => j.id === demand.joint);
      const axis = joint?.axes.find((a) => a.channel === demand.channel);
      if (!joint || axis?.unit !== "deg")
        throw new RangeError("Select a rotating joint axis");
      const frame: IAutoMovieTransform = placedJoint(content.joints, joint.id);
      const direction: IAutoMovieVector3 = rotateVector(
        frame.rotation,
        axis.direction,
      );
      const inertia: number = moment(
        content.moments,
        modelDrivers(content, joint.id)[joint.id]!,
        frame.translation,
        direction,
      );
      if (ask.type === "jointMoment") return inertia;
      const { site: id, force } = ask.demand;
      const site = ask.content.affordances.find((a) => a.id === id);
      if (!site || force < 0)
        throw new RangeError("Missing pull site or invalid tangential force");
      const radius: number = length(
        cross(direction, subtract(site.frame.translation, frame.translation)),
      );
      const frictionTorque: number = radius * force;
      // Multiplying moment arm by tangential force can overflow to Infinity.
      if (radius <= 0 || Math.abs(frictionTorque) === Infinity)
        throw new RangeError("Invalid pull arm or torque");
      return { inertia, frictionTorque };
    }
  }

  /** Frame of a single joint at rest, composing only its ancestor chain. */
  function placedJoint(
    joints: readonly Pick<IModelRecord["joints"][number], "id" | "parent" | "rest">[],
    targetId: string,
  ): IAutoMovieTransform {
    type JointRef = Pick<IModelRecord["joints"][number], "id" | "parent" | "rest">;
    const byId: Map<string, JointRef> = new Map();
    for (const entry of joints) byId.set(entry.id, entry);
    const chain: IAutoMovieTransform[] = [];
    let current: string | null = targetId;
    while (current !== null) {
      const entry: JointRef = byId.get(current)!;
      chain.push(entry.rest);
      current = entry.parent;
    }
    let frame: IAutoMovieTransform = chain[chain.length - 1]!;
    for (let i: number = chain.length - 2; i >= 0; --i)
      frame = compose(frame, chain[i]!);
    return frame;
  }

  /** Frame of each joint at rest, in the model. */
  function placed(
    joints: readonly Pick<IModelRecord["joints"][number], "id" | "parent" | "rest">[],
  ): ReadonlyMap<string, IAutoMovieTransform> {
    const frames: Map<string, IAutoMovieTransform> = new Map();
    for (const { id, parent, rest } of joints)
      frames.set(id, parent === null ? rest : compose(frames.get(parent)!, rest));
    return frames;
  }

  function moment(
    moments: IModelRecord["moments"], ids: readonly string[], point: IAutoMovieVector3, along: IAutoMovieVector3,
  ): number {
    const direction: IAutoMovieVector3 = normalize(along);
    if (!length(direction)) throw new RangeError("An axis needs a direction");
    const rows = ids.filter((id: string): boolean => Object.hasOwn(moments, id)).map(
      (id) => moments[id]!,
    );
    if (!rows.length) throw new RangeError("No measured mass on this axis");
    const tensor: number[][] = preparePhysicalInertiaTensor(rows)(rows, point);
    const vector: number[] = [direction.x, direction.y, direction.z];
    let value: number = 0;
    for (const [i, row] of tensor.entries())
      for (const [j, element] of row.entries())
        value +=
        vector[i]! * element * vector[j]!;
    // Projected inertia quadratic form can overflow to Infinity.
    if (Math.abs(value) === Infinity || value < 0)
      throw new RangeError("Invalid projected inertia");
    return value;
  }
}
