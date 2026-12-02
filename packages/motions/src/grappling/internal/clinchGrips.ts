import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClinch,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A clinch's grips on the partner: the partner's region each hand takes and
 * its sideways offset across it, and that place on the partner's displayed
 * bones, read by `clinch` and by the scripted grappling roles (`grapple`).
 *
 * In the plum both palms lie on the back of the partner's neck (the `nape`),
 * one each side of it (`SPREAD` of the half shoulder width, provisional); in
 * the collar and sleeve grip the collar hand closes on the partner's opposite
 * collar and the other hand on the partner's sleeve at the elbow on the
 * collar hand's side.
 */
export namespace clinchGrips {
  /*
   * How far each plum hand lies from the nape's middle, a share of the
   * partner's half shoulder width (provisional: no measurement of the plum's
   * hand spacing was located; the palms meet the neck's sides, about a third
   * of the half shoulder width out).
   */
  export const SPREAD: number = 0.35;

  /*
   * The partner's region each hand grips and the sideways offset across it, a
   * share of the partner's half shoulder width toward the partner's left.
   */
  export function regions(
    grip: IAutoMovieMotionHumanClinch.Grip,
    collar: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanClinch.IRegionsResult {
    if (grip === "plum")
      return {
        left: { region: "nape", across: -SPREAD },
        right: { region: "nape", across: SPREAD },
      };
    const neck: IRegionsEntry = {
      region: collar === "right" ? "neckLeft" : "neckRight",
      across: 0,
    };
    const elbow: IRegionsEntry = {
      region: collar === "right" ? "elbowRight" : "elbowLeft",
      across: 0,
    };
    return collar === "right"
      ? { right: neck, left: elbow }
      : { left: neck, right: elbow };
  }

  /*
   * A partner's region on displayed bones, moved across by a share of the half
   * shoulder width toward the partner's left: the point and its outward
   * normal, world.
   */
  export function preparePlace(
    body: IAutoMovieMotionHumanBody,
    region: AutoMovieHumanoidRegion,
    across: number,
  ): (
    bones: ReturnType<IAutoMovieMotionHumanPerformerReader["bones"]>,
  ) => IAutoMovieMotionHumanClinch.IPlaceResult {
    const frame: IAutoMovieHumanoidSurfaces.IFrame =
      body.surfaces.regions[region];
    const index: number = AutoMovieEngineBoneIndex[frame.bone];
    const shift: number = across * body.measure.shoulderHalfWidth;
    const place: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal
    > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
      frame,
    );
    return (
      bones: ReturnType<IAutoMovieMotionHumanPerformerReader["bones"]>,
    ): IAutoMovieMotionHumanClinch.IPlaceResult => {
      const placed: ReturnType<typeof place> = place(bones[index]!);
      if (across === 0) return placed;
      const left: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
          bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
        ),
      );
      return {
        point: AutoMovieEngineVector3.add(
          placed.point,
          AutoMovieEngineVector3.scale(left, shift),
        ),
        normal: placed.normal,
      };
    };
  }
}

/*
 * One hand's region and offset.
 */
type IRegionsEntry = { region: AutoMovieHumanoidRegion; across: number };
