import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { placeRelationSide } from "../mass-movement/placeRelationSide";
import type { IPlacedLinks } from "./IPlacedLinks";

/**
 * Place a frame of a relation in the world at one second.
 *
 * One that a rule makes is read from all links of the bodies that it names.
 *
 * @param within Bodies whose place already waits for this one.
 */
export function readContactSide(
  props: AutoMovieKinematicsContactPlacing.IProps, frame: IAutoMovieResolvedFrame, second: number,
  placeLinks: (
    input: AutoMovieKinematicsContactPlacing.IProps, body: number, links: readonly number[], at: number, chain: readonly number[],
  ) => IAutoMovieStagingResult<IPlacedLinks>,
  within: readonly number[],
): IAutoMovieStagingResult<IAutoMovieRigidTransform> {
  if (frame.type === "fixed") {
    const under = placeLinks(props, frame.body, [frame.link], second, within);
    return under.success
      ? {
          success: true,
          value: AutoMovieGeometryRigidTransform.prepareCompose(under.value.links[0]!)(
            frame.transform,
          ),
        }
      : under;
  }
  const sweep = (
    body: number,
  ): IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> => {
    const placed = placeLinks(
      props,
      body,
      props.staging.bodies[body]!.rig.links.map((_, link) => link),
      second,
      within,
    );
    if (!placed.success) return placed;
    const frames: Float64Array = Float64Array.from(
      placed.value.links.flatMap(({ position: { x, y, z }, rotation }) => [
        x,
        y,
        z,
        rotation.x,
        rotation.y,
        rotation.z,
        rotation.w,
      ]),
    );
    return {
      success: true,
      value: { frames, velocities: null, derivatives: null, mass: null },
    };
  };
  const phase: number = Math.max(
    0,
    props.schedule.phases.findIndex(
      ({ interval }) => interval.start <= second && second <= interval.end,
    ),
  );
  const placed = placeRelationSide(
    "AutoMovieKinematicsContactPlacing.place",
    { ...props, phase },
    frame,
    sweep,
    second,
  );
  return placed.success ? { success: true, value: placed.value.at } : placed;
}
