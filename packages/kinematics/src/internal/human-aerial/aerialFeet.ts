import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBones,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { resolveFrame } from "../human-action/resolveFrame";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IAerialClock } from "./IAerialClock";
import type { IAerialInput } from "./IAerialInput";
import { aerialFoot } from "./aerialFoot";

/** Lay both feet on what a push leaves or a landing takes. */
export function aerialFeet(
  clock: IAerialClock,
  row: Reader.IAction,
  part: Extract<IHumanAction.Part, { type: "flightTakeoff" | "flightLand" }>,
  rig: IRig,
  bones: IAutoMovieResolvedBones,
  station?: IAerialInput["station"],
): Result<{
  readonly support: Reader.IContact["support"];
  readonly feet: readonly NonNullable<ReturnType<typeof aerialFoot>>[];
}, Finding, null> {
  const fail = (field: string, reason: string) =>
    motionFailure("motion.aerial", "reference", row.action, "a measured foot on a placed surface", reason, ["props", field]);
  const push = part.type === "flightTakeoff" ? part.props : undefined;
  const land = part.type === "flightLand" ? part.props : undefined;
  const root: Frame = push ? clock.entry : clock.exit;
  const support = push?.support ?? land?.on ?? { kind: "ground" as const, height: root.position.y };
  const placed = support.kind === "prop" ? station?.(support.subject, support.point) : support.frame;
  if (support.kind === "prop" && !placed) return fail("on", "The surface under the feet has no frame.");
  const plane: Frame = placed ?? (land && clock.land) ?? { position: { x: 0, z: 0,
    y: support.kind === "ground" ? support.height ?? 0 : root.position.y }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const travel = push ? V.subtract(clock.origin, root.position) : { x: 0, y: 0, z: 0 };
  const feet = [];
  for (const side of ["left", "right"] as const) {
    const target = land?.target?.[side];
    const mark = target && resolveFrame({ id: row.performer, root, bones, frames: [] }, target, (id, site) => {
      const value = station?.(id, site);
      return value ? { success: true, value } : fail("target", "The mark of a landing foot has no frame.");
    });
    if (mark && !mark.success) return mark;
    const foot = aerialFoot(rig, bones, side, root, mark ? { frame: mark.value, mark: true } : { frame: plane, mark: false },
      travel, push?.heel);
    if (!foot) return fail("feet", "The leg has no measured chain or sole.");
    feet.push(foot);
  }
  return { success: true, value: { support, feet } };
}
