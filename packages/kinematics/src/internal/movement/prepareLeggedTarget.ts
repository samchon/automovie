import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionFrameTarget as Target,
} from "@automovie/interface";

export function prepareLeggedTarget(
  target: Target,
  read?: (demand?: Reader.IRequest) => Reader | undefined,
): (time: number) => Frame {
  if (target.type === "world") return () => target.transform;
  if (target.type === "offset") {
    const base = prepareLeggedTarget(target.of, read);
    return (time) => {
      const parent = base(time);
      const result = Rigid.prepareCompose(parent)(target.transform);
      if (target.axes === "world")
        result.position = V.add(parent.position, target.transform.position);
      return result;
    };
  }
  if ((target.type !== "root" && target.type !== "site") || !target.entity ||
      (target.type === "site" && target.along))
    throw new RangeError("A legged target requires a world frame or a named root or site.");
  const id = target.entity;
  const site = target.type === "site" ? target.site : undefined;
  const reader = read?.();
  if (!reader) throw new RangeError("No performance for " + id + ".");
  let projected: Reader | undefined;
  return (filmSecond) => {
    const prop = reader.prop(id, { filmSecond }, site);
    if (prop.success) return prop.value;
    projected ??=
      site ? read?.({ frames: [{ type: "site", performer: id, path: [site] }] }) : reader;
    const sample = projected?.read({ filmSecond });
    const actor = sample?.success &&
      sample.value.performers.find((row) => row.id === id);
    if (actor) {
      if (!site) return actor.root;
      const frame = actor.frames.find(
        (f) => f.type === "site" && f.path.length === 1 && f.path[0] === site,
      );
      if (frame)
        return { position: frame.world.translation, rotation: frame.world.rotation };
    }
    throw new RangeError(
      "No target frame for " + id + " at " + filmSecond + ".",
    );
  };
}
