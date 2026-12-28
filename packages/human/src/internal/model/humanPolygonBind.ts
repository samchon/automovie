import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  IAutoMovieCompilerRegistry,
  IAutoMovieFigureBone,
  IAutoMovieHumanInput,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BOUND_MEASURES } from "./HUMAN_BOUND_MEASURES";
import { humanFinding } from "./humanFinding";
import { humanObservationFrame } from "./humanObservationFrame";

/** Read the registered T stations and calipers before any ring or mesh work. */
export function humanPolygonBind(
  rig: IAutoMovieHumanSharedSkeleton,
  observations: readonly IAutoMovieHumanInput.IObservation[],
): IAutoMovieResult<
  readonly IAutoMovieFigureBone[], IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  readonly IAutoMovieFigureBone[] | null
> {
  const measured: Map<AutoMovieHumanJointName, IAutoMovieHumanInput.IObservation> = new Map();
  for (const item of observations)
    if (item.posture === "T") measured.set(item.joint, item);
  const parents: Map<AutoMovieHumanJointName, AutoMovieHumanJointName | null> = new Map();
  for (const bone of rig.bones) parents.set(bone.bone, bone.parent);
  const bones: IAutoMovieFigureBone[] = [];
  const errors: ReturnType<typeof humanFinding>[] = [];
  for (const line of rig.centerlines)
    for (const [i, station] of line.stations.entries())
      for (const joint of station.joints) {
        const item: IAutoMovieHumanInput.IObservation | undefined = measured.get(
          joint,
        );
        const next: IAutoMovieHumanSharedSkeleton.IStation | undefined = line.stations[i +
          1];
        const needs = HUMAN_BOUND_MEASURES[joint];
        if (!item || !next || !positive(item.radius) ||
            (needs !== undefined && !item[needs]) ||
            (item.section &&
              (!positive(item.section.depth) ||
              !positive(item.section.breadth))) ||
            // Detect overflow in the lengths of the three foot landmarks.
            (item.foot && [item.foot.heel, item.foot.heelMiddle, item.foot.ballMiddle].some(
              (p) => AutoMovieGeometryMath.hypot(p.x, p.y, p.z) === Infinity)) ||
            (needs === "wristRadius" && !positive(item.wristRadius)) ||
            (item.foot &&
              (!positive(item.foot.heelBreadth) ||
              !positive(item.foot.ballBreadth)))) {
          errors.push(
            humanFinding(
              "human.polygonBind",
              "unsupported",
              ["observations"],
              "a positive radius and applicable trunk, wrist or foot measurements",
              `Incomplete T section for ${joint}.`,
            ),
          );
          continue;
        }
        const frame = humanObservationFrame(item.frame);
        if (!frame) {
          errors.push(
            humanFinding(
              "human.polygonBind",
              "unsupported",
              ["observations"],
              "left-up-forward-m or forward-up-left-mm",
              `Unknown observation frame on ${joint}.`,
            ),
          );
          continue;
        }
        const unit: number = frame.unitsPerMetre;
        const section: IAutoMovieHumanInput.ISection | undefined = item.section;
        const foot: IAutoMovieHumanInput.IFoot | undefined = item.foot;
        const point = frame.ring;
        bones.push({
          bone: joint, parent: parents.get(joint)!, position: tuple(station.position),
          tip: next.joints.length === 0 && !parents.has(next.id as AutoMovieHumanJointName) ? tuple(next.position) : null,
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
  if (errors.length) return { success: false, value: bones.length ? bones : null, errors };
  return { success: true, value: bones };
}

type Triple = [number, number, number];

function tuple(v: IAutoMovieVector3): Triple {
  return [v.x, v.y, v.z];
}

function positive(value: number | undefined): value is number {
  return value !== undefined && value > 0;
}
