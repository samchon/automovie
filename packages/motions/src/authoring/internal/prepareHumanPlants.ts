import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanLegTrack } from "../../compose/prepared/prepareHumanLegTrack";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";
import { humanLimbBeneath } from "./humanLimbBeneath";

/*
 * The planted feet kept where they stand while the root or the trunk moves over
 * them: one limb track per foot the entry plants, closed on its ankle in the
 * world, or in its support's live frame when it stands on a prop. A foot a part
 * beneath already writes keeps that part's track.
 */
export function prepareHumanPlants(
  context: IAutoMovieMotionHumanActionContext,
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedPart {
  return SIDES.filter(
    (side: AutoMovieHumanSide): boolean =>
      context.entry.feet[side].planted &&
      !writesLeg(context, side, from) &&
      humanLimbBeneath(context, `${side}Leg`, from) === undefined,
  ).reduce(
    (
      part: IAutoMovieMotionHumanPreparedPart,
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanPreparedPart => {
      const foot: IAutoMovieMotionHumanEntryState.IFoot =
        context.entry.feet[side];
      const input: IAutoMovieMotionHumanPreparedInput | undefined = support(
        context,
        side,
      );
      const world: IAutoMovieRigidTransform = {
        position: foot.ankle,
        rotation: foot.rotation,
      };
      const local: IAutoMovieRigidTransform =
        input === undefined
          ? world
          : AutoMovieEngineRigidTransform.relative(
              AutoMovieMotionHumanFrame.at(context, {
                target: input.target,
                seconds: 0,
              }),
              world,
            );
      return {
        ...part,
        tracks: [
          ...part.tracks,
          {
            ...prepareHumanLegTrack(context, {
              side,
              keys: [
                {
                  type: "stop",
                  time: from,
                  ankle: local.position,
                  rotation: local.rotation,
                },
              ],
              from,
              to,
            }),
            ...(input === undefined ? {} : { input: input.name }),
          },
        ],
        inputs: [...part.inputs, ...(input === undefined ? [] : [input])],
      };
    },
    prepareHumanPart({}),
  );
}

/*
 * Whether a posture beneath writes a leg at a second.
 */
function writesLeg(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  seconds: number,
): boolean {
  return (context.beneath ?? []).some(
    (part: IAutoMovieMotionHumanPreparedPart): boolean =>
      part.tracks.some(
        (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
          track.type === "posture" &&
          track.channels.includes(`${side}Leg`) &&
          track.from <= seconds &&
          seconds <= track.to,
      ),
  );
}

/*
 * The live frame of the prop a foot stands on; none on the ground.
 */
function support(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPreparedInput | undefined {
  const found: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    context.entry.supports.find(
      (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        support.part === `${side}Foot`,
    );
  if (found === undefined || found.support.kind !== "prop") return undefined;
  const target: IAutoMovieMotionFrameTarget =
    found.support.point === undefined
      ? { type: "root", entity: found.support.subject }
      : {
          type: "site",
          entity: found.support.subject,
          site: found.support.point,
        };
  return {
    name: `${side}Foot.${found.support.subject}.${found.support.point ?? "root"}`,
    target,
  };
}

/*
 * Both sides.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
