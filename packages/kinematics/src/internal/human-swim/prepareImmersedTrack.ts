import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import { surfaceStroke } from "./surfaceStroke";

/**
 * Prepare a fixed-duration passive immersion or single immersed breaststroke
 * on a level water plane with no rigid contact support.
 */
export function prepareImmersedTrack(
  { row }: IHumanAction,
  { props }: Extract<IHumanAction.Part, { type: "immersed" }>,
  rig: IRig,
  entry: Frame,
  times: ReadonlyMap<string, number>,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const fail = (kind: string, reason: string, axis: string = row.action) =>
    motionFailure(
      "motion.swim",
      kind,
      axis,
      "a measured immersed body on an ordered water interval",
      reason,
    );
  if (!rig.resolve || !rig.skeleton)
    return fail("reference", "The immersed swimmer has no articulated reference pose.");
  const start: number | undefined = times.get(props.start);
  const end: number | undefined = times.get(props.end);
  if (start === undefined || end === undefined || start >= end)
    return fail("timing", "The immersion window requires ordered start and end instants.");
  const density: number = props.water.density ?? 1000;
  if (density <= 0)
    return fail("parameter", "Water density must be positive.", "density");
  if (props.speed !== undefined && props.speed < 0)
    return fail("parameter", "Immersed speed cannot be negative.", "speed");

  const strokeName: "breaststroke" | "float" =
    props.stroke === "breaststroke" ? "breaststroke" : "float";
  const stroke = surfaceStroke(strokeName)!;
  const origin = { ...entry.position, y: props.water.surface };
  const rotation = Q.multiply(
    entry.rotation,
    Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(stroke.pitchDeg),
  );
  const duration: number = end - start;
  const zero = { x: 0, y: 0, z: 0 };

  return {
    success: true,
    value: {
      contacts: [],
      footfalls: [],
      airborne: [{ start, end }],
      knots: [start, end],
      at(time: number) {
        const u: number = Math.min(1, Math.max(0, (time - start) / duration));
        const phase: number = u <= 0 || u >= 1 ? 0 : 2 * Math.PI * u;
        return {
          root: { position: { ...origin }, rotation: { ...rotation } },
          velocity: zero,
          angularVelocity: { ...zero },
          limbs: {},
          joints: stroke.joints(phase),
        };
      },
    },
  };
}
