/**
 * From packages/human, run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanSkinMeasures.ts test:averageWoman capture:f-average motion:f-average perturbed:child example:synthetic cast:ren file:1`.
 *
 * For file:N set HUMAN_SURVEYS to an external JSON path or "-" for standard input. Provide a single
 * {human}, {record, override?} or {capture, override?} or an array of them indexed from one.
 * The default is one neutral reading. For confirmed adults only, pass --adult-elbows before the
 * identifiers to also read both elbows bent 60 degrees. Use a separate invocation for this group.
 * One JSON line per declaration and pose, in request order. No mesh or source path is printed.
 * Distances and joint positions are millimetres, left, up and forward. Differences are signed.
 */
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
} from "@automovie/interface";
import { readFileSync } from "node:fs";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { floorHumanChin } from "../../profile-loft/face/floorHumanChin";
import { readHumanJoint } from "../../profile-loft/readHumanJoint";
import { prepareHumanMasterSkin } from "./prepareHumanMasterSkin";
import { readHumanSkinMeasures } from "./readHumanSkinMeasures";
import { readHumanSurveyInput } from "./readHumanSurveyInput";

type External = Parameters<typeof readHumanSurveyInput>[1];
type Reading = ReturnType<typeof readHumanSkinMeasures>;

function inputs(): External {
  const path: string | undefined = process.env.HUMAN_SURVEYS;
  if (!path) return [];
  const data: unknown = JSON.parse(readFileSync(path === "-" ? 0 : path, "utf8").replace(/^\uFEFF/u, ""));
  return (Array.isArray(data) ? data : [data]) as External;
}

function report(
  id: string, { params, source, record }: ReturnType<typeof readHumanSurveyInput>, elbows: boolean,
): void {
  const observed: Readonly<Record<string, number | undefined>> = record?.measures ?? {};
  const percentile: Readonly<Record<string, number | undefined>> = record?.percentiles ?? {};
  const stated: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const head = humanHeadAnatomyResolve(params, stated);
  const skin: IAutoMovieHumanPreparedSkin = prepareHumanMasterSkin({ params });
  const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
  let rest: Reading | undefined;
  try {
    for (const flexion of elbows ? [0, 60] : [0]) {
      const values = flexion === 0 ? [] : ["leftLowerArm", "rightLowerArm"].map((of) => ({
        coordinate: { of, axis: "flexion" as const }, value: flexion,
      }));
      const update = instance.applyPose({ root: null, values });
      if (!update.success) {
        console.log(JSON.stringify({ id, flexion, missing: "pose", errors: update.errors.length }));
        process.exitCode = 1;
        continue;
      }
      const joints: Record<string, AutoMovieVector3Tuple> = Object.fromEntries(instance.resolvedBones().map(
        ({ bone, worldPosition: { x, y, z } }): [string, AutoMovieVector3Tuple] => [bone, [-1000 * z, 1000 * y, 1000 * x]]));
      const sections: Map<string, string> = new Map();
      const chin = floorHumanChin(readHumanJoint(joints, "leftEye"), stated, head);
      const read: Reading = readHumanSkinMeasures({
        positions: instance.positions(), indices: skin.bodyMesh.indices!, joints, stated, surface: skin, sections, chin,
      });
      const measures = Object.fromEntries((Object.keys(read) as (keyof Reading)[]).map((name) => {
        const [resolved, value, before] = [stated[name], read[name], rest?.[name]];
        const drawn: number | null = typeof value === "number" ? value : null;
        return [name, {
          given: (record ? observed[name] : params.body.anatomy[name]) ?? null,
          percentile: percentile[name] ?? null, parameter: params.body.anatomy[name] ?? null, resolved: resolved ?? null, drawn,
          error: drawn !== null && resolved !== undefined ? drawn - resolved : null,
          change: drawn !== null && typeof before === "number" ? drawn - before : null,
          missing: typeof value === "string" ? value : null,
        }];
      }));
      if (flexion === 0) rest = read;
      console.log(JSON.stringify({
        id, flexion, source, measures, sections: Object.fromEntries(sections), joints, chin,
        warnings: update.warnings?.length ?? 0, strain: instance.missed().length,
      }));
    }
  } finally {
    instance.dispose();
  }
}

function main(args: readonly string[]): void {
  const elbows: boolean = args[0] === "--adult-elbows";
  const ids: readonly string[] = elbows ? args.slice(1) : args;
  if (!ids.length) throw new RangeError("Select at least one survey.");
  let declarations: External = [];
  if (ids.some((id) => id.startsWith("file:"))) {
    try {
      declarations = inputs();
    } catch {
      console.log(JSON.stringify({ missing: "external input" }));
      process.exitCode = 1;
    }
  }
  for (const id of ids) {
    try {
      report(id, readHumanSurveyInput(id, declarations), elbows);
    } catch (error) {
      // Never echo a private declaration or a path from a thrown error.
      console.log(JSON.stringify({ id, missing: "survey", error: error instanceof Error ? error.name : "unknown" }));
      process.exitCode = 1;
    }
  }
}

main(process.argv.slice(2));
