import type {
  AutoMovieHumanJointName,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanBindBone,
  IAutoMovieHumanInput,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";
import { humanObservationFrame } from "./humanObservationFrame";
import type { humanRings } from "./humanRings";
import { humanPolygonMesh } from "./humanPolygonMesh";

/** Read the registered T stations and calipers before any ring or mesh work. */
export function humanPolygonBind(
  rig: IAutoMovieHumanSharedSkeleton,
  observations: readonly IAutoMovieHumanInput.IObservation[],
): IAutoMovieResult<readonly IAutoMovieHumanBindBone[], IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const measured: Map<AutoMovieHumanJointName, IAutoMovieHumanInput.IObservation> = new Map();
  for (const item of observations) if (item.posture === "T") measured.set(item.joint, item);
  const parents: Map<AutoMovieHumanJointName, AutoMovieHumanJointName | null> = new Map();
  for (const bone of rig.bones) parents.set(bone.bone, bone.parent);
  const bones: IAutoMovieHumanBindBone[] = [];
  const errors: ReturnType<typeof humanFinding>[] = [];
  for (const line of rig.centerlines)
    for (const [i, station] of line.stations.entries())
      for (const joint of station.joints) {
        const item: IAutoMovieHumanInput.IObservation | undefined = measured.get(joint);
        const next: IAutoMovieHumanSharedSkeleton.IStation | undefined = line.stations[i + 1];
        if (!item || !next || !positive(item.radius) ||
            (["hips", "spine", "chest"].includes(joint) && !item.section) ||
            (item.section && (!positive(item.section.depth) || !positive(item.section.breadth) ||
              (item.section.height !== undefined && !Number.isFinite(item.section.height)))) ||
            (item.foot && [item.foot.heel, item.foot.heelMiddle, item.foot.ballMiddle].some(
              (p) => !Number.isFinite(Math.hypot(p.x, p.y, p.z)))) ||
            (joint.endsWith("Hand") && !positive(item.wristRadius)) ||
            (joint.endsWith("Foot") && !item.foot) ||
            (item.foot && (!positive(item.foot.heelBreadth) || !positive(item.foot.ballBreadth)))) {
          errors.push(humanFinding("human.polygonBind", "unsupported", ["observations"],
            "a positive radius and applicable trunk, wrist or foot measurements", `Incomplete T section for ${joint}.`));
          continue;
        }
        const frame = humanObservationFrame(item.frame);
        if (!frame) {
          errors.push(humanFinding("human.polygonBind", "unsupported", ["observations"],
            "left-up-forward-m or forward-up-left-mm", `Unknown observation frame on ${joint}.`));
          continue;
        }
        const unit: number = frame.unitsPerMetre;
        const section: IAutoMovieHumanInput.ISection | undefined = item.section;
        const foot: IAutoMovieHumanInput.IFoot | undefined = item.foot;
        const point = frame.ring;
        bones.push({
          bone: joint, parent: parents.get(joint)!, position: human(station.position),
          tip: next.joints.length === 0 && next.id.endsWith("End") ? human(next.position) : null,
          radius: item.radius / unit,
          ...(section ? { section: {
            depth: section.depth / unit, breadth: section.breadth / unit,
            ...(section.height === undefined ? {} : { height: section.height / unit }),
          } } : {}),
          ...(item.wristRadius === undefined ? {} : { wristRadius: item.wristRadius / unit }),
          ...(foot ? {
            heel: point(foot.heel), heelMiddle: point(foot.heelMiddle), ballMiddle: point(foot.ballMiddle),
            heelBreadth: foot.heelBreadth / unit, ballBreadth: foot.ballBreadth / unit,
          } : {}),
        });
      }
  if (errors.length) return { success: false, value: null, errors };
  return { success: true, value: bones };
}

/** Triangulate the same sections used for the display and collision drawing. */
export function humanPolygon(
  resolved: ReturnType<typeof humanRings>,
): IAutoMovieResult<IAutoMovieModel, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  if (!resolved.success) return resolved;
  const parts: IAutoMovieModelPart[] = [];
  try {
    for (const module of resolved.value.modules)
      parts.push({
        id: module.bone, name: module.bone, material: null, attachedBone: null, transform: null,
        geometry: { type: "mesh", mesh: humanPolygonMesh(module) },
      });
  } catch (error) {
    return { success: false, value: null, errors: [humanFinding("human.polygon", "uncertain", ["observations"],
      "ordered nondegenerate ring sections", error instanceof Error ? error.message : "Cannot build the rest modules.")] };
  }
  return { success: true, value: {
    id: "human", name: "human", origin: "generated", parts, materials: [], skeleton: null, body: null, asset: null,
  } };
}

type Triple = [number, number, number];

function human(v: IAutoMovieVector3): Triple {
  return [v.z, v.y, v.x];
}

function positive(value: number | undefined): value is number {
  return value !== undefined && Number.isFinite(value) && value > 0;
}
