import type {
  IAutoMovieMotionCurve,
  IAutoMovieMotionHold,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Check units and coordinates without reading the eventual time bindings. */
export function admitMotionTrack(
  command: IAutoMovieMotionCurve | IAutoMovieMotionHold,
  report: (field: string, value: unknown, reason: string, fix: string) => void,
): void {
  const path: string = command.type === "curve" ? "keys" : "constant";
  const data: IAutoMovieMotionCurve["keys"] | IAutoMovieMotionHold["constant"] = command.type === "curve"
    ? command.keys
    : command.constant;
  const channel: (typeof data)["channel"] = data.channel;
  if (channel.type !== data.type)
    report(`${path}.channel.type`, channel.type, "The channel and values have different quantities.",
      "Use one quantity throughout this track.");
  function named(field: string, value: string): void {
    if (value.length === 0)
      report(`${path}.channel.${field}`, value, "An empty name cannot identify a track.",
        "Name the entity, component and any required frame.");
  }
  named("entity", channel.entity);
  named("name", channel.name);
  if (channel.type === "joint" || channel.type === "position")
    named("frame", channel.frame);
  if (channel.type === "rotation" || channel.type === "transform") {
    named("fromFrame", channel.fromFrame);
    named("toFrame", channel.toFrame);
  }
  function finite(field: string, value: number): void {
    if (!Number.isFinite(value))
      report(`${path}.${field}`, value, "The coordinate is not finite.", "Supply a finite coordinate.");
  }
  function position(field: string, value: IAutoMovieVector3): void {
    finite(`${field}.x`, value.x);
    finite(`${field}.y`, value.y);
    finite(`${field}.z`, value.z);
  }
  function rotation(field: string, value: IAutoMovieQuaternion): void {
    // Match the unit quaternion premise of IAutoMovieRigidTransform.
    if (!(Math.abs(Math.hypot(value.x, value.y, value.z, value.w) - 1) <= 1e-6))
      report(`${path}.${field}`, value, "The orientation is not a unit quaternion.",
        "Normalize the orientation in its declared frames.");
  }
  const fields: readonly string[] = "from" in data ? ["from", "to"] : ["value"];
  for (const [i, field] of fields.entries()) {
    switch (data.type) {
      case "scalar":
        finite(
          field,
          "value" in data ? data.value : i === 0 ? data.from : data.to,
        );
        break;
      case "joint": {
        const angles: readonly [number, number, number] = "value" in data
          ? data.value
          : i === 0
            ? data.from
            : data.to;
        for (const [axis, angle] of angles.entries())
          finite(`${field}[${axis}]`, angle);
        break;
      }
      case "position":
        position(
          field,
          "value" in data ? data.value : i === 0 ? data.from : data.to,
        );
        break;
      case "rotation":
        rotation(
          field,
          "value" in data ? data.value : i === 0 ? data.from : data.to,
        );
        break;
      case "transform": {
        const transform: IAutoMovieRigidTransform = "value" in data
          ? data.value
          : i === 0
            ? data.from
            : data.to;
        position(`${field}.position`, transform.position);
        rotation(`${field}.rotation`, transform.rotation);
        break;
      }
    }
  }
}
