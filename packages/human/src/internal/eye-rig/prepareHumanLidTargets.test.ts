import { AutoMovieGeometryRigPoseOperations as RigPose } from "@automovie/geometry";
import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { F1_PARAMETERS } from "../../executable/F1_PARAMETERS";
import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { prepareHumanMasterSurface } from "../test/skin-rig/prepareHumanMasterSurface";

test("a face at rest wakes none of its driven shapes", (): void => {
  const { mesh, frames, options }: ReturnType<typeof prepareHumanMasterSurface> =
    prepareHumanMasterSurface({ params: F1_PARAMETERS });
  const { bodyMesh, model } = AutoMovieHumanPreparedSkin.prepare(mesh, frames, options);
  const driven: IAutoMovieMeshMorphTarget[] = bodyMesh.targets!.filter(({ weight }): boolean => weight !== undefined);
  const lids: string[] = driven.map(({ name }): string => name).filter((name): boolean => /^(left|right)(Upper|Lower)Lid_/.test(name));
  assert.ok(lids.length > 0);
  const poser: RigPose.IRigPoser = RigPose.prepareRigPoser(model.rig!);
  const weights: readonly number[] = RigPose.prepareShapeWeights(driven, poser)(poser.rest);
  assert.deepEqual(
    driven.map(({ name }, i): [string, number] => [name, weights[i]!]).filter(([, weight]): boolean => weight !== 0),
    [],
  );
}, 600_000);
