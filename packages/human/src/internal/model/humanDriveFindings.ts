import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanJointTable,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";

/** A forward limit never supplies missing evidence for the reverse motor. */
export function humanDriveFindings(
  table: IAutoMovieHumanJointTable,
): IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] {
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  for (const joint of table.joints)
    for (const axis of joint.axes)
      for (const direction of ["positive", "negative"] as const) {
        const limit: IAutoMovieHumanJointTable.ILimit | undefined = axis[direction];
        const unit: "N m" | "N" = axis.unit === "deg" ? "N m" : "N";
        if (limit && limit.unit === unit && Number.isFinite(limit.magnitude) && limit.magnitude > 0 &&
            limit.source.trim() && limit.protocol.trim()) continue;
        errors.push(humanFinding("human.profile", "service",
          ["jointTable", joint.bone, axis.channel, direction],
          `a sourced ${direction} peak in ${unit}`,
          `No applicable ${direction} effort for ${axis.path}.`, axis.path));
      }
  return errors;
}
