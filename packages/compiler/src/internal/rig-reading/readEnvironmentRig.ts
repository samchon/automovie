import type {
  IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerRequest,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";

import type { IPartModelQueries } from "../session/part-model/IPartModelQueries";
import { buildEnvironmentRidingPlaces } from "../session/part-model/buildEnvironmentRidingPlaces";
import { hasSpaceRide } from "../session/part-model/hasSpaceRide";
import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import { queryFindings } from "./queryFindings";
import { rigAnswer } from "./rigAnswer";

/** Make the rig of an environment, including riding-place moving links when declared (#8811). */
export function readEnvironmentRig(
  {
    environment,
    run,
  }: Pick<IAutoMovieCompilerRequest, "environment"> &
    Partial<Pick<IAutoMovieCompilerRequest, "run">>,
  key: IDeclarationKey<"environment">,
  openPartModelQueries?: () => IPartModelQueries,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  // Each question that names an environment compiles it, so both are asked of one that is compiled.
  const compiled = environment.compile(key);
  const world = compiled.value && environment.collisionWorld(compiled.value);
  const anchors = compiled.value && environment.anchors(compiled.value);
  let ridingPlaces: readonly AutoMovieKinematicsRigMaking.IRidingPlace[] = [];
  if (
    compiled.value !== null &&
    run !== undefined &&
    openPartModelQueries !== undefined
  ) {
    const selection = {
      target: "environment" as const,
      id: key.id,
      ...(key.scope === undefined ? {} : { scope: key.scope }),
    };
    const spaceResult = run<
      IAutoMovieGeometryPartSpaceCompiled | null,
      IAutoMovieModelReader.Finding,
      IAutoMovieGeometryPartSpaceCompiled | null
    >({ selection }, (context) => {
      const node = context.member("environment", key.id, key.scope);
      const space = node?.field("space")?.value as IAutoMoviePartSpace | undefined;
      if (space === undefined || !hasSpaceRide(space)) {
        return { success: true, value: null };
      }
      return openPartModelQueries().space(context, { space, replaced: [] });
    });
    if (spaceResult.value !== null) {
      ridingPlaces = buildEnvironmentRidingPlaces(spaceResult.value);
    }
  }
  const { errors, warnings } = queryFindings([
    compiled,
    ...(world === null ? [] : [world]),
    ...(anchors === null ? [] : [anchors]),
  ]);
  return rigAnswer(
    AutoMovieKinematicsRigMaking.environment(
      key.id,
      world?.value ?? { key: "", anchored: [], movable: [] },
      anchors?.value ?? [],
      compiled.value?.placements ?? [],
      ridingPlaces,
    ),
    errors,
    warnings,
  );
}
