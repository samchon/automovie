import { HUMAN_CAPTURE_AROUND } from "./HUMAN_CAPTURE_AROUND";
import { HUMAN_CAPTURE_REGIONS } from "./HUMAN_CAPTURE_REGIONS";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureGroup } from "./IHumanCaptureGroup";
import type { IHumanCaptureShot } from "./IHumanCaptureShot";
import { readHumanCaptureView } from "./readHumanCaptureView";

/**
 * List the pictures of a survey in the order of its groups, each picture once.
 *
 * Within a group the actions follow each other, so that one placement serves all of
 * its views. A clip holds the camera instead.
 */
export function listHumanCaptureShots(groups: readonly IHumanCaptureGroup[]): IHumanCaptureShot[] {
  const shots: Map<string, IHumanCaptureShot> = new Map();
  const variants = new Map<string, Set<string>>();
  function key(action: IHumanCaptureAction, region: IHumanCaptureShot["region"]): string {
    return JSON.stringify([action.pose, action.jaw, action.tongue, typeof region === "string"
      ? region : [region.bones, region.joints, region.fixed, region.heights]]);
  }
  function add(action: IHumanCaptureAction, region: IHumanCaptureShot["region"], view: string): void {
    const label: string = `${action.name} | ${typeof region === "string" ? region : region.name} | ${view}`;
    const first = shots.get(label);
    if (!first) {
      shots.set(label, { action, region, view: readHumanCaptureView(view), label });
      return;
    }
    if (first.action === action && first.region === region) return;
    const seen = variants.get(label) ?? new Set([key(first.action, first.region)]);
    const variant = key(action, region);
    if (seen.has(variant)) return;
    seen.add(variant);
    variants.set(label, seen);
    const distinct = `${label} (${seen.size})`;
    shots.set(distinct, { action, region, view: first.view, label: distinct });
  }
  for (const { actions, of, from, clip } of groups) {
    const cameras: [IHumanCaptureShot["region"], string][] = of.map(resolve).flatMap((region) =>
      (from ?? (typeof region === "string" ? HUMAN_CAPTURE_AROUND : region.from))
        .map((view: string): [IHumanCaptureShot["region"], string] => [region, view]));
    if (clip) for (const [region, view] of cameras) for (const action of actions) add(action, region, view);
    else for (const action of actions) for (const [region, view] of cameras) add(action, region, view);
  }
  return [...shots.values()];
}

function resolve(region: IHumanCaptureGroup["of"][number]): IHumanCaptureShot["region"] {
  if (typeof region !== "string" || region === "body" || region === "figure" || region === "mouth" || region === "tongue") return region;
  const found: IHumanCaptureShot["region"] | undefined = HUMAN_CAPTURE_REGIONS.find(({ name }) => name === region);
  if (found === undefined)
    throw new Error(`No region is named ${region}. Name body, figure, mouth, tongue, ${HUMAN_CAPTURE_REGIONS.map(({ name }) => name).join(", ")}.`);
  return found;
}
